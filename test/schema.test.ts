import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePattern } from '../src/content/schema.ts';

const valid = {
  id: 'strategy',
  number: 20,
  symbol: 'Sg',
  name: 'Strategy',
  name_fr: 'Stratégie',
  aliases: ['Policy'],
  family: 'behavioral',
  scope: ['object'],
  intent: 'Rendre des algorithmes interchangeables.',
  intent_highlight: 'interchangeables',
  authors: ['camille-exemple'],
  updated: '2026-11-30',
  status: 'published',
  related: [{ id: 'state', relation: 'même structure' }],
};

test('un front matter complet est accepté', () => {
  const r = validatePattern(valid);
  assert.equal(r.success, true);
});

test('les champs facultatifs reçoivent une valeur par défaut', () => {
  const { aliases: _a, related: _r, intent_highlight: _i, ...minimal } = valid;
  const r = validatePattern(minimal);
  assert.equal(r.success, true);
  if (r.success) {
    assert.deepEqual(r.data.aliases, []);
    assert.deepEqual(r.data.related, []);
  }
});

test('un champ obligatoire manquant donne une erreur explicite qui nomme le champ', () => {
  const { intent: _intent, ...sansIntent } = valid;
  const r = validatePattern(sansIntent);
  assert.equal(r.success, false);
  if (!r.success) {
    assert.deepEqual(r.issues[0]?.path, ['intent']);
    assert.match(r.issues[0]?.message ?? '', /intent/);
  }
});

test('family n’accepte que les valeurs prévues', () => {
  const r = validatePattern({ ...valid, family: 'comportement' });
  assert.equal(r.success, false);
  if (!r.success) assert.match(r.issues[0]?.message ?? '', /creational.*structural.*behavioral/);
});

test('scope n’accepte que class et object', () => {
  assert.equal(validatePattern({ ...valid, scope: ['module'] }).success, false);
  assert.equal(validatePattern({ ...valid, scope: [] }).success, false);
  assert.equal(validatePattern({ ...valid, scope: ['class', 'object'] }).success, true);
});

test('symbol fait deux lettres : majuscule puis minuscule', () => {
  assert.equal(validatePattern({ ...valid, symbol: 'SG' }).success, false);
  assert.equal(validatePattern({ ...valid, symbol: 'S' }).success, false);
});

test('une fiche publiée doit avoir au moins un·e auteur·rice', () => {
  assert.equal(validatePattern({ ...valid, authors: [] }).success, false);
  assert.equal(validatePattern({ ...valid, status: 'draft', authors: [] }).success, true);
});

test('intent_highlight doit apparaître dans intent', () => {
  assert.equal(validatePattern({ ...valid, intent_highlight: 'absent' }).success, false);
});

test('updated est une date ISO', () => {
  assert.equal(validatePattern({ ...valid, updated: '30/11/2026' }).success, false);
});

test('une clé inconnue est refusée (faute de frappe)', () => {
  assert.equal(validatePattern({ ...valid, familly: 'behavioral' }).success, false);
});
