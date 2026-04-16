# ADR-0004 : Hexagonal Architecture (Ports & Adapters)

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

Le principe directeur de Faro School est la séparation totale de la logique métier et de la technologie. Chaque technologie (DB, message broker, cache, provider externe) doit être remplaçable sans modifier la logique métier.

## Décision

Chaque service NestJS suit l'architecture hexagonale :

```
src/
├── domain/           ← Entités, value objects, logique métier pure
├── application/      ← Use cases, orchestration
│   └── ports/        ← Interfaces (IRepository, IEventBus, ...)
├── infrastructure/   ← Adaptateurs concrets (PostgresRepo, NatsBus, ...)
└── main.ts
```

Règles strictes :

- `domain/` n'importe que depuis `domain/`
- `application/` peut importer depuis `domain/` et `application/ports/`
- `infrastructure/` implémente les ports et importe depuis `domain/` et `application/`
- Aucun import de `infrastructure/` depuis `domain/` ou `application/`

## Alternatives évaluées

- **Architecture en couches classique** : rapide à mettre en place mais couple la logique à la techno (ORM, framework web, etc.)
- **Clean Architecture (Uncle Bob)** : similaire, plus verbeuse, plus structurée
- **Vertical slices** : découpage par feature plutôt que par couche, intéressant mais moins standard dans l'écosystème NestJS

## Conséquences

### Positives

- Remplacement de techno = changer l'adaptateur, zéro impact sur la logique métier
- Tests unitaires du domain ultra-rapides (zéro dépendance externe)
- Séparation des préoccupations forte, code plus lisible et maintenable à 50+ devs
- Enforcement par ESLint + dependency-cruiser (bloque les violations en CI)

### Négatives / compromis

- Plus de fichiers (interfaces + implémentations)
- Courbe d'apprentissage pour les devs non habitués
