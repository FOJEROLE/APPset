# ADR-0003 : pnpm comme package manager

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

Un monorepo avec des dizaines de packages a besoin d'un package manager performant, strict sur les dépendances, et supportant nativement les workspaces.

## Décision

Utiliser **pnpm 9+** comme package manager.

## Alternatives évaluées

- **npm** : workspaces supportés mais pas de strict hoisting, installations lentes
- **yarn classic (v1)** : maintenance arrêtée
- **yarn berry (v4)** : Plug'n'Play cause trop de friction avec l'écosystème
- **bun** : prometteur mais trop jeune pour un projet long-terme en 2026

## Conséquences

### Positives

- Installations 2-3x plus rapides que npm
- Stockage déduppliqué sur le disque (content-addressable store)
- Strict par défaut : une dépendance non déclarée ne résout pas accidentellement
- Workspaces robustes et largement adoptés

### Négatives / compromis

- Incompatibilités occasionnelles avec des packages qui assument le hoisting npm (rares)
- Nécessite `corepack` pour être installé de façon reproductible
