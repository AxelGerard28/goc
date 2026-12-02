import type { ThemeRegistration } from 'shiki';

/**
 * Thème de coloration aux couleurs Coda (GOC-16) : fond bleu nuit, mots-clés jaune-vert.
 * Chaque couleur de texte est testée pour un contraste AA (≥ 4,5:1) sur le fond (test/contrast.test.ts).
 */
export const CODA_CODE_COLORS = {
  background: '#1E0D39',
  foreground: '#FFFFFF',
  keyword: '#DDF849',
  string: '#FFC9F0',
  number: '#FFD27A',
  type: '#9FE6FF',
  function: '#FFFFFF',
  comment: '#B7AFCB',
} as const;

const c = CODA_CODE_COLORS;

export const codaTheme: ThemeRegistration = {
  name: 'coda',
  type: 'dark',
  colors: { 'editor.background': c.background, 'editor.foreground': c.foreground },
  fg: c.foreground,
  bg: c.background,
  tokenColors: [
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: c.comment, fontStyle: 'italic' } },
    {
      scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.operator.new', 'keyword.control', 'variable.language.this', 'variable.language.self', 'constant.language'],
      settings: { foreground: c.keyword },
    },
    { scope: ['string', 'string.quoted', 'string.template', 'punctuation.definition.string'], settings: { foreground: c.string } },
    { scope: ['constant.numeric'], settings: { foreground: c.number } },
    { scope: ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.other.inherited-class', 'entity.name.type.interface'], settings: { foreground: c.type } },
    { scope: ['entity.name.function', 'support.function', 'meta.function-call'], settings: { foreground: c.function, fontStyle: 'bold' } },
  ],
};
