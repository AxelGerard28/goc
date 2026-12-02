import { html, type SafeHtml } from '../html.ts';
import { layout } from '../layout.ts';
import type { RenderContext } from '../context.ts';
import type { Author } from '../../content/authors.ts';
import { familyClass, pill, schoolName } from '../components.ts';

const silhouette = html`<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><circle cx="22" cy="16" r="8"/><path d="M7 39c2-8 8-12 15-12s13 4 15 12"/></svg>`;

function portrait(ctx: RenderContext, a: Author): SafeHtml {
  const img = ctx.photos.get(a.id);
  if (!img) return html`<div class="portrait portrait--empty" aria-hidden="true">${silhouette}</div>`;
  const srcset = (list: { path: string; width: number }[]) => list.map((i) => `${ctx.url(i.path)} ${i.width}w`).join(', ');
  const sizes = '(min-width: 1000px) 240px, (min-width: 520px) 45vw, 90vw';
  return html`<picture class="portrait">
      <source type="image/avif" srcset="${srcset(img.avif)}" sizes="${sizes}">
      <source type="image/webp" srcset="${srcset(img.webp)}" sizes="${sizes}">
      <img src="${ctx.url(img.webp[0]!.path)}" alt="Portrait de ${a.name}" width="${img.width}" height="${img.height}" loading="lazy" decoding="async">
    </picture>`;
}

/** Page « À propos : les auteurs » (GOC-28). */
export function renderAuthors(ctx: RenderContext): string {
  const { catalogue, site } = ctx;
  const authors = [...catalogue.authors].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
  const published = catalogue.visible.length;

  const card = (a: Author) => {
    const fiches = catalogue.patternsBy(a.id);
    return html`<li class="author" id="auteur-${a.id}">
      ${portrait(ctx, a)}
      <div>
        <h3 class="author__name">${a.name}</h3>
        <p class="author__track">${a.track} · promo ${a.promo}</p>
      </div>
      ${fiches.length
        ? html`<ul class="badges" aria-label="Fiches de ${a.name}">${fiches.map(
            (p) => html`<li><a class="badge" href="${ctx.patternHref(p)!}"><span class="badge__symbol ${familyClass(p.family)}" aria-hidden="true">${p.symbol}</span>${p.name}</a></li>`,
          )}</ul>`
        : html`<p class="meta">Fiche en cours de rédaction</p>`}
      ${a.links.length ? html`<ul class="author__links">${a.links.map((l) => html`<li><a href="${l.url}">${l.label}<span class="sr-only"> de ${a.name}</span></a></li>`)}</ul>` : ''}
    </li>`;
  };

  const main = html`<div class="container page">
  <section class="about-hero" aria-labelledby="titre-auteurs">
    <div class="about-hero__text">
      ${pill(`À propos · Promo ${site.promo}`)}
      <h1 id="titre-auteurs" class="display display--lg">Gang of Four, 1994.<br><mark class="highlight">Gang of Coda</mark>, ${site.promo}.</h1>
    </div>
    <div class="about-hero__side">
      <p class="lead">Les fiches de ce site ont été écrites, codées et relues par les étudiantes et étudiants de la promo ${site.promo} de ${schoolName(ctx)}. Une façon d’apprendre les patterns en les expliquant aux autres.</p>
      <dl class="stats">
        <div class="stat stat--dark"><dt>fiches publiées</dt><dd>${published}</dd></div>
        <div class="stat"><dt>auteurs et autrices</dt><dd>${authors.length}</dd></div>
      </dl>
    </div>
  </section>

  <section aria-labelledby="t-auteurs">
    <div class="section-head">
      <h2 id="t-auteurs" class="h2">Les auteurs et autrices</h2>
      <p class="meta">Par ordre alphabétique · chaque badge renvoie à une fiche</p>
    </div>
    <ul class="authors">
      ${authors.map(card)}
    </ul>
  </section>

  <div class="cards cards--spaced">
    ${site.mentors.length
      ? html`<section class="card card--soft" aria-labelledby="encadrement">
      <p class="eyebrow" id="encadrement">Encadrement pédagogique</p>
      ${site.mentors.map((m) => html`<h2 class="card__title">${m.name}</h2><p>${m.role}</p>`)}
    </section>`
      : ''}
    <section class="card card--outline" aria-labelledby="merci">
      <p class="eyebrow">Merci</p>
      <h2 id="merci" class="card__title">À ceux qui ont ouvert la voie</h2>
      <p>Erich Gamma, Richard Helm, Ralph Johnson et John Vlissides pour <cite>Design Patterns</cite> (1994), et Alexander Shvets pour <a href="https://refactoring.guru/fr/design-patterns">refactoring.guru</a>, qui a inspiré la forme de ces fiches.</p>
    </section>
  </div>

  ${site.repository
    ? html`<section class="cta" aria-labelledby="contribuer">
    <div>
      <h2 id="contribuer" class="card__title">Une fiche à corriger ou enrichir ?</h2>
      <p>Les prochaines promos reprennent le flambeau : chaque fiche peut être améliorée.</p>
    </div>
    <a class="button button--lime" href="${site.repository}/blob/main/CONTRIBUTING.md">Proposer une contribution<span aria-hidden="true">→</span></a>
  </section>`
    : ''}
</div>`;

  return layout(ctx, {
    title: 'À propos : les auteurs et autrices',
    description: `Les étudiantes et étudiants de la promo ${site.promo} de ${site.school} qui ont écrit les fiches.`,
    path: 'auteurs/',
    current: 'auteurs',
    main,
  });
}
