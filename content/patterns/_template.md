---
# Modèle de fiche (GOC-35). Créez une fiche avec : npm run new-pattern <id>
# Les fichiers qui commencent par « _ » sont ignorés par le générateur.

id: mon-pattern              # = nom du fichier, donne l'URL /patterns/mon-pattern/
number: 99                   # position dans le catalogue (unique), ordre Précédent / Suivant
symbol: Mp                   # deux lettres, majuscule puis minuscule (unique)
name: My Pattern             # nom anglais
name_fr: Mon pattern         # nom français
aliases: []                  # autres noms, utilisés par la recherche. Ex. [Policy]
family: behavioral           # creational | structural | behavioral
scope: [object]              # class, object, ou [class, object]
intent: "Une phrase qui dit à quoi sert le pattern."
# intent_highlight: sert     # (facultatif) extrait de intent surligné en jaune-vert
authors: []                  # id de content/authors.yaml (au moins un pour publier)
updated: 2026-01-01          # date de dernière mise à jour, AAAA-MM-JJ
status: draft                # draft (visible en dev seulement) | published
related: []                  # ex. - { id: state, relation: "même structure, autre intention" }
# source: https://refactoring.guru/fr/design-patterns/...
---

## Problème

Racontez une situation concrète où le code devient pénible sans ce pattern.
Pour citer une autre fiche, écrivez son nom entre doubles crochets : [[Strategy]].

## Solution

Expliquez l'idée du pattern en quelques phrases.

:::analogie
Une analogie de la vie courante (autres encadrés possibles : `:::attention`, `:::a-retenir`).
:::

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern
  accDescr: Décrivez le diagramme en une phrase pour les lecteurs d'écran.
  class Client
  class Abstraction {
    <<interface>>
    +operation()
  }
  Client --> Abstraction
```

## Code

Des blocs consécutifs avec le même `group` deviennent des onglets.
`title="Fichier.ts"` affiche un titre, `{2-3}` surligne des lignes.

```ts group="exemple" title="Exemple.ts"
interface Abstraction {
  operation(): void;
}
```

```java group="exemple" title="Exemple.java"
interface Abstraction {
  void operation();
}
```

## Quand l'utiliser

- Premier signal qui doit faire penser à ce pattern.
- Deuxième signal.

## Avantages et limites

:::avantages
- Un avantage.
:::

:::limites
- Une limite.
:::
