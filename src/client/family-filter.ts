/**
 * Filtres par famille du tableau périodique (GOC-25).
 * Les tuiles écartées sont estompées et rendues inertes (hors du parcours clavier et des lecteurs d'écran) ;
 * une région de statut annonce le résultat. Sans JavaScript, les filtres restent masqués.
 */
const group = document.querySelector<HTMLElement>('[data-filters]');
const list = document.querySelector<HTMLElement>('[data-periodic]');
const status = document.querySelector<HTMLElement>('[data-filter-status]');

if (group && list) {
  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button[data-family]'));
  const items = Array.from(list.querySelectorAll<HTMLElement>('li[data-family]'));

  const apply = (family: string, button: HTMLButtonElement) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    let shown = 0;
    for (const item of items) {
      const match = family === 'all' || item.dataset.family === family;
      item.classList.toggle('is-dimmed', !match);
      item.inert = !match;
      if (match) shown++;
    }
    if (status) {
      const label = button.textContent?.split('·')[0]?.trim() ?? '';
      status.textContent = family === 'all'
        ? `Les ${shown} patterns sont affichés.`
        : `${shown} patterns de la famille ${label} mis en avant, les autres sont estompés.`;
    }
  };

  group.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-family]');
    if (button) apply(button.dataset.family ?? 'all', button);
  });
  group.hidden = false;
}
