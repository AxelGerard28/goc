import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaptArticleHtml, formatSize } from '../src/render/pages/white-paper.ts';

const toBook = (href: string) => (href === '/patterns/state/' ? '#fiche-state' : `https://exemple.org${href}`);

test('les id et ancres d’une fiche sont préfixés pour rester uniques dans le whitepaper', () => {
  const out = adaptArticleHtml(
    '<section aria-labelledby="probleme"><h2 id="probleme">Problème</h2><a href="#solution">voir</a></section>',
    'fiche-strategy',
    toBook,
  );
  assert.equal(out, '<section aria-labelledby="fiche-strategy--probleme"><h2 id="fiche-strategy--probleme">Problème</h2><a href="#fiche-strategy--solution">voir</a></section>');
});

test('les liens vers le site passent par le résolveur (fiche → ancre interne, reste → URL publique)', () => {
  const out = adaptArticleHtml('<a href="/patterns/state/">State</a> <a href="/auteurs/">auteurs</a>', 'fiche-strategy', toBook);
  assert.equal(out, '<a href="#fiche-state">State</a> <a href="https://exemple.org/auteurs/">auteurs</a>');
});

test('les SVG Mermaid ne sont pas modifiés (leurs id sont déjà propres à la fiche)', () => {
  const svg = '<svg id="diagramme-strategy-md-1"><marker id="m"></marker><path marker-end="url(#m)"/></svg>';
  const out = adaptArticleHtml(`<figure class="diagram">${svg}</figure><h2 id="code">Code</h2>`, 'fiche-strategy', toBook);
  assert.equal(out, `<figure class="diagram">${svg}</figure><h2 id="fiche-strategy--code">Code</h2>`);
});

test('le poids du PDF est affiché en Ko ou en Mo', () => {
  assert.equal(formatSize(300), '1 Ko');
  assert.equal(formatSize(610_307), '596 Ko');
  assert.equal(formatSize(1.25 * 1024 * 1024), '1,3 Mo');
});
