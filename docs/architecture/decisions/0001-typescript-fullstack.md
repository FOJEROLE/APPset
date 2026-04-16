# ADR-0001 : TypeScript full-stack (Next.js + NestJS)

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : tous services et frontend

## Contexte

La plateforme Faro School doit livrer rapidement une V1 avec un développeur solo, tout en restant maintenable par une équipe de 50+ développeurs à terme. Le stack technique doit :

- Ne pas limiter les features (temps réel, PDF, i18n, auth, etc.)
- Supporter nativement une architecture microservices hexagonale
- Permettre le partage de code et de types entre services et frontend
- Avoir un écosystème mature et une communauté active

## Décision

Utiliser TypeScript en mode strict comme langage unique pour :

- Frontend : **Next.js 15+** (App Router, React Server Components, ESM natif)
- Services backend : **NestJS 11+** (modulaire, hexagonal-friendly, support ESM mature)
- Packages partagés : **TypeScript** (types, utilitaires)

Note ESM/CJS : le monorepo root est en ESM (`"type": "module"`). Les services NestJS 11 supportent ESM nativement via SWC ; un service peut choisir CJS localement en déclarant `"type": "commonjs"` dans son propre `package.json` si une dépendance critique l'exige.

## Alternatives évaluées

- **PHP (Laravel)** : bon ORM, mais écosystème temps réel faible et culture de framework moins modulaire pour des microservices
- **Python (FastAPI/Django)** : excellent pour CRUD/data, mais typage optionnel et runtime async bancal
- **Java (Spring Boot)** : robuste, mais vélocité de développement 2-3x inférieure en V1 solo
- **Go** : parfait pour le control plane, mais écosystème web applicatif immature (ORM, i18n)

## Conséquences

### Positives

- Un seul langage à maîtriser pour un nouveau dev
- Partage de types entre back et front (contrats API vérifiés à la compilation)
- Hot reload et DX excellents (Next.js + tsx)
- Écosystème NPM massif
- Support hexagonal natif dans NestJS (modules, DI, guards)

### Négatives / compromis

- Performance raw inférieure à Go ou Rust pour les services CPU-bound (acceptable : la charge est I/O bound)
- Dépendance au runtime Node.js (single-threaded, à surveiller pour CPU-bound)

## Références

- Spec Faro School section 11
