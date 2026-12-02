import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalogue } from '../src/content/catalogue.ts';
import { Diagnostics } from '../src/errors.ts';
import { camille, meta, sam, source } from './helpers.ts';

const strategy = meta({ id: 'strategy', number: 20, symbol: 'Sg', name: 'Strategy', name_fr: 'Stratégie', aliases: ['Policy'] });
const state = meta({ id: 'state', number: 19, symbol: 'St', name: 'State', name_fr: 'État', authors: ['sam'] });
const visitor = meta({ id: 'visitor', number: 22, symbol: 'Vi', name: 'Visitor', status: 'draft', authors: [] });
const factory = meta({ id: 'factory-method', number: 1, symbol: 'Fm', name: 'Factory Method', family: 'creational' });

function build(metas = [strategy, state, visitor, factory], mode: 'production' | 'development' = 'production') {
  const d = new Diagnostics();
  const cat = buildCatalogue(metas.map((m) => source(m)), [camille, sam], mode, d);
  return { cat, d };
}

test('les fiches sont triées selon number', () => {
  const { cat } = build();
  assert.deepEqual(cat.all.map((p) => p.number), [1, 19, 20, 22]);
});

test('en production, un brouillon n’est pas visible ; en dev, si', () => {
  assert.deepEqual(build().cat.visible.map((p) => p.id), ['factory-method', 'state', 'strategy']);
  assert.deepEqual(build(undefined, 'development').cat.visible.map((p) => p.id), ['factory-method', 'state', 'strategy', 'visitor']);
});

test('Précédent / Suivant suivent l’ordre du catalogue, sans lien aux extrémités', () => {
  const { cat } = build();
  assert.equal(cat.neighbours('factory-method').prev, undefined);
  assert.equal(cat.neighbours('factory-method').next?.id, 'state');
  assert.equal(cat.neighbours('strategy').prev?.id, 'state');
  // visitor est un brouillon : strategy est la dernière fiche publiée
  assert.equal(cat.neighbours('strategy').next, undefined);
});

test('symbol et number sont uniques dans le catalogue', () => {
  const twin = meta({ id: 'twin', number: 20, symbol: 'Sg' });
  const { d } = build([strategy, twin]);
  assert.equal(d.errors.length, 2);
  assert.match(d.errors.map((e) => e.message).join('\n'), /number 20.*strategy/);
  assert.match(d.errors.map((e) => e.message).join('\n'), /symbol « Sg ».*strategy/);
});

test('le champ authors ne référence que des id existants', () => {
  const { d } = build([meta({ id: 'x', number: 1, symbol: 'Xx', authors: ['inconnu'] })]);
  assert.equal(d.errors.length, 1);
  assert.match(d.errors[0]?.message ?? '', /inconnu/);
});

test('une référence related inconnue fait échouer le build', () => {
  const { d } = build([meta({ id: 'x', number: 1, symbol: 'Xx', related: [{ id: 'nope' }] })]);
  assert.equal(d.errors.length, 1);
  assert.match(d.errors[0]?.message ?? '', /nope/);
});

test('findByName résout nom anglais, nom français, alias et id, sans tenir compte de la casse', () => {
  const { cat } = build();
  for (const name of ['Strategy', 'stratégie', 'Policy', 'strategy']) assert.equal(cat.findByName(name)?.id, 'strategy');
  assert.equal(cat.findByName('Inconnu'), undefined);
});

test('les fiches d’un·e auteur·rice et les auteur·rices d’une fiche', () => {
  const { cat } = build();
  assert.deepEqual(cat.patternsBy('camille').map((p) => p.id), ['factory-method', 'strategy']);
  assert.deepEqual(cat.authorsOf(cat.get('state')!).map((a) => a.name), ['Sam Modèle']);
});
