import { html } from '../html.ts';
import { layout } from '../layout.ts';
import type { RenderContext } from '../context.ts';

/** Recherche plein texte (GOC-30) : index Pagefind statique, chargé uniquement sur cette page. */
export function renderSearch(ctx: RenderContext): string {
  const main = html`<div class="container container--narrow page">
  <h1 class="display display--md">Rechercher un pattern</h1>
  <form class="search-page" role="search" action="${ctx.url('recherche/')}" method="get" data-search data-pagefind="${ctx.url('pagefind/pagefind.js')}">
    <label for="q">Nom anglais, nom français ou alias</label>
    <div class="search-page__row">
      <input id="q" name="q" type="search" placeholder="Observateur, Proxy, Builder…" autocomplete="off" enterkeyhint="search">
      <button class="button" type="submit">Rechercher</button>
    </div>
  </form>
  <p class="search-status" role="status" data-search-status></p>
  <ol class="search-results" data-search-results></ol>
  <noscript><p class="lead">La recherche a besoin de JavaScript. Vous pouvez parcourir le <a href="${ctx.url()}">tableau des patterns</a> ou la <a href="${ctx.url('grille-gof/')}">grille GoF</a>.</p></noscript>
</div>`;
  return layout(ctx, {
    title: 'Recherche',
    description: 'Rechercher une fiche par nom anglais, nom français ou alias.',
    path: 'recherche/',
    current: 'recherche',
    main,
    hideHeaderSearch: true,
    scripts: [ctx.assets.scripts.search],
  });
}

export function renderNotFound(ctx: RenderContext): string {
  const main = html`<div class="container container--narrow page">
  <p class="eyebrow">Erreur 404</p>
  <h1 class="display display--md">Cette page n’existe pas (ou plus).</h1>
  <p class="lead">Le pattern que vous cherchez est peut-être encore en cours de rédaction.</p>
  <ul class="link-list">
    <li><a href="${ctx.url()}">Revenir au tableau des patterns</a></li>
    <li><a href="${ctx.url('grille-gof/')}">Explorer la grille GoF</a></li>
    <li><a href="${ctx.url('recherche/')}">Rechercher un pattern</a></li>
  </ul>
</div>`;
  return layout(ctx, { title: 'Page introuvable', description: 'Page introuvable.', path: '404.html', main });
}
