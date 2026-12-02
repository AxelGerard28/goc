import type { Mode } from '../config.ts';
import type { Diagnostics } from '../errors.ts';
import type { Author } from './authors.ts';
import type { PatternSource } from './load-patterns.ts';
import type { PatternMeta } from './schema.ts';

export interface Pattern extends PatternMeta {
  file: string;
  body: string;
  bodyStartLine: number;
  /** Chemin relatif de la page, sans basePath : "patterns/strategy/". */
  path: string;
  /** Page générée dans ce mode de build (publiée, ou brouillon en dev). */
  visible: boolean;
}

export interface Catalogue {
  /** Toutes les fiches, triées par number. */
  all: Pattern[];
  /** Fiches qui ont une page dans ce build. */
  visible: Pattern[];
  authors: Author[];
  get(id: string): Pattern | undefined;
  findByName(name: string): Pattern | undefined;
  authorsOf(p: Pattern): Author[];
  patternsBy(authorId: string): Pattern[];
  neighbours(id: string): { prev?: Pattern | undefined; next?: Pattern | undefined };
}

const normalize = (s: string) => s.trim().toLocaleLowerCase('fr').normalize('NFC');

export function buildCatalogue(sources: PatternSource[], authors: Author[], mode: Mode, diag: Diagnostics): Catalogue {
  const all: Pattern[] = sources
    .map((s) => ({
      ...s.meta,
      file: s.file,
      body: s.body,
      bodyStartLine: s.bodyStartLine,
      path: `patterns/${s.meta.id}/`,
      visible: s.meta.status === 'published' || mode === 'development',
    }))
    .sort((a, b) => a.number - b.number || a.id.localeCompare(b.id));
  const lineOf = new Map(sources.map((s) => [s.meta.id, s.lineOf]));
  const line = (p: Pattern, ...path: (string | number)[]) => lineOf.get(p.id)?.(path);

  // Unicité de id, number et symbol (GOC-06)
  for (const key of ['id', 'number', 'symbol'] as const) {
    const first = new Map<string | number, Pattern>();
    for (const p of all) {
      const other = first.get(p[key]);
      if (other) {
        const shown = key === 'number' ? `number ${p.number}` : `${key} « ${p[key]} »`;
        diag.error(`${shown} déjà utilisé par ${other.id} (${other.file})`, p.file, line(p, key));
      } else first.set(p[key], p);
    }
  }

  const byId = new Map(all.map((p) => [p.id, p]));
  const authorIds = new Map(authors.map((a) => [a.id, a]));

  for (const p of all) {
    p.authors.forEach((id, i) => {
      if (!authorIds.has(id)) diag.error(`auteur·rice inconnu·e : « ${id} » n’existe pas dans content/authors.yaml`, p.file, line(p, 'authors', i));
    });
    p.related.forEach((r, i) => {
      if (r.id === p.id) diag.error('une fiche ne peut pas être liée à elle-même', p.file, line(p, 'related', i, 'id'));
      else if (!byId.has(r.id)) diag.error(`pattern lié inconnu : « ${r.id} »`, p.file, line(p, 'related', i, 'id'));
    });
  }

  const byName = new Map<string, Pattern>();
  for (const p of all) for (const n of [p.id, p.name, p.name_fr, ...p.aliases]) byName.set(normalize(n), p);

  const visible = all.filter((p) => p.visible);

  return {
    all,
    visible,
    authors,
    get: (id) => byId.get(id),
    findByName: (name) => byName.get(normalize(name)),
    authorsOf: (p) => p.authors.map((id) => authorIds.get(id)).filter((a): a is Author => a !== undefined),
    patternsBy: (authorId) => visible.filter((p) => p.authors.includes(authorId)),
    neighbours: (id) => {
      const i = visible.findIndex((p) => p.id === id);
      return i === -1 ? {} : { prev: visible[i - 1], next: visible[i + 1] };
    },
  };
}
