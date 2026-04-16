# Contribuer à Faro School

## Prérequis

- Node.js 22+ (LTS)
- pnpm 9+
- Docker 24+
- Git 2.30+

Vérification : `make prereqs`.

## Workflow

1. Créer une branche depuis `main` : `git checkout -b feature/ma-feature`
2. Développer en suivant les conventions (voir ci-dessous)
3. Commits atomiques conformes à Conventional Commits
4. Pousser et ouvrir une Merge Request vers `main`
5. La CI doit passer (lint, typecheck, tests, deps-check, security-audit)
6. Revue par un autre développeur obligatoire
7. Merge en squash après approbation

## Conventions

### Commits

Conventional Commits obligatoires. Formats acceptés :

- `feat:` — nouvelle fonctionnalité
- `fix:` — correction de bug
- `docs:` — documentation uniquement
- `style:` — formatage (pas de changement de code)
- `refactor:` — refacto sans changement fonctionnel
- `perf:` — amélioration de performance
- `test:` — ajout/modif de tests
- `build:` — système de build ou dépendances
- `ci:` — pipeline CI/CD
- `chore:` — maintenance
- `revert:` — revert d'un commit
- `security:` — correctif sécurité

Exemple : `feat(grades-svc): add idempotency key validation on grade creation`

### Code

- TypeScript **strict** (toutes les options activées dans `tsconfig.base.json`)
- ESLint **type-aware** : pas de `any`, pas d'import non utilisé, pas de promise non awaitée
- Hexagonal Architecture : la couche `domain/` n'importe jamais `infrastructure/`
- Tests obligatoires : unit (domain), integration (adaptateurs), contract (API)
- Commentaires en français OU anglais (cohérence par fichier)
- `lint-staged` applique automatiquement ESLint --fix + Prettier au pre-commit

### Sécurité

- Jamais de secrets commit : scanning via `gitleaks` en pré-commit (à venir)
- Validation stricte des inputs (class-validator) sur toutes les API
- Principe du moindre privilège partout (permissions, rôles, accès DB)
- Revue sécurité obligatoire pour toute modif touchant à l'auth, aux RLS, ou aux secrets

## Ressources

- [Design technique](docs/superpowers/specs/2026-04-14-plateforme-educative-design.md)
- [ADR](docs/architecture/decisions/)
- [Runbooks opérationnels](docs/runbooks/)
