import { readFile } from 'node:fs/promises';
import { LineCounter, parseDocument, isNode } from 'yaml';
import { z } from 'zod';
import type { Diagnostics } from '../errors.ts';
import { toIssues } from './schema.ts';
import { reportIssues } from './yaml-issues.ts';

const authorSchema = z.strictObject({
  id: z.string({ error: 'champ obligatoire manquant : id' }).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id en minuscules et tirets'),
  name: z.string({ error: 'champ obligatoire manquant : name' }).min(1),
  track: z.string({ error: 'champ obligatoire manquant : track (parcours)' }).min(1),
  promo: z.coerce.string({ error: 'champ obligatoire manquant : promo' }).min(1),
  photo: z.string().optional(),
  links: z.array(z.strictObject({ label: z.string().min(1), url: z.url() })).default([]),
});

export type Author = z.infer<typeof authorSchema>;

/** Lit content/authors.yaml : une liste d'auteur·rices (GOC-27). */
export function parseAuthors(source: string, file: string, diag: Diagnostics): Author[] {
  const counter = new LineCounter();
  const doc = parseDocument(source, { lineCounter: counter, prettyErrors: true });
  const yamlError = doc.errors[0];
  if (yamlError) {
    diag.error(`YAML invalide : ${yamlError.message.split('\n')[0]}`, file, yamlError.linePos?.[0]?.line);
    return [];
  }
  const lineOf = (path: readonly (string | number)[]) => {
    const node: unknown = doc.getIn(path, true);
    return isNode(node) && node.range ? counter.linePos(node.range[0]).line : undefined;
  };
  const raw: unknown = doc.toJS();
  if (!Array.isArray(raw)) {
    diag.error('authors.yaml doit contenir une liste (chaque entrée commence par « - id: »)', file, 1);
    return [];
  }

  const authors: Author[] = [];
  const seen = new Set<string>();
  raw.forEach((entry, index) => {
    const r = authorSchema.safeParse(entry);
    if (!r.success) {
      reportIssues(toIssues(r.error), file, (p) => lineOf([index, ...p]), diag);
      return;
    }
    if (seen.has(r.data.id)) {
      diag.error(`id d’auteur·rice en double : ${r.data.id}`, file, lineOf([index, 'id']));
      return;
    }
    seen.add(r.data.id);
    authors.push(r.data);
  });
  return authors;
}

export async function loadAuthors(file: string, diag: Diagnostics): Promise<Author[]> {
  try {
    return parseAuthors(await readFile(file, 'utf8'), file, diag);
  } catch (e) {
    diag.error(`lecture impossible : ${(e as Error).message}`, file);
    return [];
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase();
}
