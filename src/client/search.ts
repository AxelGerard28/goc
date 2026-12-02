/**
 * Recherche plein texte (GOC-30) avec l'API JavaScript de Pagefind : l'index est statique, découpé
 * en petits fragments, et ne se charge que sur cette page.
 */
interface PagefindResult {
  url: string;
  excerpt: string;
  meta: { title?: string; symbol?: string; intent?: string };
}
interface Pagefind {
  init(): Promise<void>;
  search(query: string): Promise<{ results: { data(): Promise<PagefindResult> }[] }>;
}

const form = document.querySelector<HTMLFormElement>('[data-search]');
const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
const status = document.querySelector<HTMLElement>('[data-search-status]');
const list = document.querySelector<HTMLOListElement>('[data-search-results]');

let pagefind: Promise<Pagefind> | undefined;
const load = () => (pagefind ??= import(form!.dataset.pagefind!).then(async (pf: Pagefind) => (await pf.init(), pf)));

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? 's' : ''}`;
}

let latest = 0;
async function run(query: string): Promise<void> {
  const id = ++latest;
  const q = query.trim();
  if (!list || !status) return;
  if (!q) {
    list.replaceChildren();
    status.textContent = '';
    return;
  }
  status.textContent = 'Recherche en cours…';
  try {
    const pf = await load();
    const { results } = await pf.search(q);
    const data = await Promise.all(results.slice(0, 20).map((r) => r.data()));
    if (id !== latest) return;
    list.replaceChildren(
      ...data.map((r) => {
        const li = document.createElement('li');
        li.className = 'search-result';
        const a = document.createElement('a');
        a.href = r.url;
        a.className = 'search-result__title';
        a.textContent = r.meta.title ?? r.url;
        const intent = document.createElement('p');
        intent.className = 'search-result__intent';
        intent.textContent = r.meta.intent ?? '';
        const excerpt = document.createElement('p');
        excerpt.className = 'search-result__excerpt';
        // L'extrait vient de notre propre index ; Pagefind échappe le texte et n'ajoute que <mark>.
        excerpt.innerHTML = r.excerpt;
        li.append(a, intent, excerpt);
        return li;
      }),
    );
    status.textContent = data.length
      ? `${plural(data.length, 'résultat')} pour « ${q} ».`
      : `Aucun résultat pour « ${q} ». Essayez le nom anglais, le nom français ou un alias.`;
  } catch {
    if (id === latest) status.textContent = 'La recherche est indisponible pour le moment.';
  }
}

if (form && input) {
  const initial = new URLSearchParams(location.search).get('q') ?? '';
  input.value = initial;
  if (initial) void run(initial);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const url = new URL(location.href);
    url.searchParams.set('q', input.value);
    history.replaceState(null, '', url);
    void run(input.value);
  });

  let timer: number | undefined;
  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void run(input.value), 250);
  });
  input.addEventListener('focus', () => void load(), { once: true });
}
