import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ServerResponse } from 'node:http';
import { loadConfig } from './config.ts';
import { build, createServices, report } from './build.ts';
import { createStaticServer } from './server.ts';

/**
 * Serveur de développement (GOC-02) : brouillons visibles, reconstruction à chaque modification
 * de content/ ou public/, et rechargement du navigateur par Server-Sent Events.
 * Le code du générateur (src/) est surveillé par `node --watch-path`, qui relance ce processus.
 */
const base = loadConfig();
// Sortie séparée de dist/ : un build de dev (avec brouillons) ne peut pas être déployé par erreur.
const config = { ...base, mode: 'development' as const, outDir: process.env.OUT_DIR ? base.outDir : join(base.cacheDir, 'dev-site') };
const port = Number(process.env.PORT ?? 4321);
const services = await createServices(config);
const clients = new Set<ServerResponse>();

const runBuild = async () => {
  const result = await build(config, services);
  report(result, config);
  if (result.ok) for (const c of clients) c.write('event: reload\ndata: {}\n\n');
};

await runBuild();

const server = createStaticServer(config.outDir, config.basePath, async (req, res) => {
  if (req.url === '/__goc/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    res.write('retry: 500\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return true;
  }
  if (req.url === '/__goc/live-reload.js') {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    res.end(await readFile(join(config.cacheDir, 'client', 'live-reload.js')));
    return true;
  }
  return false;
});
server.listen(port, () => console.log(`→ http://localhost:${port}${config.basePath}  (brouillons visibles, Ctrl+C pour arrêter)`));

let timer: NodeJS.Timeout | undefined;
let building = Promise.resolve();
for (const dir of [config.contentDir, config.publicDir]) {
  watch(dir, { recursive: true }, (_event, file) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      console.log(`↻ ${file ?? 'modification'}`);
      building = building.then(runBuild);
    }, 50);
  });
}
