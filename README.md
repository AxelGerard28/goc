# Gang of Coda (GoC_)

![Gang of Coda : les 22 design patterns du Gang of Four expliqués par les étudiant·es de Coda Dijon, avec un aperçu de la fiche Strategy sur mobile](public/social-preview.png)

Base de connaissances sur les 22 design patterns du Gang of Four, écrite en Markdown par les étudiant·es de Coda Dijon, et générée en **site 100 % statique** par un générateur maison en **TypeScript 7**.

```bash
nvm use                      # Node 24 (exécute le TypeScript nativement)
npm ci
npx playwright install chromium-headless-shell   # rendu Mermaid au build et audit
npm run dev                  # http://localhost:4321 : brouillons visibles, rechargement automatique
```

| Commande | Rôle |
|---|---|
| `npm run build` | génère le site de production dans `dist/` (fiches publiées seulement). Code de sortie ≠ 0 à la moindre erreur |
| `npm run build:dev` | idem avec les brouillons |
| `npm run dev` | serveur local, reconstruit à chaque modification de `content/` ou `public/` |
| `npm run typecheck` | vérification des types avec `tsc` 7 |
| `npm test` | tests unitaires et d'intégration (`node:test`) |
| `npm run check-links` | liens et ancres internes (bloquant), `-- --external` pour les liens externes |
| `npm run audit` | axe-core (WCAG 2.2 AA) + budget de poids, requêtes, DOM et EcoIndex par page |
| `npm run new-pattern <id>` | nouvelle fiche à partir du modèle |
| `npm run social-preview` | régénère `public/social-preview.png` (1280×640, README et balises Open Graph / Twitter) à partir du site construit : lancer `npm run build` avant |

Variables : `BASE_PATH=/depot/` (site servi dans un sous-dossier, ex. GitHub Pages), `OUT_DIR`, `CONTENT_DIR`, `PORT`.

Pour écrire une fiche : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Architecture

```
content/                 contenu : fiches Markdown + YAML (seule partie que les rédacteur·rices modifient)
  patterns/<id>.md       une fiche = un fichier ; _template.md = modèle
  authors.yaml           référentiel des auteur·rices ; site.yaml = réglages éditoriaux
src/
  content/               lecture, front matter, schéma zod, catalogue (unicité, liens, ordre, brouillons)
  markdown/              unified : [[liens]], encadrés, sections + sommaire, Shiki, onglets, Mermaid
  render/                gabarits HTML (tag html`` qui échappe par défaut) et pages
  client/                3 petits scripts d'amélioration progressive, compilés par tsc 7
  styles/site.css        une seule feuille de styles
  build.ts  dev.ts  server.ts  images.ts  new-pattern.ts
scripts/                 check-links, audit (axe + EcoIndex)
test/                    tests node:test
```

Le build valide **tout** le contenu avant d'écrire quoi que ce soit, puis affiche toutes les erreurs d'un coup, chacune avec `fichier:ligne`.

## Accessibilité (RGAA)

- HTML sémantique : `lang="fr"`, landmarks, titres hiérarchisés, liens d'évitement, `aria-current`, fil d'Ariane.
- Navigation complète au clavier, focus toujours visible, cibles de 44 px.
- Tableau périodique : filtres en `aria-pressed`, tuiles écartées rendues `inert`, résultat annoncé par une région `role="status"`.
- Grille GoF : un vrai `<table>` (en-têtes de lignes et de colonnes), panneau de détail affiché par `:target`, **sans JavaScript**.
- Onglets de code : motif ARIA *tabs* (flèches, Début et Fin). Sans JavaScript, les blocs sont empilés.
- Diagrammes en SVG `role="img"` avec `<title>`/`<desc>` issus de `accTitle`/`accDescr`.
- Contrastes AA vérifiés par test (`test/contrast.test.ts`), `prefers-reduced-motion` et `forced-colors` respectés.
- Audit axe-core en CI : aucun défaut sérieux ou critique toléré.

## Éco-conception (RGESN)

- Zéro framework côté client : 3 scripts de 1 à 3 Ko, chargés seulement sur les pages qui en ont besoin.
- Coloration syntaxique (Shiki) et diagrammes (Mermaid) calculés **au build** : 0 octet de bibliothèque envoyé au navigateur.
- Polices auto-hébergées (2 fichiers woff2, sous-ensemble latin), aucune ressource tierce, aucun traceur.
- Photos en AVIF/WebP responsive et lazy ; DOM du code compacté (tokens fusionnés).
- Recherche Pagefind : index statique fragmenté, chargé uniquement sur `/recherche/`.
- Budget vérifié en CI par page : ≤ 300 Ko, ≤ 15 requêtes, ≤ 800 nœuds, EcoIndex ≥ B.
- Badge EcoIndex statique dans le pied de page (`ecoindex` dans `content/site.yaml`) : pas de script tiers. `npm run audit` échoue si la note affichée est meilleure que la pire page mesurée.

## Licence

| Partie | Licence |
|---|---|
| Code du générateur | [MIT](LICENSE) |
| Contenu (`content/`) et site généré | [CC BY-SA 4.0](LICENSE-CONTENT) : réutilisation libre, en citant les auteur·rices et en partageant à l'identique |
| Polices | [SIL OFL 1.1](public/fonts/LICENSE.txt) |

Copyright © 2026 les contributeur·rices de Gang of Coda.

## Crédits

Classification issue de *Design Patterns* (Gamma, Helm, Johnson, Vlissides, 1994). Forme des fiches inspirée par [refactoring.guru](https://refactoring.guru/fr/design-patterns). Polices DM Sans et Space Grotesk sous licence SIL OFL 1.1 (`public/fonts/LICENSE.txt`).
