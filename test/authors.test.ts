import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAuthors } from '../src/content/authors.ts';
import { Diagnostics } from '../src/errors.ts';

const yaml = `- id: camille-exemple
  name: Camille Exemple
  track: Bachelor Développeur Fullstack
  promo: "2028"
  photo: camille-exemple.jpg
  links:
    - { label: GitHub, url: "https://github.com/exemple" }
- id: sam-modele
  name: Sam Modèle
  track: Bachelor
  promo: "2028"
`;

test('lit le référentiel des auteur·rices', () => {
  const d = new Diagnostics();
  const authors = parseAuthors(yaml, 'authors.yaml', d);
  assert.equal(d.hasErrors, false);
  assert.equal(authors.length, 2);
  assert.equal(authors[0]?.links[0]?.label, 'GitHub');
  assert.deepEqual(authors[1]?.links, []);
});

test('un id en double est une erreur qui cite la ligne', () => {
  const d = new Diagnostics();
  parseAuthors(yaml + yaml.replace(/sam-modele/, 'autre'), 'authors.yaml', d);
  assert.equal(d.errors.length, 1);
  assert.match(d.errors[0]?.message ?? '', /camille-exemple/);
  assert.equal(d.errors[0]?.line, 12);
});

test('un champ manquant est signalé avec sa position', () => {
  const d = new Diagnostics();
  parseAuthors('- id: a\n  promo: "2028"\n  track: x\n', 'authors.yaml', d);
  assert.equal(d.errors.length, 1);
  assert.match(d.errors[0]?.message ?? '', /name/);
  assert.equal(d.errors[0]?.line, 1);
});
