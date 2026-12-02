/**
 * Détecte les liens et ancres cassés dans dist/ (GOC-32).
 * Liens internes cassés : échec (code de sortie 1). Liens externes : signalés seulement, sans bloquer
 * (et vérifiés en ligne uniquement avec --external).
 */
import { readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { loadConfig } from '../src/config.ts';
import { listHtmlFiles } from '../src/build.ts';

export interface PageLinks {
  ids: Set<string>;
  links: string[];
}

export function extractLinks(html: string): PageLinks {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!));
  const links = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g), ...html.matchAll(/\ssrcset="([^"]+)"/g)]
    .flatMap((m) => (m[0].includes('srcset') ? m[1]!.split(',').map((s) => s.trim().split(/\s+/)[0]!) : [m[1]!]))
    .map((l) => l.replaceAll('&amp;', '&'));
  return { ids, links };
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const config = loadConfig();
  const checkExternal = process.argv.includes('--external');
  const files = await listHtmlFiles(config.outDir);
  const pages = new Map<string, PageLinks>();
  for (const f of files) pages.set(f, extractLinks(await readFile(f, 'utf8')));

  const broken: string[] = [];
  const external = new Map<string, string[]>();

  for (const [file, { ids, links }] of pages) {
    const pageUrl = '/' + relative(config.outDir, file).replace(/index\.html$/, '');
    for (const link of links) {
      if (/^(mailto:|tel:|data:)/.test(link)) continue;
      if (/^https?:\/\//.test(link)) {
        external.set(link, [...(external.get(link) ?? []), pageUrl]);
        continue;
      }
      if (link.startsWith('/__goc/')) continue;
      const url = new URL(link, `http://site${config.basePath === '/' ? '' : config.basePath.slice(0, -1)}${pageUrl}`);
      const where = `${relative(config.rootDir, file)} → ${link}`;
      if (!url.pathname.startsWith(config.basePath)) {
        broken.push(`${where} (hors du basePath ${config.basePath})`);
        continue;
      }
      let target = join(config.outDir, decodeURIComponent(url.pathname.slice(config.basePath.length)));
      if (url.pathname.endsWith('/')) target = join(target, 'index.html');
      if (!(await exists(target))) {
        broken.push(`${where} (fichier absent)`);
        continue;
      }
      const anchor = decodeURIComponent(url.hash.slice(1));
      if (anchor) {
        const targetIds = target === file ? ids : pages.get(target)?.ids;
        if (targetIds && !targetIds.has(anchor)) broken.push(`${where} (ancre #${anchor} introuvable)`);
      }
    }
  }

  console.log(`${files.length} pages, ${external.size} liens externes`);
  if (checkExternal) {
    for (const [link, from] of external) {
      try {
        const res = await fetch(link, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(10_000) });
        if (!res.ok) console.warn(`⚠ externe ${res.status} : ${link} (depuis ${from[0]})`);
      } catch (e) {
        console.warn(`⚠ externe injoignable : ${link} (${(e as Error).message})`);
      }
    }
  }
  if (broken.length) {
    for (const b of broken) console.error(`✖ lien cassé : ${b}`);
    process.exitCode = 1;
  } else console.log('✔ aucun lien interne cassé');
}

if (import.meta.main) await main();
