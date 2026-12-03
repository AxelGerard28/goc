import { html } from '../html.ts';
import { layout, whitePaperLink } from '../layout.ts';
import type { RenderContext } from '../context.ts';
import { FAMILIES, FAMILY_LABELS } from '../../content/schema.ts';
import { familyClass, pad, pill, patternLink, authorList } from '../components.ts';

/** Accueil : le tableau périodique généré depuis les front matters (GOC-25). */
export function renderHome(ctx: RenderContext): string {
  const { catalogue, site } = ctx;
  const patterns = catalogue.all;
  const families = FAMILIES.filter((f) => patterns.some((p) => p.family === f));
  const count = (f: string) => patterns.filter((p) => p.family === f).length;

  const tiles = patterns.map((p) => {
    const fam = FAMILY_LABELS[p.family];
    const href = ctx.patternHref(p);
    // Nom accessible = texte visible (« Strategy Stratégie ») + complément pour les lecteurs d'écran (RGAA 6.1).
    const visual = html`<span class="tile__top" aria-hidden="true"><span class="tile__num">${pad(p.number)}</span><span class="tile__fam">${fam.letter}</span></span>
      <span class="tile__symbol" aria-hidden="true">${p.symbol}</span>
      <span class="tile__names"><span class="tile__en">${p.name}</span> <span class="tile__fr" lang="fr">${p.name_fr}</span><span class="sr-only">, n° ${pad(p.number)}, famille ${fam.name}${href ? '' : ', fiche à venir'}</span></span>`;
    return html`<li data-family="${p.family}">${
      href
        ? html`<a class="tile ${familyClass(p.family)}" href="${href}">${visual}</a>`
        : html`<div class="tile tile--upcoming ${familyClass(p.family)}">${visual}<span class="tile__upcoming" aria-hidden="true">à venir</span></div>`
    }</li>`;
  });

  const start = site.start_path
    .map((s) => ({ step: s, p: catalogue.get(s.id) }))
    .filter((x) => x.p !== undefined);
  const featured = site.featured ? catalogue.get(site.featured.id) : undefined;

  const main = html`<div class="container page">
  <div class="home-hero">
    <div class="home-hero__text">
      ${pill('Knowledge Base · Gang of Four')}
      <h1 class="display"><span class="nowrap">${patterns.length} patterns.</span> <span class="nowrap">${families.length} familles.</span><br><span class="text-accent">Un vocabulaire commun.</span></h1>
    </div>
    <div class="filters" role="group" aria-label="Filtrer par famille" data-filters hidden>
      <button type="button" class="filter" data-family="all" aria-pressed="true">Toutes · ${patterns.length}</button>
      ${families.map((f) => html`<button type="button" class="filter" data-family="${f}" aria-pressed="false">${FAMILY_LABELS[f].name} · ${count(f)}</button>`)}
    </div>
  </div>
  <p class="sr-only" role="status" data-filter-status></p>

  <h2 class="sr-only">Tableau périodique des patterns</h2>
  <ol class="periodic" data-periodic>
    ${tiles}
  </ol>

  <ul class="legend" aria-label="Légende des couleurs">
    ${families.map((f) => html`<li><span class="legend__swatch ${familyClass(f)}" aria-hidden="true"></span>${FAMILY_LABELS[f].letter} · ${FAMILY_LABELS[f].name}</li>`)}
  </ul>

  <div class="cards">
    ${start.length > 0
      ? html`<section class="card card--outline" aria-labelledby="parcours">
      <p class="eyebrow">Par où commencer</p>
      <h2 id="parcours" class="card__title">Un parcours en ${start.length === 4 ? 'quatre' : start.length} patterns</h2>
      <ol class="path">
        ${start.map(({ step, p }, i) => html`<li><span class="path__num" aria-hidden="true">${pad(i + 1)}</span>${patternLink(ctx, p!, p!.name, 'path__link')}<span class="path__hint">${step.hint}</span></li>`)}
      </ol>
    </section>`
      : ''}
    ${featured && site.featured
      ? html`<section class="card card--soft" aria-labelledby="semaine">
      <p class="eyebrow">Pattern de la semaine</p>
      <div class="featured">
        <span class="featured__symbol ${familyClass(featured.family)}" aria-hidden="true">${featured.symbol}</span>
        <div>
          <h2 id="semaine" class="card__title">${featured.name}</h2>
          ${catalogue.authorsOf(featured).length > 0 ? html`<p class="meta">Fiche rédigée par ${authorList(ctx, catalogue.authorsOf(featured))}</p>` : ''}
        </div>
      </div>
      <p class="lead">${site.featured.summary}</p>
      ${ctx.patternHref(featured)
        ? html`<a class="button" href="${ctx.patternHref(featured)!}">Lire la fiche ${featured.name}<span aria-hidden="true">→</span></a>`
        : html`<p class="meta">Fiche à venir.</p>`}
    </section>`
      : ''}
  </div>

  ${ctx.whitePaper
    ? html`<section class="cta" aria-labelledby="whitepaper">
    <div>
      <h2 id="whitepaper" class="card__title">Le whitepaper des design patterns</h2>
      <p>Toutes les fiches publiées dans un seul PDF : sommaire cliquable, liens entre les fiches, diagrammes et code.</p>
    </div>
    ${whitePaperLink(ctx, 'button button--lime', 'Télécharger le whitepaper')}
  </section>`
    : ''}

  <p class="credit">Avec toute notre gratitude à <a href="https://refactoring.guru/fr/design-patterns">refactoring.guru</a>, qui a rendu ces patterns accessibles à tous.</p>
</div>`;

  return layout(ctx, {
    title: `${site.title} : les design patterns expliqués`,
    description: site.description,
    path: '',
    current: 'tableau',
    main,
    scripts: [ctx.assets.scripts['family-filter']],
  });
}
