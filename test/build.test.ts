import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdtemp, readFile, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));

async function buildWith(mutate: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'goc-build-'));
  await cp(join(root, 'content'), join(dir, 'content'), { recursive: true });
  await mutate(join(dir, 'content'));
  const env = { ...process.env, CONTENT_DIR: join(dir, 'content'), OUT_DIR: join(dir, 'dist'), NODE_ENV: 'production' };
  try {
    const { stdout, stderr } = await run(process.execPath, ['src/build.ts'], { cwd: root, env });
    return { code: 0, output: stdout + stderr, out: join(dir, 'dist') };
  } catch (e) {
    const err = e as { code: number; stdout: string; stderr: string };
    return { code: err.code, output: err.stdout + err.stderr, out: join(dir, 'dist') };
  }
}

const strategy = (dir: string) => join(dir, 'patterns', 'strategy.md');
const edit = async (file: string, from: string | RegExp, to: string) => writeFile(file, (await readFile(file, 'utf8')).replace(from, to));

test('le build de production produit un site statique, sans les brouillons', { timeout: 120_000 }, async () => {
  const r = await buildWith(async () => {});
  assert.equal(r.code, 0, r.output);
  await access(join(r.out, 'patterns', 'strategy', 'index.html'));
  await assert.rejects(access(join(r.out, 'patterns', 'observer', 'index.html')));
});

test('un YAML invalide fait échouer le build (code ≠ 0) en citant fichier et ligne', { timeout: 120_000 }, async () => {
  const r = await buildWith((dir) => edit(strategy(dir), 'aliases: [Policy]', 'aliases: [Policy'));
  assert.notEqual(r.code, 0);
  assert.match(r.output, /strategy\.md:\d+ : YAML invalide/);
});

test('un lien [[…]] vers une fiche inexistante fait échouer le build', { timeout: 120_000 }, async () => {
  const r = await buildWith((dir) => edit(strategy(dir), "## Solution\n", '## Solution\n\nVoir [[Inexistant]].\n'));
  assert.notEqual(r.code, 0);
  assert.match(r.output, /strategy\.md:\d+ : lien \[\[Inexistant\]\]/);
});

test('un symbole en double fait échouer le build', { timeout: 120_000 }, async () => {
  const r = await buildWith((dir) => edit(join(dir, 'patterns', 'state.md'), 'symbol: St', 'symbol: Sg'));
  assert.notEqual(r.code, 0);
  assert.match(r.output, /symbol « Sg » déjà utilisé/);
});
