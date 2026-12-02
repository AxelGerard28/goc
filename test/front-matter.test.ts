import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontMatter } from '../src/content/front-matter.ts';
import { BuildError } from '../src/errors.ts';

test('sépare les métadonnées du corps Markdown', () => {
  const doc = parseFrontMatter('---\nid: strategy\nnumber: 20\n---\n## Problème\n', 'strategy.md');
  assert.deepEqual(doc.data, { id: 'strategy', number: 20 });
  assert.equal(doc.body, '## Problème\n');
  assert.equal(doc.bodyStartLine, 5);
});

test('accepte les fins de ligne Windows', () => {
  const doc = parseFrontMatter('---\r\nid: a\r\n---\r\ncorps', 'a.md');
  assert.deepEqual(doc.data, { id: 'a' });
  assert.equal(doc.body, 'corps');
});

test('un fichier sans front matter est une erreur qui cite le fichier', () => {
  assert.throws(
    () => parseFrontMatter('## Problème', 'content/patterns/x.md'),
    (e: unknown) => e instanceof BuildError && e.file === 'content/patterns/x.md' && e.line === 1,
  );
});

test('un front matter non refermé est une erreur', () => {
  assert.throws(() => parseFrontMatter('---\nid: a\n', 'a.md'), BuildError);
});

test('un YAML invalide arrête le build en citant le fichier et la ligne du fichier', () => {
  // ligne 1 = "---", ligne 2 = id, ligne 3 = YAML cassé
  assert.throws(
    () => parseFrontMatter('---\nid: a\nname: [Strategy\n---\n', 'a.md'),
    (e: unknown) => e instanceof BuildError && e.file === 'a.md' && e.line !== undefined && e.line >= 3,
  );
});

test('lineOf retrouve la ligne d’une clé, même imbriquée', () => {
  const doc = parseFrontMatter('---\nid: a\nrelated:\n  - id: state\n    relation: x\n---\n', 'a.md');
  assert.equal(doc.lineOf(['id']), 2);
  assert.equal(doc.lineOf(['related', 0, 'id']), 4);
  assert.equal(doc.lineOf(['inconnu']), undefined);
});

test('le front matter doit être un objet', () => {
  assert.throws(() => parseFrontMatter('---\n- a\n- b\n---\n', 'a.md'), BuildError);
});
