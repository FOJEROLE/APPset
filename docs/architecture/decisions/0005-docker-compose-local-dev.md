# ADR-0005 : Docker Compose pour le développement local

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

Un développeur doit pouvoir démarrer l'ensemble des dépendances d'infrastructure (PostgreSQL, NATS, Redis, MinIO) en une commande, dans un environnement reproductible, sans installer de services globaux sur sa machine.

## Décision

**Docker Compose v2** comme orchestrateur local, avec images officielles et volumes persistants.

## Alternatives évaluées

- **Services natifs (Homebrew/apt)** : rapide mais non reproductible, pollue la machine
- **Nix / devcontainer** : reproductibilité parfaite mais courbe d'adoption trop raide
- **Minikube / kind (Kubernetes local)** : overkill pour le dev local, lent à démarrer

## Conséquences

### Positives

- `docker compose up -d` démarre tout
- Identique sur macOS, Linux, WSL2
- Healthchecks, volumes nommés, configs versionnées dans Git
- Sert aussi aux tests d'intégration (Testcontainers pointe sur ces services ou en démarre des éphémères)

### Négatives / compromis

- Nécessite Docker Desktop / Docker Engine installé localement
- Ne reflète pas exactement la prod (K8s), mais suffisant pour la plupart des développements
