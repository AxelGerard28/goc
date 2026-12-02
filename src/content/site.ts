import { readFile } from 'node:fs/promises';
import { LineCounter, parseDocument, isNode } from 'yaml';
import { z } from 'zod';
import type { Diagnostics } from '../errors.ts';
import type { Catalogue } from './catalogue.ts';
import { toIssues } from './schema.ts';
import { reportIssues } from './yaml-issues.ts';

const siteSchema = z.strictObject({
  title: z.string().min(1),
  school: z.string().min(1),
  /** Site de l'école : chaque mention de son nom devient un lien. */
  school_url: z.url({ error: 'school_url doit être une URL' }).optional(),
  promo: z.coerce.string().min(1),
  description: z.string().min(1),
  /** Adresse publique du site, avec le / final : sert aux URL absolues (Open Graph, lien canonique). */
  url: z.url({ error: 'url doit être l’adresse publique du site (https://…/)' }).optional(),
  /** URL du dépôt GitHub (vide tant que le dépôt n'existe pas). */
  repository: z.union([z.url(), z.literal('')]).default(''),
  start_path: z.array(z.strictObject({ id: z.string(), hint: z.string() })).default([]),
  featured: z.strictObject({ id: z.string(), summary: z.string() }).optional(),
  mentors: z.array(z.strictObject({ name: z.string(), role: z.string() })).default([]),
  /** Badge EcoIndex du pied de page : lien vers la mesure sur ecoindex.fr et note affichée. */
  ecoindex: z
    .strictObject({
      /** Facultatif : par défaut, dernière mesure ecoindex.fr de l'url du site. */
      url: z.url({ error: 'ecoindex.url doit être une URL' }).optional(),
      grade: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G'], { error: () => 'ecoindex.grade doit être une lettre de A à G' }).optional(),
    })
    .optional(),
});

export type SiteConfig = z.infer<typeof siteSchema>;

export interface LoadedSite {
  config: SiteConfig;
  lineOf: (path: readonly (string | number)[]) => number | undefined;
}

export async function loadSite(file: string, diag: Diagnostics): Promise<LoadedSite | undefined> {
  let source: string;
  try {
    source = await readFile(file, 'utf8');
  } catch (e) {
    diag.error(`lecture impossible : ${(e as Error).message}`, file);
    return undefined;
  }
  const counter = new LineCounter();
  const doc = parseDocument(source, { lineCounter: counter, prettyErrors: true });
  if (doc.errors[0]) {
    diag.error(`YAML invalide : ${doc.errors[0].message.split('\n')[0]}`, file, doc.errors[0].linePos?.[0]?.line);
    return undefined;
  }
  const r = siteSchema.safeParse(doc.toJS());
  const lineOf = (path: readonly (string | number)[]) => {
    const node: unknown = doc.getIn(path, true);
    return isNode(node) && node.range ? counter.linePos(node.range[0]).line : undefined;
  };
  if (!r.success) {
    reportIssues(toIssues(r.error), file, lineOf, diag);
    return undefined;
  }
  return { config: r.data, lineOf };
}

/** Les fiches citées dans site.yaml doivent exister. */
export function checkSiteReferences({ config: site, lineOf }: LoadedSite, catalogue: Catalogue, file: string, diag: Diagnostics): void {
  site.start_path.forEach((step, i) => {
    if (!catalogue.get(step.id)) diag.error(`start_path : fiche inconnue « ${step.id} »`, file, lineOf(['start_path', i, 'id']));
  });
  if (site.featured && !catalogue.get(site.featured.id)) {
    diag.error(`featured : fiche inconnue « ${site.featured.id} »`, file, lineOf(['featured', 'id']));
  }
}
