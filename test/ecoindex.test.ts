import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ecoindex } from '../scripts/ecoindex.ts';
import { extractLinks } from '../scripts/check-links.ts';

test('EcoIndex : une page minuscule est notée A, une page lourde est mal notée', () => {
  assert.deepEqual(ecoindex(0, 0, 0), { score: 100, grade: 'A' });
  assert.equal(ecoindex(150, 8, 120).grade, 'A');
  assert.equal(ecoindex(3000, 300, 9000).grade, 'G');
});

test('extractLinks repère href, src, srcset et les id', () => {
  const r = extractLinks('<a href="/a/#x">a</a><img src="i.webp" srcset="a.avif 240w, b.avif 480w"><h2 id="x">');
  assert.deepEqual(r.links, ['/a/#x', 'i.webp', 'a.avif', 'b.avif']);
  assert.ok(r.ids.has('x'));
});
