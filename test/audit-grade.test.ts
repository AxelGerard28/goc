import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkBadgeGrade } from '../scripts/ecoindex.ts';

// ecoindex.fr mesure l'URL du site, c'est-à-dire la page d'accueil : c'est elle que le badge doit refléter.
test('badge cohérent avec la note mesurée de la page d’accueil', () => {
  assert.equal(checkBadgeGrade('A', 'A'), undefined);
  assert.equal(checkBadgeGrade('B', 'A'), undefined, 'afficher moins bien que la mesure est permis');
});

test('badge meilleur que la mesure de la page d’accueil : erreur', () => {
  assert.match(checkBadgeGrade('A', 'B') ?? '', /affiche A.*accueil.*B/);
});
