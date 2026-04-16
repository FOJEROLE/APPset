# ADR-0002 : Monorepo Turborepo

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

L'architecture microservices implique de nombreux services et packages partagés. Les options sont :

- Multi-repo : un repo par service
- Monorepo : tous les services dans un seul repo

Un dev solo doit pouvoir cloner, builder, tester en une seule commande. Une équipe de 50+ doit pouvoir collaborer sans cauchemars de versionning inter-repos.

## Décision

**Monorepo Turborepo avec pnpm workspaces.**

## Alternatives évaluées

- **Nx** : plus de features que Turbo, mais plus opinionated et courbe d'apprentissage plus raide
- **Lerna** : en fin de vie, repris par Nx
- **Multi-repo** : overhead CI/CD, versionning coordonné devient un cauchemar
- **Rush** : solide mais moins adopté dans l'écosystème TypeScript moderne

## Conséquences

### Positives

- Un seul `git clone`
- Refactor cross-services atomique
- Types partagés (packages internes) vérifiés à la compilation
- Cache de build Turborepo très rapide (local et distant)
- Migration vers multi-repo facile plus tard (chaque package est déjà isolé)

### Négatives / compromis

- CI unique pour tout le repo (mais Turbo cache limite le coût)
- Droits d'accès moins granulaires qu'en multi-repo
