# APPset — Faro School

Dépôt de développement de la plateforme éducative **Faro School**.

## Projet

- **Nom** : Faro School
- **Objectif** : Plateforme éducative moderne pour le secondaire, SaaS multi-tenant cellulaire, sécurisée par conception
- **Propriétaire** : Jean Arole Fotsing (@FOJEROLE)
- **Dépôt** : git@github.com:FOJEROLE/APPset.git
- **Cloud cible** : NEXUS (cloud privé développé par Jean Arole)
- **Design** : voir `docs/superpowers/specs/2026-04-14-plateforme-educative-design.md`

## Structure du projet

```
APPset/
├── CLAUDE.md                 # Instructions pour Claude Code
├── README.md                 # Documentation du projet (Task 11)
├── package.json              # Root monorepo
├── pnpm-workspace.yaml       # Workspaces pnpm
├── turbo.json                # Config Turborepo
├── tsconfig.base.json        # Config TypeScript partagée
├── docs/                     # Design specs, plans, ADR, runbooks
├── infra/                    # Docker local, Terraform, Helm
├── scripts/                  # Scripts utilitaires
├── apps/                     # Frontend et autres apps (Next.js)
├── packages/                 # Packages partagés (types, utils)
└── services/                 # Microservices backend (NestJS)
```

## Rôle de Claude

- **Claude est l'expert technique** — il doit challenger toute proposition obsolète, risquée ou sous-optimale.
- Ne jamais accepter passivement une suggestion : évaluer, comparer aux meilleures pratiques actuelles, et proposer des alternatives si nécessaire.
- Signaler proactivement les anti-patterns, les failles de sécurité et les choix d'architecture douteux.

## Sécurité — Defense in Depth

La sécurité est **non négociable** et doit être intégrée à chaque couche :

- Valider et assainir toutes les entrées (inputs)
- Principe du moindre privilège partout (permissions, tokens, accès)
- Sécuriser les dépendances (audit, versions fixées, pas de dépendances inutiles)
- Headers de sécurité, CSP, CORS restrictifs pour les apps web
- Pas de secrets dans le code — utiliser des variables d'environnement ou un gestionnaire de secrets
- Suivre les recommandations OWASP
- Chaque couche assume que les autres ont échoué

## Principes d'architecture

- **Séparation totale logique métier / technologie** — La logique métier ne dépend JAMAIS d'une technologie concrète (DB, message broker, framework). Chaque technologie est interchangeable. Utiliser des interfaces/ports et des adaptateurs (Hexagonal Architecture).
- **Chaque service communique via des contrats (interfaces)** — jamais d'appel direct à une implémentation concrète.
- **Si on ne peut pas remplacer une technologie (NATS → Kafka, PostgreSQL → MySQL) en ne changeant que l'adaptateur, l'architecture est mauvaise.**

## Conventions

### Git

- Branche principale : `main`
- Messages de commit en français ou anglais, concis et descriptifs
- Créer une branche par fonctionnalité (`feature/nom`, `fix/nom`, `test/nom`)
- Ne jamais commit de secrets, clés API, ou fichiers sensibles

### Code

- Commenter le code en français si pertinent, sinon en anglais
- Privilégier la clarté et la simplicité
- Écrire des tests pour chaque fonctionnalité significative
- Appliquer les principes de secure coding dès la conception

### Organisation (monorepo Turborepo)

- `apps/` : applications (frontend Next.js, outils en apps)
- `packages/` : packages partagés entre services (types, utilitaires, configs)
- `services/` : microservices backend (NestJS, hexagonal architecture)
- Chaque app/package/service a son propre README local

## Commandes utiles

```bash
# État du dépôt
git status
git log --oneline -10

# Monorepo
pnpm install              # Installe toutes les dépendances
pnpm build                # Build tous les workspaces
pnpm test                 # Exécute tous les tests
pnpm lint                 # Lint + format check

# Infra locale (dès Task 7)
make dev                  # Démarre Postgres + NATS + Redis + MinIO
make down                 # Arrête l'infra
```

## Notes

- Ce dépôt sert d'espace d'expérimentation — la structure peut évoluer selon les besoins.
- Toujours vérifier que le code fonctionne avant de commit.
