import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { BuildError, type Diagnostics } from '../errors.ts';
import { parseFrontMatter, type YamlPath } from './front-matter.ts';
import { validatePattern, type PatternMeta } from './schema.ts';
import { reportIssues } from './yaml-issues.ts';

export interface PatternSource {
  file: string;
  meta: PatternMeta;
  body: string;
  bodyStartLine: number;
  lineOf: (path: YamlPath) => number | undefined;
}

/** Une fiche = un fichier content/patterns/<id>.md (GOC-04). Les fichiers préfixés par _ sont des modèles. */
export function isPatternFile(name: string): boolean {
  return name.endsWith('.md') && !name.startsWith('_') && !name.startsWith('.');
}

export function parsePatternFile(source: string, file: string, diag: Diagnostics): PatternSource | undefined {
  let doc;
  try {
    doc = parseFrontMatter(source, file);
  } catch (e) {
    diag.add(e);
    return undefined;
  }
  const result = validatePattern(doc.data);
  if (!result.success) {
    reportIssues(result.issues, file, doc.lineOf, diag, 2);
    return undefined;
  }
  const expectedId = basename(file, '.md');
  if (result.data.id !== expectedId) {
    diag.add(new BuildError(`id « ${result.data.id} » différent du nom du fichier : attendu « ${expectedId} »`, file, doc.lineOf(['id'])));
    return undefined;
  }
  return { file, meta: result.data, body: doc.body, bodyStartLine: doc.bodyStartLine, lineOf: doc.lineOf };
}

export async function loadPatterns(dir: string, diag: Diagnostics): Promise<PatternSource[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = entries.filter((e) => e.isFile() && isPatternFile(e.name)).map((e) => join(dir, e.name)).sort();
  const sources = await Promise.all(files.map(async (file) => parsePatternFile(await readFile(file, 'utf8'), file, diag)));
  return sources.filter((s): s is PatternSource => s !== undefined);
}
