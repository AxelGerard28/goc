---
id: decorator
number: 9
symbol: De
name: Decorator
name_fr: Décorateur
aliases: [Wrapper]
family: structural
scope: [object]
intent: "Ajouter des responsabilités à un objet en l'enveloppant, sans toucher à sa classe."
authors: []
updated: 2026-11-30
status: draft
related:
  - { id: strategy }
source: https://refactoring.guru/fr/design-patterns/decorator
---

<!-- Squelette à compléter : suivez content/patterns/_template.md, ajoutez-vous dans authors,
     puis passez status à published. Cette fiche n'apparaît pas dans le build de production. -->

## Problème


Une classe existante fait déjà son travail de base, mais il faut ajouter des comportements à certains objets.

Modifier la classe d'origine ? Ca va la surcharger et la rendre fragile.
Créer une sous-classe pour chaque combinaison possible ? Ca va faire exploser le nombre de classes dès que les options s'accumulent.
## Solution

Le pattern **Décorateur** garde un composant de base simple au centre et enveloppe cet objet dans des couches qui exposent **la même interface**.

Comme des poupées russes ou les couches autour d'une planète, chaque couche ajoute son comportement avant ou après avoir appelé la couche d'en dessous, jusqu'au noyau central. Pour celui qui utilise l'objet, rien ne change : il appelle toujours la même méthode.
## Structure

```mermaid
classDiagram
    accTitle: Diagramme de classes simple du pattern Décorateur
    accDescr: Interface MessageSender implémentée par SimpleSender et BaseDecorator, avec LogDecorator et SecureDecorator qui héritent de BaseDecorator.

    class MessageSender {
        <<interface>>
        +send(text: String) void
    }

    class SimpleSender {
        +send(text: String) void
    }

    class BaseDecorator {
        -wrappee: MessageSender
        +send(text: String) void
    }

    class LogDecorator {
        +send(text: String) void
    }

    class SecureDecorator {
        +send(text: String) void
    }

    MessageSender <|.. SimpleSender
    MessageSender <|.. BaseDecorator
    BaseDecorator <|-- LogDecorator
    BaseDecorator <|-- SecureDecorator
    BaseDecorator o-- MessageSender
```
## Code

```java
interface MessageSender {
    void send(String text);
}

class SimpleSender implements MessageSender {
    public void send(String text) {
        System.out.println("Message envoyé : " + text);
    }
}

abstract class BaseDecorator implements MessageSender {
    protected MessageSender wrappee;

    public BaseDecorator(MessageSender wrappee) {
        this.wrappee = wrappee;
    }

    public void send(String text) {
        wrappee.send(text);
    }
}

class LogDecorator extends BaseDecorator {
    public LogDecorator(MessageSender wrappee) {
        super(wrappee);
    }

    public void send(String text) {
        System.out.println("[LOG] Début de l'envoi");
        super.send(text);
    }
}

class SecureDecorator extends BaseDecorator {
    public SecureDecorator(MessageSender wrappee) {
        super(wrappee);
    }

    public void send(String text) {
        super.send("[SÉCURISÉ] " + text);
    }
}

public class Main {
    public static void main(String[] args) {
        MessageSender sender = new LogDecorator(new SecureDecorator(new SimpleSender()));
        sender.send("Bonjour !");
    }
}
```

## Quand l'utiliser

Quand on veut ajouter ou enlever des options à un objet sans toucher à sa classe de base.

Quand créer une sous-classe pour chaque combinaison d'options deviendrait trop lourd.

À éviter si un simple if suffit.

## Avantages et limites

Avantages :

On combine les options librement sans créer plein de sous-classes.

Chaque couche ne fait qu'une seule chose simple.

On garde toujours la même méthode à appeler.

Limites :

L'ordre des couches change le résultat final.

Quand il y a beaucoup de couches, suivre le code pas à pas devient long.