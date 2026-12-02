import { relative } from 'node:path';

/** Erreur de contenu : elle cite toujours le fichier et, si possible, la ligne. */
export class BuildError extends Error {
  readonly file: string | undefined;
  readonly line: number | undefined;

  constructor(message: string, file?: string, line?: number) {
    super(message);
    this.name = 'BuildError';
    this.file = file;
    this.line = line;
  }
}

export interface Warning {
  message: string;
  file?: string | undefined;
  line?: number | undefined;
}

/**
 * Collecte erreurs et avertissements pendant tout le build,
 * pour tout afficher d'un coup plutôt que de s'arrêter au premier problème.
 */
export class Diagnostics {
  readonly errors: BuildError[] = [];
  readonly warnings: Warning[] = [];

  error(message: string, file?: string, line?: number): void {
    this.errors.push(new BuildError(message, file, line));
  }

  add(error: unknown): void {
    if (error instanceof BuildError) this.errors.push(error);
    else this.errors.push(new BuildError(error instanceof Error ? error.message : String(error)));
  }

  warn(message: string, file?: string, line?: number): void {
    this.warnings.push({ message, file, line });
  }

  get hasErrors(): boolean {
    return this.errors.length > 0;
  }
}

export function formatLocation(file: string | undefined, line: number | undefined, root = process.cwd()): string {
  if (!file) return '';
  const path = relative(root, file) || file;
  return line ? `${path}:${line}` : path;
}

export function formatDiagnostic(kind: 'erreur' | 'avertissement', d: { message: string; file?: string | undefined; line?: number | undefined }): string {
  const where = formatLocation(d.file, d.line);
  return `${kind === 'erreur' ? '✖' : '⚠'} ${kind}${where ? ` ${where}` : ''} : ${d.message}`;
}
