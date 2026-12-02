/// <reference lib="dom" />
/**
 * Audit d'accessibilité et d'éco-conception (GOC-33), sur le site construit dans dist/.
 *  - axe-core (WCAG 2.2 A/AA, base du RGAA) : échec sur tout défaut « serious » ou « critical » ;
 *  - budget par page : poids compressé, nombre de requêtes, taille du DOM, EcoIndex.
 */
import { gzipSync } from 'node:zlib';
import { relative } from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { loadConfig } from '../src/config.ts';
import { listHtmlFiles } from '../src/build.ts';
import { createStaticServer } from '../src/server.ts';
import { ecoindex } from './ecoindex.ts';
import { loadSite } from '../src/content/site.ts';
import { Diagnostics } from '../src/errors.ts';
import { join } from 'node:path';

export const BUDGET = { maxKb: 300, maxRequests: 15, maxDomNodes: 800, minGrade: 'B' };
const GRADES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

const config = loadConfig();
const server = createStaticServer(config.outDir, config.basePath);
await new Promise<void>((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${(server.address() as AddressInfo).port}`;

const pages = (await listHtmlFiles(config.outDir))
  .map((f) => config.basePath + relative(config.outDir, f).replace(/index\.html$/, ''))
  .sort();
pages.push(`${config.basePath}recherche/?q=strategie`);

const browser = await chromium.launch();
const failures: string[] = [];
const rows: string[] = [];
let worstGrade = 'A';

try {
  for (const path of pages) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    let bytes = 0;
    let requests = 0;
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const bodies: Promise<void>[] = [];
    page.on('response', (res) => {
      requests++;
      bodies.push(
        res.body().then(
          (b) => void (bytes += gzipSync(b).length),
          () => undefined, // redirection sans corps
        ),
      );
    });
    await page.goto(origin + path, { waitUntil: 'networkidle' });
    await Promise.all(bodies);
    const dom = await page.evaluate(() => document.getElementsByTagName('*').length);

    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    const blocking = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    const minor = axe.violations.filter((v) => !blocking.includes(v));

    const kb = bytes / 1024;
    const eco = ecoindex(dom, requests, kb);
    if (GRADES.indexOf(eco.grade) > GRADES.indexOf(worstGrade)) worstGrade = eco.grade;
    rows.push(`${path.padEnd(32)} ${kb.toFixed(0).padStart(5)} Ko ${String(requests).padStart(3)} req ${String(dom).padStart(4)} nœuds  EcoIndex ${eco.score} (${eco.grade})  axe : ${blocking.length} bloquant(s), ${minor.length} mineur(s)`);

    for (const v of blocking) failures.push(`${path} : [axe ${v.impact}] ${v.id} : ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')})`);
    for (const v of minor) console.warn(`⚠ ${path} : [axe ${v.impact}] ${v.id} : ${v.help}`);
    for (const e of errors) failures.push(`${path} : erreur JavaScript : ${e}`);
    if (kb > BUDGET.maxKb) failures.push(`${path} : ${kb.toFixed(0)} Ko > budget ${BUDGET.maxKb} Ko`);
    if (requests > BUDGET.maxRequests) failures.push(`${path} : ${requests} requêtes > budget ${BUDGET.maxRequests}`);
    if (dom > BUDGET.maxDomNodes) failures.push(`${path} : ${dom} nœuds > budget ${BUDGET.maxDomNodes}`);
    if (GRADES.indexOf(eco.grade) > GRADES.indexOf(BUDGET.minGrade)) failures.push(`${path} : EcoIndex ${eco.grade} < ${BUDGET.minGrade}`);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(rows.join('\n'));

// Le badge du pied de page ne doit pas afficher une note meilleure que la pire page mesurée.
const shown = (await loadSite(join(config.contentDir, 'site.yaml'), new Diagnostics()))?.config.ecoindex?.grade;
if (shown && GRADES.indexOf(shown) < GRADES.indexOf(worstGrade)) {
  failures.push(`badge EcoIndex : site.yaml affiche ${shown}, mais la page la moins bien notée obtient ${worstGrade}`);
} else if (shown) {
  console.log(`✔ badge EcoIndex : ${shown} (pire page mesurée : ${worstGrade})`);
}
if (failures.length) {
  for (const f of failures) console.error(`✖ ${f}`);
  process.exitCode = 1;
} else {
  console.log(`✔ ${pages.length} pages : aucun défaut axe bloquant, budget respecté`);
}
