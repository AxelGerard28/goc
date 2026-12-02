import type { PatternMeta } from '../src/content/schema.ts';
import type { PatternSource } from '../src/content/load-patterns.ts';
import type { Author } from '../src/content/authors.ts';

export function meta(overrides: Partial<PatternMeta> & Pick<PatternMeta, 'id' | 'number' | 'symbol'>): PatternMeta {
  return {
    name: overrides.id,
    name_fr: overrides.id,
    aliases: [],
    family: 'behavioral',
    scope: ['object'],
    intent: 'Intention.',
    authors: ['camille'],
    updated: '2026-11-30',
    status: 'published',
    related: [],
    ...overrides,
  };
}

export function source(m: PatternMeta, body = ''): PatternSource {
  return { file: `content/patterns/${m.id}.md`, meta: m, body, bodyStartLine: 10, lineOf: () => 3 };
}

export const camille: Author = { id: 'camille', name: 'Camille Exemple', track: 'Bachelor', promo: '2028', links: [] };
export const sam: Author = { id: 'sam', name: 'Sam Modèle', track: 'Bachelor', promo: '2028', links: [] };
