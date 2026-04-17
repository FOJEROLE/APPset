# Architecture

Cette section documente les décisions architecturales structurantes du projet Faro School.

## Architecture Decision Records (ADR)

Les ADR sont dans `decisions/`, numérotés séquentiellement, immuables une fois mergés.

- Si une décision évolue, écrire un nouvel ADR qui supersede l'ancien (ne jamais modifier un ADR existant au-delà des coquilles).
- Statuts possibles : `proposed`, `accepted`, `superseded by #NNNN`, `deprecated`.
- Chaque ADR doit contenir : contexte, décision, conséquences, alternatives évaluées.

## Quand écrire un ADR

Écrire un ADR pour toute décision qui remplit **au moins un** de ces critères :

- Touche plus d'un service ou composant transverse
- Coûte plus d'un jour d'effort à annuler
- Introduit une dépendance externe structurante (runtime, langage, framework, DB)
- Définit une convention que d'autres développeurs devront suivre

Les décisions locales à un service (choix d'une librairie utilitaire, organisation interne d'un module) n'ont pas besoin d'ADR.

## Template

Voir [`decisions/0000-template.md`](decisions/0000-template.md).

## Décisions enregistrées

| #   | Titre                                                                                    | Status   |
| --- | ---------------------------------------------------------------------------------------- | -------- |
| 001 | [TypeScript full-stack](decisions/0001-typescript-fullstack.md)                          | accepted |
| 002 | [Monorepo Turborepo](decisions/0002-turborepo-monorepo.md)                               | accepted |
| 003 | [pnpm comme package manager](decisions/0003-pnpm-package-manager.md)                     | accepted |
| 004 | [Hexagonal Architecture](decisions/0004-hexagonal-architecture.md)                       | accepted |
| 005 | [Docker Compose local](decisions/0005-docker-compose-local-dev.md)                       | accepted |
| 006 | [PostgreSQL Row Level Security](decisions/0006-postgresql-rls-tenant-isolation.md)       | accepted |
| 007 | [mTLS + Service Identity (Zero-Trust interne)](decisions/0007-mtls-service-identity.md)  | accepted |
| 008 | [Runtime schema validation (Zod)](decisions/0008-runtime-schema-validation-zod.md)       | accepted |
| 009 | [Cell Router strictement read-only](decisions/0009-cell-router-read-only.md)             | accepted |
| 010 | [Audit log immuable avec hash chain](decisions/0010-audit-log-immutable.md)              | accepted |
| 011 | [Audit hash chain via trigger PostgreSQL](decisions/0011-audit-hash-chain-pg-trigger.md) | accepted |
| 012 | [Cache Redis intégrité via HMAC-SHA256](decisions/0012-cache-hmac-integrity.md)          | accepted |
