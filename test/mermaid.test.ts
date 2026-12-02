import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accessibleSvg, pruneSvg } from '../src/markdown/mermaid.ts';

const svg = `<svg id="d" role="graphics-document document" aria-roledescription="classDiagram"><title>T</title><style>#d{fill:red}</style>`
  + `<g><defs><marker id="d_aggregationStart"><path d="M0"/></marker></defs>`
  + `<defs><marker id="d_compositionStart"><path d="M1"/></marker></defs>`
  + `<defs><filter id="drop"><feDropShadow/></filter></defs>`
  + `<path marker-start="url(#d_aggregationStart)" d="M2"/></g></svg>`;

test('pruneSvg retire les marqueurs, filtres et defs que le diagramme n’utilise pas', () => {
  const out = pruneSvg(svg);
  assert.ok(out.includes('id="d_aggregationStart"'), 'marqueur utilisé conservé');
  assert.ok(!out.includes('d_compositionStart'), 'marqueur inutilisé retiré');
  assert.ok(!out.includes('<filter'), 'filtre inutilisé retiré');
  assert.equal(out.match(/<defs>/g)?.length, 1, 'defs vides retirés');
});

test('accessibleSvg : un seul rôle img, sans rôle de document', () => {
  assert.match(accessibleSvg(svg), /^<svg role="img" id="d">/);
});
