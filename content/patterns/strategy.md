---
id: strategy
number: 20
symbol: Sg
name: Strategy
name_fr: Stratégie
aliases: [Policy]
family: behavioral
scope: [object]
intent: "Définir une famille d'algorithmes, placer chacun dans sa propre classe et les rendre interchangeables."
intent_highlight: interchangeables
authors: [camille-exemple]
updated: 2026-11-30
status: published
related:
  - { id: state, relation: "même structure, autre intention" }
  - { id: template-method, relation: "par héritage" }
  - { id: command }
  - { id: decorator }
source: https://refactoring.guru/fr/design-patterns/strategy
---

## Problème

Un panier calcule sa remise. Au début il n'y en a qu'une. Puis arrivent la remise étudiant, le code promo, les soldes, la fidélité. Chaque nouveauté ajoute un `if` dans la même méthode, que plus personne n'ose toucher.

La classe change pour des raisons qui n'ont rien à voir entre elles : elle viole le principe de responsabilité unique, et chaque modification risque de casser les autres cas.

## Solution

Extraire chaque calcul dans sa propre classe, derrière une interface commune. Le panier ne connaît plus que cette interface : il reçoit une stratégie et lui délègue le travail.

:::analogie
Pour aller à la gare, vous pouvez marcher, prendre le bus ou un vélo. La destination ne change pas, seule la manière d'y aller change, et vous la choisissez selon le temps, le budget ou la météo.
:::

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Strategy
  accDescr: Panier contient une StrategieDeRemise. StrategieDeRemise est une interface avec la méthode appliquer, implémentée par SansRemise, RemiseEtudiant et CodePromo.
  class Panier {
    -remise: StrategieDeRemise
    +total(montant) number
  }
  class StrategieDeRemise {
    <<interface>>
    +appliquer(montant) number
  }
  Panier o--> StrategieDeRemise
  StrategieDeRemise <|.. SansRemise
  StrategieDeRemise <|.. RemiseEtudiant
  StrategieDeRemise <|.. CodePromo
```

Le contexte dépend de l'abstraction, jamais des implémentations concrètes.

## Code

```ts group="remise" title="Panier.ts" {11-13}
interface StrategieDeRemise {
  appliquer(montant: number): number;
}

class RemiseEtudiant implements StrategieDeRemise {
  appliquer(montant: number) { return montant * 0.8; }
}

class Panier {
  constructor(private remise: StrategieDeRemise) {}

  total(montant: number) {
    return this.remise.appliquer(montant);
  }
}
```

```java group="remise" title="Panier.java"
interface StrategieDeRemise {
  double appliquer(double montant);
}

class RemiseEtudiant implements StrategieDeRemise {
  public double appliquer(double montant) { return montant * 0.8; }
}

class Panier {
  private final StrategieDeRemise remise;

  Panier(StrategieDeRemise remise) { this.remise = remise; }

  double total(double montant) {
    return remise.appliquer(montant);
  }
}
```

```cs group="remise" title="Panier.cs"
interface IStrategieDeRemise
{
    decimal Appliquer(decimal montant);
}

class RemiseEtudiant : IStrategieDeRemise
{
    public decimal Appliquer(decimal montant) => montant * 0.8m;
}

class Panier(IStrategieDeRemise remise)
{
    public decimal Total(decimal montant) => remise.Appliquer(montant);
}
```

```python group="remise" title="panier.py"
from typing import Protocol


class StrategieDeRemise(Protocol):
    def appliquer(self, montant: float) -> float: ...


class RemiseEtudiant:
    def appliquer(self, montant: float) -> float:
        return montant * 0.8


class Panier:
    def __init__(self, remise: StrategieDeRemise) -> None:
        self._remise = remise

    def total(self, montant: float) -> float:
        return self._remise.appliquer(montant)
```

À pratiquer : le kata *Pricing* se refactore naturellement vers ce pattern.

## Quand l'utiliser

- Plusieurs variantes d'un même algorithme coexistent et doivent pouvoir être échangées à l'exécution.
- Une méthode est dominée par un gros `switch` sur un type ou un mode.
- Vous voulez isoler une logique métier de ses détails de calcul pour la tester séparément.

:::a-retenir
En TypeScript, une simple fonction `(montant: number) => number` est souvent une stratégie suffisante : pas besoin d'une classe par variante.
:::

## Avantages et limites

:::avantages
- Ouvert à l'extension, fermé à la modification
- Algorithmes testables isolément
- Composition plutôt qu'héritage
:::

:::limites
- Surdimensionné pour deux variantes stables
- Le client doit connaître les stratégies
- Une simple fonction suffit souvent
:::
