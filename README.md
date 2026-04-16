# Faro School

Plateforme éducative moderne pour le secondaire — SaaS multi-tenant cellulaire, sécurisée par conception.

## Vue d'ensemble

Faro School est une plateforme de gestion scolaire nouvelle génération, destinée aux établissements du secondaire. Elle combine :

- Une **UX moderne** au niveau des meilleures apps grand public
- Une **sécurité defense-in-depth** à 11 couches (de l'edge à l'audit)
- Une **architecture cellulaire** qui scale horizontalement sans compromis sur l'isolation
- Un **code propre** suivant le principe de séparation totale logique / technologie (Hexagonal Architecture)

Voir le **design complet** : [`docs/superpowers/specs/2026-04-14-plateforme-educative-design.md`](docs/superpowers/specs/2026-04-14-plateforme-educative-design.md).

## Statut

**V1 — en cours de construction.** Aucune version publique disponible.

## Stack technique

| Couche            | Technologie                        |
| ----------------- | ---------------------------------- |
| Frontend          | Next.js 15+ (App Router)           |
| Services backend  | NestJS 11+ + TypeScript strict     |
| Base de données   | PostgreSQL 16 + Row Level Security |
| Messaging         | NATS JetStream                     |
| Cache             | Redis 7                            |
| Stockage fichiers | S3-compatible (MinIO en dev)       |
| Auth              | Keycloak                           |
| Observabilité     | OpenTelemetry + Grafana stack      |
| Orchestration     | Kubernetes                         |
| IaC               | Terraform + Helm                   |
| CI/CD             | GitLab CI/CD + ArgoCD              |

## Démarrage rapide (dev local)

### Prérequis

- Node.js 22+ (via `nvm use` ou équivalent)
- pnpm 9+ (installé via `corepack`)
- Docker 24+ et Docker Compose v2+

Vérification : `make prereqs`.

### Installation

```bash
make install   # pnpm install
make dev       # démarre PostgreSQL, NATS, Redis, MinIO via Docker Compose
```

### Services disponibles en local

| Service    | URL                                              | Credentials                      |
| ---------- | ------------------------------------------------ | -------------------------------- |
| PostgreSQL | `localhost:5432`                                 | `faro_dev` / `faro_dev_password` |
| NATS       | `localhost:4222` (monitoring : `localhost:8222`) | —                                |
| Redis      | `localhost:6379`                                 | —                                |
| MinIO      | `localhost:9000` (console : `localhost:9001`)    | `faro_dev` / `faro_dev_password` |

### Commandes courantes

```bash
make help        # affiche toutes les commandes
make check       # lint + typecheck + deps-check + tests
make format      # formate tout le code
make down        # arrête l'infra locale
```

## Architecture

Voir :

- [Design complet](docs/superpowers/specs/2026-04-14-plateforme-educative-design.md)
- [Architecture Decision Records](docs/architecture/decisions/)

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Voir [LICENSE](LICENSE).
