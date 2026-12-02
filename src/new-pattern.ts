/**
 * Crée une fiche à partir du modèle commenté (GOC-35) : npm run new-pattern <id>
 * Le numéro et le symbole proposés sont libres dans le catalogue ; à ajuster avant publication.
 */
import { readFile, readdir, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { loadConfig } from './config.ts';

export function fillTemplate(template: string, id: string, number: number, symbol: string, today: string): string {
  const name = id.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ');
  return template
    .replace(/^id: .*$/m, `id: ${id}`)
    .replace(/^number: \d+/m, `number: ${number}`)
    .replace(/^symbol: \w+/m, `symbol: ${symbol}`)
    .replace(/^name: .*$/m, `name: ${name}`)
    .replace(/^updated: .*$/m, `updated: ${today}`)
    .replace(/^# Modèle de fiche.*\n# Les fichiers.*\n\n/m, '');
}

export function proposeSymbol(id: string, taken: Set<string>): string {
  const letters = id.replace(/[^a-z]/g, '');
  const first = (letters[0] ?? 'x').toUpperCase();
  for (const second of letters.slice(1) + 'abcdefghijklmnopqrstuvwxyz') {
    if (!taken.has(first + second)) return first + second;
  }
  return 'Xx';
}

async function main(): Promise<void> {
  const id = process.argv[2];
  if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    console.error('Usage : npm run new-pattern <id>   (id en minuscules et tirets, ex. object-pool)');
    process.exitCode = 1;
    return;
  }
  const dir = join(loadConfig().contentDir, 'patterns');
  const file = join(dir, `${id}.md`);
  try {
    await access(file);
    console.error(`✖ ${file} existe déjà`);
    process.exitCode = 1;
    return;
  } catch {
    /* le fichier n'existe pas : parfait */
  }
  const existing = await Promise.all(
    (await readdir(dir)).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => readFile(join(dir, f), 'utf8')),
  );
  const numbers = existing.map((s) => Number(/^number: (\d+)/m.exec(s)?.[1] ?? 0));
  const symbols = new Set(existing.map((s) => /^symbol: (\w+)/m.exec(s)?.[1] ?? ''));
  const template = await readFile(join(dir, '_template.md'), 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(file, fillTemplate(template, id, Math.max(0, ...numbers) + 1, proposeSymbol(id, symbols), today));
  console.log(`✔ ${file} créé (status: draft). Complétez le front matter et les sections, puis lancez npm run dev.`);
}

if (import.meta.main) await main();
