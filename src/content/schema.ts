import { z } from 'zod';

export const FAMILIES = ['creational', 'structural', 'behavioral'] as const;
export const SCOPES = ['class', 'object'] as const;
export const STATUSES = ['published', 'draft'] as const;

export type Family = (typeof FAMILIES)[number];
export type Scope = (typeof SCOPES)[number];

export const FAMILY_LABELS: Record<Family, { name: string; letter: string; question: string }> = {
  creational: { name: 'Création', letter: 'C', question: 'Comment instancier' },
  structural: { name: 'Structure', letter: 'S', question: 'Comment assembler' },
  behavioral: { name: 'Comportement', letter: 'B', question: 'Comment collaborer' },
};

const enumMessage = (field: string, values: readonly string[]) => ({
  error: () => `${field} doit valoir ${values.map((v) => `« ${v} »`).join(', ')}`,
});

const required = (field: string) => ({
  error: (issue: { input: unknown }) =>
    issue.input === undefined ? `champ obligatoire manquant : ${field}` : `${field} a un type invalide`,
});

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const patternSchema = z
  .strictObject(
    {
      id: z.string(required('id')).regex(slug, 'id doit être en minuscules, chiffres et tirets (ex. factory-method)'),
      number: z.int(required('number')).min(1, 'number doit être un entier ≥ 1'),
      symbol: z.string(required('symbol')).regex(/^[A-Z][a-z]$/, 'symbol fait deux lettres, une majuscule puis une minuscule (ex. Sg)'),
      name: z.string(required('name')).min(1),
      name_fr: z.string(required('name_fr')).min(1),
      aliases: z.array(z.string()).default([]),
      family: z.enum(FAMILIES, enumMessage('family', FAMILIES)),
      scope: z
        .array(z.enum(SCOPES, enumMessage('scope', SCOPES)), required('scope'))
        .min(1, 'scope doit contenir class, object ou les deux'),
      intent: z.string(required('intent')).min(1, 'intent ne peut pas être vide'),
      intent_highlight: z.string().optional(),
      authors: z.array(z.string().regex(slug, 'un id d’auteur·rice est en minuscules et tirets')).default([]),
      updated: z.iso.date({ error: 'updated doit être une date AAAA-MM-JJ' }),
      status: z.enum(STATUSES, enumMessage('status', STATUSES)),
      related: z
        .array(z.strictObject({ id: z.string(required('related.id')), relation: z.string().optional() }))
        .default([]),
      source: z.url({ error: 'source doit être une URL' }).optional(),
    },
    { error: (issue) => (issue.code === 'unrecognized_keys' ? `clé inconnue : ${issue.keys.join(', ')}` : undefined) },
  )
  .superRefine((p, ctx) => {
    if (p.status === 'published' && p.authors.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['authors'], message: 'une fiche publiée doit citer au moins un·e auteur·rice' });
    }
    if (p.intent_highlight && !p.intent.includes(p.intent_highlight)) {
      ctx.addIssue({ code: 'custom', path: ['intent_highlight'], message: 'intent_highlight doit être un extrait exact de intent' });
    }
    if (new Set(p.scope).size !== p.scope.length) {
      ctx.addIssue({ code: 'custom', path: ['scope'], message: 'scope contient un doublon' });
    }
  });

export type PatternMeta = z.infer<typeof patternSchema>;

export interface SchemaIssue {
  path: (string | number)[];
  message: string;
}

export type ValidationResult<T> = { success: true; data: T } | { success: false; issues: SchemaIssue[] };

export function toIssues(error: z.ZodError): SchemaIssue[] {
  return error.issues.map((i) => ({
    path: i.path.filter((p): p is string | number => typeof p !== 'symbol'),
    message: i.message,
  }));
}

export function validatePattern(data: unknown): ValidationResult<PatternMeta> {
  const r = patternSchema.safeParse(data);
  return r.success ? { success: true, data: r.data } : { success: false, issues: toIssues(r.error) };
}
