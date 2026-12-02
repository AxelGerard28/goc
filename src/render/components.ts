import { html, attr, type SafeHtml } from './html.ts';
import { FAMILY_LABELS, type Family, type Scope } from '../content/schema.ts';
import type { Pattern } from '../content/catalogue.ts';
import { initials, type Author } from '../content/authors.ts';
import type { RenderContext } from './context.ts';

export const familyClass = (family: Family) => `fam-${family}`;

export const SCOPE_LABELS: Record<Scope, string> = { class: 'classe', object: 'objet' };

export const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-11-30" → "30/11/2026" (format de la maquette). */
/** Nom de l'école, avec un lien vers son site s'il est renseigné. */
export function schoolName(ctx: RenderContext): SafeHtml | string {
  const { school, school_url } = ctx.site;
  return school_url ? html`<a href="${school_url}">${school}</a>` : school;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function pill(text: string | SafeHtml, dot: 'accent' | 'ink' = 'accent'): SafeHtml {
  return html`<p class="pill"><span class="pill__dot pill__dot--${dot}" aria-hidden="true"></span>${text}</p>`;
}

/** Pastille ronde avec le symbole d'un pattern, aux couleurs de sa famille. */
export function symbolChip(p: Pick<Pattern, 'symbol' | 'family'>): SafeHtml {
  return html`<span class="symbol-chip ${familyClass(p.family)}" aria-hidden="true">${p.symbol}</span>`;
}

export function avatar(a: Author): SafeHtml {
  return html`<span class="avatar" aria-hidden="true">${initials(a.name)}</span>`;
}

/** Lien vers une fiche si elle est publiée ; sinon le texte seul, signalé « à venir ». */
export function patternLink(ctx: RenderContext, p: Pattern, content: SafeHtml | string, className?: string): SafeHtml {
  const href = ctx.patternHref(p);
  return href
    ? html`<a${attr('class', className)} href="${href}">${content}</a>`
    : html`<span${attr('class', className ? `${className} is-upcoming` : 'is-upcoming')}>${content}<span class="upcoming-note"> (fiche à venir)</span></span>`;
}

export function authorList(ctx: RenderContext, authors: Author[]): SafeHtml {
  return html`${authors.map(
    (a, i) => html`${i > 0 ? (i === authors.length - 1 ? ' et ' : ', ') : ''}<a href="${ctx.url(`auteurs/#auteur-${a.id}`)}">${a.name}</a>`,
  )}`;
}

export function familyName(f: Family): string {
  return FAMILY_LABELS[f].name;
}
