import type { Diagnostics } from '../errors.ts';
import type { SchemaIssue } from './schema.ts';
import type { YamlPath } from './front-matter.ts';

/** Rapporte des erreurs de schéma en retrouvant la ligne la plus précise possible. */
export function reportIssues(
  issues: SchemaIssue[],
  file: string,
  lineOf: (path: YamlPath) => number | undefined,
  diag: Diagnostics,
  fallbackLine = 1,
): void {
  for (const issue of issues) {
    let line: number | undefined;
    for (let n = issue.path.length; n >= 0 && line === undefined; n--) line = lineOf(issue.path.slice(0, n));
    const where = issue.path.length ? `${issue.path.join('.')} : ` : '';
    const message = issue.message.startsWith(String(issue.path[issue.path.length - 1] ?? '')) ? issue.message : where + issue.message;
    diag.error(message, file, line ?? fallbackLine);
  }
}
