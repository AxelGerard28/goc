import { LineCounter, parseDocument, isNode } from 'yaml';
import { BuildError } from '../errors.ts';

export type YamlPath = readonly (string | number)[];

export interface ParsedDocument {
  data: Record<string, unknown>;
  body: string;
  /** Ligne (1-indexée) du fichier où commence le corps Markdown. */
  bodyStartLine: number;
  /** Ligne du fichier où se trouve la valeur au chemin donné, si elle existe. */
  lineOf(path: YamlPath): number | undefined;
}

const FENCE = /^---[ \t]*$/;

/** Sépare le front matter YAML (entre deux lignes `---`) du corps Markdown. */
export function parseFrontMatter(source: string, file: string): ParsedDocument {
  const lines = source.replace(/^﻿/, '').split(/\r?\n/);
  if (!FENCE.test(lines[0] ?? '')) {
    throw new BuildError('front matter manquant : le fichier doit commencer par une ligne « --- »', file, 1);
  }
  const end = lines.findIndex((l, i) => i > 0 && FENCE.test(l));
  if (end === -1) throw new BuildError('front matter non refermé : ajoutez une ligne « --- » après les métadonnées', file, 1);

  const yamlText = lines.slice(1, end).join('\n');
  const counter = new LineCounter();
  const doc = parseDocument(yamlText, { lineCounter: counter, prettyErrors: true, uniqueKeys: true });
  const firstError = doc.errors[0];
  if (firstError) {
    const line = firstError.linePos?.[0]?.line;
    const reason = firstError.message.split('\n')[0] ?? firstError.message;
    throw new BuildError(`YAML invalide : ${reason}`, file, line === undefined ? 1 : line + 1);
  }

  const data: unknown = doc.toJS();
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new BuildError('le front matter doit être une liste de clés (id: …, name: …)', file, 2);
  }

  const lineOf = (path: YamlPath): number | undefined => {
    const node: unknown = doc.getIn(path, true);
    if (!isNode(node) || !node.range) return undefined;
    return counter.linePos(node.range[0]).line + 1;
  };

  // Le corps démarre juste après la ligne « --- » fermante.
  const body = source.replace(/^﻿/, '').split(/\r?\n/).slice(end + 1).join(source.includes('\r\n') ? '\r\n' : '\n');
  return { data: data as Record<string, unknown>, body, bodyStartLine: end + 2, lineOf };
}
