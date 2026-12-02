import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPatterns } from '../src/content/load-patterns.ts';
import { Diagnostics } from '../src/errors.ts';

const fm = (id: string, extra = '') => `---
id: ${id}
number: 1
symbol: Sg
name: Strategy
name_fr: Stratégie
family: behavioral
scope: [object]
intent: Interchangeables.
authors: [camille]
updated: 2026-11-30
status: published
${extra}---
## Problème
`;

async function tree(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'goc-'));
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(dir, path, '..'), { recursive: true });
    await writeFile(join(dir, path), content);
  }
  return dir;
}

test('une fiche = un fichier .md du dossier ; le reste est ignoré', async () => {
  const dir = await tree({
    'strategy.md': fm('strategy'),
    '_template.md': 'pas de front matter',
    'notes.txt': 'ignoré',
    'brouillons/autre.md': 'ignoré aussi',
  });
  const d = new Diagnostics();
  const sources = await loadPatterns(dir, d);
  assert.equal(d.hasErrors, false, d.errors.map((e) => e.message).join());
  assert.deepEqual(sources.map((s) => s.meta.id), ['strategy']);
  assert.equal(sources[0]?.body, '## Problème\n');
});

test('l’id doit correspondre au nom du fichier (il donne l’URL)', async () => {
  const dir = await tree({ 'strategy.md': fm('state') });
  const d = new Diagnostics();
  await loadPatterns(dir, d);
  assert.equal(d.errors.length, 1);
  assert.match(d.errors[0]?.message ?? '', /strategy/);
  assert.equal(d.errors[0]?.line, 2);
});

test('les erreurs de schéma citent fichier et ligne', async () => {
  const dir = await tree({ 'strategy.md': fm('strategy').replace('family: behavioral', 'family: comportement') });
  const d = new Diagnostics();
  await loadPatterns(dir, d);
  assert.equal(d.errors.length, 1);
  assert.match(d.errors[0]?.file ?? '', /strategy\.md$/);
  assert.equal(d.errors[0]?.line, 7);
});

test('un YAML invalide est collecté sans empêcher de lire les autres fiches', async () => {
  const dir = await tree({ 'a.md': '---\nid: [a\n---\n', 'strategy.md': fm('strategy') });
  const d = new Diagnostics();
  const sources = await loadPatterns(dir, d);
  assert.equal(d.errors.length, 1);
  assert.equal(sources.length, 1);
});
