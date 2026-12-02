/**
 * Onglets multi-langages (GOC-17), motif ARIA « tabs ».
 * Sans JavaScript, les blocs restent empilés sous leur intitulé de langage.
 * Flèches gauche/droite, Début et Fin déplacent le focus ; le langage choisi est retenu d'une fiche à l'autre.
 */
const STORAGE_KEY = 'goc:langage';

function readPreference(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function savePreference(lang: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* stockage indisponible : on garde le choix pour cette page seulement */
  }
}

interface TabGroup {
  tabs: HTMLButtonElement[];
  panels: HTMLElement[];
  select(index: number, focus?: boolean): void;
}

const groups: TabGroup[] = [];

function selectLanguage(lang: string): void {
  for (const g of groups) {
    const i = g.panels.findIndex((p) => p.dataset.lang === lang);
    if (i !== -1) g.select(i);
  }
}

function enhance(container: HTMLElement, groupIndex: number): void {
  const panels = Array.from(container.querySelectorAll<HTMLElement>(':scope > .code-tabs__panel'));
  if (panels.length < 2) return;

  const tablist = document.createElement('div');
  tablist.className = 'code-tabs__list';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Langage de l’exemple');

  const tabs = panels.map((panel, i) => {
    const label = panel.querySelector<HTMLElement>('.code-tabs__label');
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'code-tabs__tab';
    tab.id = `onglet-${groupIndex}-${i}`;
    tab.textContent = label?.textContent ?? panel.dataset.lang ?? `Exemple ${i + 1}`;
    tab.setAttribute('role', 'tab');
    panel.id ||= `panneau-${groupIndex}-${i}`;
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    label?.setAttribute('hidden', '');
    tablist.append(tab);
    return tab;
  });

  const group: TabGroup = {
    tabs,
    panels,
    select(index, focus = false) {
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[i]!.hidden = !selected;
      });
      if (focus) tabs[index]!.focus();
    },
  };

  tablist.addEventListener('click', (event) => {
    const tab = (event.target as Element).closest<HTMLButtonElement>('[role="tab"]');
    if (!tab) return;
    const lang = panels[tabs.indexOf(tab)]?.dataset.lang;
    if (lang) {
      savePreference(lang);
      selectLanguage(lang);
    }
  });

  tablist.addEventListener('keydown', (event) => {
    const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (current === -1) return;
    const last = tabs.length - 1;
    const target =
      event.key === 'ArrowRight' ? (current === last ? 0 : current + 1)
      : event.key === 'ArrowLeft' ? (current === 0 ? last : current - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : -1;
    if (target === -1) return;
    event.preventDefault();
    group.select(target, true);
    const lang = panels[target]?.dataset.lang;
    if (lang) savePreference(lang);
  });

  container.prepend(tablist);
  container.classList.add('is-enhanced');
  groups.push(group);

  const preferred = readPreference();
  const start = preferred ? panels.findIndex((p) => p.dataset.lang === preferred) : -1;
  group.select(start === -1 ? 0 : start);
}

document.querySelectorAll<HTMLElement>('.code-tabs').forEach(enhance);
