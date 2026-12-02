import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fillTemplate, proposeSymbol } from '../src/new-pattern.ts';
import { parsePatternFile } from '../src/content/load-patterns.ts';
import { Diagnostics } from '../src/errors.ts';

const template = readFileSync(new URL('../content/patterns/_template.md', import.meta.url), 'utf8');

test('le modèle contient tout le front matter et les sections attendues', () => {
  for (const key of ['id', 'number', 'symbol', 'name', 'name_fr', 'aliases', 'family', 'scope', 'intent', 'authors', 'updated', 'status', 'related']) {
    assert.match(template, new RegExp(`^${key}:`, 'm'), key);
  }
  for (const h of ['Problème', 'Solution', 'Structure', 'Code', 'Quand l\'utiliser', 'Avantages et limites']) {
    assert.ok(template.includes(`## ${h}`), h);
  }
});

test('une fiche créée depuis le modèle est un brouillon valide', () => {
  const md = fillTemplate(template, 'object-pool', 23, 'Op', '2026-12-02');
  const d = new Diagnostics();
  const s = parsePatternFile(md, 'content/patterns/object-pool.md', d);
  assert.equal(d.hasErrors, false, d.errors.map((e) => e.message).join('\n'));
  assert.equal(s?.meta.status, 'draft');
  assert.equal(s?.meta.name, 'Object Pool');
  assert.equal(s?.meta.number, 23);
});

test('le symbole proposé est libre', () => {
  assert.equal(proposeSymbol('object-pool', new Set()), 'Ob');
  assert.equal(proposeSymbol('object-pool', new Set(['Ob'])), 'Oj');
});
