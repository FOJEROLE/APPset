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
├── CLAUDE.md          # Instructions pour Claude Code
├── README.md          # Documentation du projet
└── apps/              # Applications (à créer selon les besoins)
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

### Organisation
- Chaque application ou expérimentation a son propre dossier sous `apps/`
- Documenter chaque app avec un README local

## Commandes utiles

```bash
# État du dépôt
git status
git log --oneline -10

# Nouvelle application
mkdir -p apps/<nom-app>
```

## Notes

- Ce dépôt sert d'espace d'expérimentation — la structure peut évoluer selon les besoins.
- Toujours vérifier que le code fonctionne avant de commit.
