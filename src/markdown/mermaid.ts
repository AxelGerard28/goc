import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export type DiagramResult = { ok: true; svg: string } | { ok: false; error: string };

export interface DiagramRenderer {
  render(diagrams: { source: string; id: string }[]): Promise<DiagramResult[]>;
  close(): Promise<void>;
}

/** Thème Mermaid aux couleurs Coda (GOC-22). */
export const MERMAID_CONFIG = {
  theme: 'base',
  // Libellés en <text> SVG plutôt qu'en HTML dans des <foreignObject> : DOM plus léger, mieux restitué.
  htmlLabels: false,
  fontFamily: '"Space Grotesk", "DM Sans", system-ui, sans-serif',
  themeVariables: {
    fontFamily: '"Space Grotesk", "DM Sans", system-ui, sans-serif',
    fontSize: '15px',
    background: '#FFFFFF',
    primaryColor: '#FFFFFF',
    primaryTextColor: '#1E0D39',
    primaryBorderColor: '#1E0D39',
    secondaryColor: '#DDF849',
    secondaryTextColor: '#1E0D39',
    tertiaryColor: '#F6F5F9',
    lineColor: '#1E0D39',
    textColor: '#1E0D39',
    mainBkg: '#FFFFFF',
    nodeBorder: '#1E0D39',
    classText: '#1E0D39',
  },
  class: { useMaxWidth: true, htmlLabels: false },
  flowchart: { useMaxWidth: true, htmlLabels: false },
} as const;

/**
 * Sobriété du DOM : Mermaid déclare tous ses marqueurs de flèches (agrégation, composition, héritage…),
 * filtres et dégradés, même inutilisés. On ne garde que ceux référencés par url(#id).
 */
export function pruneSvg(svg: string): string {
  const used = new Set([...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]));
  return svg
    .replace(/<(marker|filter|linearGradient|radialGradient)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/g, (whole, _tag: string, id: string) =>
      used.has(id) ? whole : '',
    )
    .replace(/<defs>\s*<\/defs>/g, '');
}

/** Rend le SVG Mermaid accessible : un seul rôle « img » (titre et description issus d'accTitle / accDescr). */
export function accessibleSvg(svg: string): string {
  return svg.replace(/<svg\b[^>]*>/, (tag) =>
    tag
      .replace(/\srole="[^"]*"/, '')
      .replace(/\saria-roledescription="[^"]*"/, '')
      .replace(/^<svg/, '<svg role="img"'),
  );
}

/**
 * Rendu au build avec un navigateur sans interface (Playwright), jamais dans le navigateur du visiteur.
 * Les SVG sont mis en cache sur disque : on ne relance le navigateur que pour un diagramme modifié.
 */
export function createMermaidRenderer(options: { cacheDir: string; fontCss: string }): DiagramRenderer {
  let renderer: import('mermaid-isomorphic').MermaidRenderer | undefined;
  const cacheDir = join(options.cacheDir, 'mermaid');
  const key = (source: string, id: string) =>
    createHash('sha256').update(JSON.stringify([source, id, MERMAID_CONFIG])).digest('hex').slice(0, 24);

  return {
    async render(diagrams) {
      await mkdir(cacheDir, { recursive: true });
      const results: (DiagramResult | undefined)[] = await Promise.all(
        diagrams.map(async (d) => {
          try {
            return { ok: true as const, svg: await readFile(join(cacheDir, `${key(d.source, d.id)}.svg`), 'utf8') };
          } catch {
            return undefined;
          }
        }),
      );
      const missing = diagrams.map((d, i) => ({ d, i })).filter(({ i }) => results[i] === undefined);
      if (missing.length > 0) {
        if (!renderer) {
          const { createMermaidRenderer: create } = await import('mermaid-isomorphic');
          renderer = create();
        }
        // Un appel par diagramme pour maîtriser l'id du SVG (unique dans la page).
        await Promise.all(
          missing.map(async ({ d, i }) => {
            const [settled] = await renderer!([d.source], {
              prefix: d.id,
              css: pathToFileURL(options.fontCss),
              mermaidConfig: MERMAID_CONFIG as never,
            });
            if (settled?.status === 'fulfilled') {
              const svg = accessibleSvg(settled.value.svg);
              await writeFile(join(cacheDir, `${key(d.source, d.id)}.svg`), svg);
              results[i] = { ok: true, svg };
            } else {
              const reason = settled?.reason;
              results[i] = { ok: false, error: reason instanceof Error ? reason.message : String(reason) };
            }
          }),
        );
      }
      return results as DiagramResult[];
    },
    async close() {
      renderer = undefined;
    },
  };
}
