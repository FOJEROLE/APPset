# Faro School — Design

**Date** : 2026-04-14
**Auteur** : Jean Arole Fotsing + Claude (co-design)
**Status** : Draft — en attente validation utilisateur
**Nom du projet** : Faro School (hébergé sur le cloud NEXUS)

---

## 1. Vision globale

### 1.1 Pourquoi cette plateforme ?

Les plateformes éducatives actuelles sont soit **vieillissantes** (Pronote, Moodle, Blackboard) soit **fermées** (Canvas, Skolengo). Toutes partagent les mêmes défauts :

- UX datée, lente, peu attrayante pour les élèves nés avec TikTok et Discord
- Architectures monolithiques difficiles à étendre
- Sécurité en afterthought (patchée au fil des incidents)
- Pas d'API publique ou alors incomplète
- Écosystèmes verrouillés, pas d'interopérabilité

**Notre proposition de valeur** : une plateforme éducative **moderne, sécurisée par conception, extensible, et attrayante**, qui :

- Offre une expérience utilisateur au niveau des meilleures apps grand public
- Protège les données des élèves avec une rigueur defense-in-depth
- Est construite avec une architecture cellulaire (micro-services, multi-tenant isolé) qui scale horizontalement
- Sépare logique métier et technologie — chaque composant technique est interchangeable

### 1.2 Pour qui ?

**V1 — Public cible principal** : établissements du **secondaire**.

- Utilisateurs : élèves, enseignants, personnel administratif, direction, parents
- Contextes d'usage : gestion quotidienne de l'école (notes, absences, emplois du temps, communication)
- Marchés : architecture i18n-ready dès le jour 1, V1 livrée en français + anglais
- Système éducatif de référence pour V1 : **à confirmer** (candidat par défaut : système français — notation sur 20, trimestres, bulletins). L'architecture est paramétrable pour supporter d'autres systèmes via configuration, pas via code.

**V2+** : extension prévue au primaire et à l'enseignement supérieur, avec adaptation modulaire.

### 1.3 Ce qui nous différencie

| Dimension           | Concurrents                | Notre plateforme                                       |
| ------------------- | -------------------------- | ------------------------------------------------------ |
| **UX**              | Fonctionnelle mais austère | Moderne, captivante, mobile-first                      |
| **Sécurité**        | Superficielle (TLS + auth) | Defense in depth à 11 couches, RLS, Zero Trust interne |
| **Architecture**    | Monolithique, fermée       | Cellulaire, microservices, API-first                   |
| **Extensibilité**   | Plugins limités, coûteux   | Écosystème d'intégrations ouvert (V2)                  |
| **Coût d'adoption** | Licence par élève, lock-in | SaaS multi-tenant, option self-hosted V2               |
| **Conformité**      | RGPD a posteriori          | RGPD by design, audit trail immuable                   |

### 1.4 Principes directeurs

1. **Sécurité non négociable** — defense in depth à chaque couche
2. **Logique séparée de la technologie** — hexagonal architecture, chaque techno est interchangeable
3. **Cellulaire et multi-tenant** — isolation forte entre établissements
4. **API-first** — toute fonctionnalité exposée via une API documentée (OpenAPI)
5. **Observabilité dès le jour 1** — traces, metrics, logs unifiés (OpenTelemetry)
6. **Livraison V1 pragmatique** — architecture prête pour la complexité future, implémentation simple aujourd'hui

---

## 2. Scope V1 vs V2

### 2.1 Modules V1 (minimum viable pour un usage réel en établissement)

- **identity-svc** — utilisateurs, authentification, rôles, permissions
- **tenancy-svc** — métadonnées établissement, calendrier académique, classes
- **people-svc** — domaine scolaire (élèves, enseignants, parents, liens de parenté)
- **schedule-svc** — emplois du temps, salles, créneaux, matières
- **grades-svc** — notes, évaluations, moyennes, bulletins
- **attendance-svc** — absences, retards, justifications
- **messaging-svc** — messagerie interne, annonces
- **coursework-svc** — cahier de textes, devoirs, ressources
- **files-svc** — stockage de fichiers, URLs signées, antivirus
- **audit-svc** — log immuable de tous les événements
- **notifications-svc** — push, email, SMS via providers externes
- **reporting-svc** — read model CQRS pour 3-5 rapports basiques

### 2.2 Modules V2 (phase suivante)

- **Vie scolaire** : sanctions, observations, conseils de classe
- **LMS / cours en ligne** : vidéos, quiz, parcours pédagogiques
- **Paiements** : frais scolaires, cantine, comptabilité
- **Analytics avancé** : tableaux de bord décisionnels, prédictions de décrochage
- **Intégration ENT** : connexion aux systèmes éducatifs nationaux (France, etc.)

---

## 3. Architecture globale

### 3.1 Vue d'ensemble

```
Internet
   │
   ▼
CDN + WAF (Cloudflare, règles OWASP CRS)
   │
   ▼
L4 Load Balancer
   │
   ▼
API Gateway (3+ instances actif-actif)
   │
   ├──▶ Control Plane
   │     (tenants, billing, auth globale, Cell Scheduler, provisioning-saga)
   │
   ├──▶ Cell Router (stateless, cache Redis + PG source of truth)
   │
   └──▶ Vault (V2) / SOPS + K8s Secrets (V1)

                       │
                       ▼
            ┌──────────────────────┐
            │      Cell #1..N      │
            │                      │
            │  ┌────────────────┐  │
            │  │ Microservices  │  │  (NestJS, mTLS SPIFFE)
            │  └────────────────┘  │
            │  ┌────────────────┐  │
            │  │  PostgreSQL    │  │  (RLS, schémas par service)
            │  └────────────────┘  │
            │  ┌────────────────┐  │
            │  │  NATS JetStream│  │  (events + outbox relay)
            │  └────────────────┘  │
            │  ┌────────────────┐  │
            │  │  Redis         │  │  (cache, idempotency)
            │  └────────────────┘  │
            └──────────────────────┘
                       │
                       ▼
         OTEL Collector (Tempo + Prometheus + Loki)
```

### 3.2 Principes d'isolation

Chaque cellule est un **déploiement complet et autonome**. Les cellules ne communiquent pas entre elles. L'isolation est garantie à 3 niveaux :

1. **Réseau** — cellule isolée (VPC/namespace K8s dédié)
2. **Application** — JWT avec tenant_id + guards NestJS
3. **Données** — PostgreSQL Row Level Security

### 3.3 Composants transverses

| Composant         | Rôle                                | HA                        | Stack                     |
| ----------------- | ----------------------------------- | ------------------------- | ------------------------- |
| CDN + WAF         | Protection edge                     | Oui (externe)             | Cloudflare                |
| L4 Load Balancer  | Répartition vers Gateway            | Oui                       | Cloud LB / HAProxy        |
| API Gateway       | Point d'entrée, auth, rate limit    | 3+ instances              | Kong / Traefik            |
| Control Plane     | Gestion tenants, billing, scheduler | 3+ instances              | NestJS                    |
| Cell Router       | Lookup tenant→cell                  | Stateless                 | NestJS + Redis cache + PG |
| Cell Scheduler    | Placement des tenants               | Inclus dans Control Plane | NestJS                    |
| Provisioning Saga | Orchestration onboarding            | State machine             | NestJS                    |
| Secrets           | SOPS+K8s (V1), Vault (V2)           | Selon env                 | —                         |
| Observabilité     | Traces/metrics/logs                 | Oui                       | Grafana stack             |

---

## 4. Microservices (par cellule)

### 4.1 Services de domaine

| Service        | Responsabilité                         | Événements publiés                                              |
| -------------- | -------------------------------------- | --------------------------------------------------------------- |
| identity-svc   | Utilisateurs, auth, rôles, permissions | `user.created`, `user.updated`, `user.deactivated`              |
| tenancy-svc    | Tenant, calendrier, classes            | `tenant.configured`, `year.opened`, `term.closed`               |
| people-svc     | Élèves, enseignants, parents, liens    | `student.enrolled`, `teacher.assigned`, `student.class_changed` |
| schedule-svc   | Emplois du temps, salles, matières     | `schedule.published`, `class.cancelled`                         |
| grades-svc     | Notes, évaluations, bulletins          | `grade.recorded`, `report_card.published`                       |
| attendance-svc | Absences, retards, justifications      | `absence.recorded`, `absence.justified`                         |
| messaging-svc  | Messagerie, annonces                   | `message.sent`, `announcement.published`                        |
| coursework-svc | Cahier de textes, devoirs              | `homework.assigned`, `submission.received`                      |

### 4.2 Services transverses

| Service           | Responsabilité                                              |
| ----------------- | ----------------------------------------------------------- |
| files-svc         | Upload/download S3, signed URLs, antivirus, policy d'accès  |
| audit-svc         | Event sourcing — consomme tous les événements, log immuable |
| notifications-svc | Consomme événements, envoie push/email/SMS via providers    |
| reporting-svc     | CQRS read model pour rapports agrégés                       |

### 4.3 Communication inter-services

- **Synchrone** (HTTP/gRPC via mTLS SPIFFE) — pour les besoins immédiats
- **Asynchrone** (NATS JetStream avec JWT + TLS + subject ACL) — pour les événements de domaine
- **Circuit breaker** + **cache local** (TTL court + invalidation par événements) sur tous les appels synchrones

### 4.4 Structure interne (hexagonal architecture)

```
<service>/
├── src/
│   ├── domain/              ← Logique métier pure (interdit d'importer infrastructure)
│   │   ├── entities/
│   │   ├── value-objects/
│   │   └── services/
│   ├── application/         ← Use cases, orchestration
│   │   ├── commands/
│   │   ├── queries/
│   │   └── ports/           ← Interfaces (IGradeRepository, IEventBus, ...)
│   ├── infrastructure/      ← Adaptateurs concrets
│   │   ├── persistence/     ← PostgreSQL impl
│   │   ├── messaging/       ← NATS impl
│   │   └── http/            ← Controllers REST/gRPC
│   └── main.ts
```

**Règle** : `domain` n'importe JAMAIS `infrastructure`. Vérifié par ESLint (`no-restricted-imports`) et `dependency-cruiser` en CI.

---

## 5. Flux de données clés

### 5.1 Onboarding d'un tenant (saga orchestrée)

1. Admin école s'inscrit sur le portail
2. Control Plane crée le tenant (`status=provisioning`)
3. Cell Scheduler choisit une cellule (least-loaded + région)
4. Provisioning Saga démarre (orchestrateur dans le Control Plane) :
   - Créer schéma tenant dans PostgreSQL de la cellule
   - Créer l'admin initial dans identity-svc
   - Activer les RLS policies
5. Si succès : publier `tenant.provisioned`, mettre à jour `status=active`, envoyer email admin
6. Si échec : compensation automatique (suppression des ressources créées partiellement)

### 5.2 Saisie d'une note (chemin nominal)

1. Prof POST `/grades` avec JWT
2. Gateway valide JWT, extrait `tenant_id`
3. Cell Router lookup `tenant_id → cell_id`, forward
4. grades-svc valide l'appartenance élève (cache → people-svc si miss, circuit breaker)
5. Écriture atomique : note + outbox dans la même transaction
6. Outbox relayer (worker 1-2s) publie `grade.recorded` sur NATS
7. Consumers async : notifications-svc, audit-svc, reporting-svc

**Invariants de sécurité** :

- Gateway : JWT signature + expiration + audience + tenant match
- grades-svc : guards RBAC (prof autorisé pour cette classe/matière)
- PostgreSQL : RLS filtre par `tenant_id` (défense ultime)

### 5.3 Consultation bulletin par un parent

1. Parent GET `/report-cards/:id`
2. Gateway → Cell Router → files-svc
3. identity-svc valide : ce parent est-il lié à l'élève propriétaire du bulletin ?
4. Policy check : accès autorisé
5. files-svc génère une signed URL S3 (TTL 5 min)
6. Parent télécharge directement depuis S3 (hors de nos serveurs applicatifs)

PDF généré avec watermark statique (nom élève + date) au moment de `report_card.published`.

---

## 6. Patterns transverses

| Pattern                    | Usage                                                            |
| -------------------------- | ---------------------------------------------------------------- |
| **Outbox**                 | Publication fiable des événements après écriture DB              |
| **Saga avec compensation** | Opérations multi-services (onboarding, inscriptions)             |
| **Circuit breaker**        | Tous les appels synchrones inter-services                        |
| **CQRS**                   | reporting-svc (read model séparé)                                |
| **Rate limiting**          | API Gateway (IP, user, tenant)                                   |
| **Idempotency key**        | Toute API d'écriture (header `Idempotency-Key`, Redis SETEX 24h) |
| **Event versioning**       | Champ `version` dans les schemas NATS, consumers multi-version   |
| **Projection idempotente** | Consumers d'événements stockent `last_seq` par agrégat           |

---

## 7. Sécurité — Defense in Depth (11 couches)

### 7.1 Couches

1. **Edge** : CDN + WAF (Cloudflare, OWASP CRS), DDoS mitigation, bot detection
2. **Transport** : TLS 1.3 partout, HSTS, mTLS interne via SPIFFE/SPIRE
3. **API Gateway** : JWT validation, rate limiting (IP/user/tenant), CORS strict, security headers (CSP, HSTS, X-Frame-Options, ...)
4. **Auth & Authz** : OAuth 2.1 + OIDC via Keycloak, MFA admin (TOTP), RBAC+ABAC (V1 Guards NestJS, V2 OPA/Cedar)
5. **Applicative** : validation `class-validator`, sanitization, guards hiérarchiques (Auth → Tenant → Role → Policy), SAST Semgrep, dependency scan
6. **Données** : PostgreSQL RLS, pgcrypto pour colonnes sensibles, chiffrement au repos, backups chiffrés + PITR
7. **Messaging** : NATS JetStream JWT + TLS + subject ACL (V2 : HMAC signing)
8. **Files** : bucket policies strictes, signed URLs TTL court, antivirus, Object Lock réglementaire
9. **Secrets** : V1 SOPS + K8s Secrets, V2 Vault HA avec secrets dynamiques et rotation auto
10. **Observabilité & Détection** : logs structurés immuables, alerting anomalies, corrélation trace/log/metric
11. **Processus** : principe des deux yeux, audits trimestriels, pentest annuel, incident response plan

### 7.2 CSP progressive

- Phase 1a : `Report-Only` pendant le développement
- Phase 1b (avant GA) : enforced avec `default-src 'self'; script-src 'self' 'nonce-...'`
- Pas d'`unsafe-inline` ni `unsafe-eval`

### 7.3 Menaces & mitigations

| Menace                 | Mitigations                                           |
| ---------------------- | ----------------------------------------------------- |
| DDoS                   | CDN + rate limiting gateway                           |
| SQL injection          | WAF + ORM paramétré + RLS                             |
| XSS                    | Validation + CSP + sanitization                       |
| CSRF                   | Tokens + SameSite cookies                             |
| Fuite cross-tenant     | RLS + tenant guards + isolation cellulaire            |
| Compromis d'un service | mTLS SPIFFE + least privilege DB + secrets dynamiques |
| Vol de credentials     | MFA + rotation auto + TTL court JWT + refresh rotatif |
| Exfiltration massive   | Anomaly detection + rate limiting + watermark         |
| Supply chain           | Dependabot + npm audit + SBOM + lock files            |
| Insider threat         | Audit immuable + deux yeux + RBAC granulaire          |

---

## 8. Gestion des erreurs & résilience

### 8.1 Classification

| Type                   | Exemple           | Réponse                             |
| ---------------------- | ----------------- | ----------------------------------- |
| Validation (4xx)       | Note > 20         | Erreur structurée, pas de retry     |
| Autorisation (401/403) | JWT expiré        | Message clair, redirect login       |
| Conflit métier (409)   | Note déjà saisie  | Idempotency key ou message business |
| Transitoire (5xx)      | Service aval down | Retry + circuit breaker             |
| Permanente (5xx)       | Bug               | Log + alert + DLQ + investigation   |

### 8.2 Format d'erreur (RFC 7807 Problem Details)

Chaque erreur retourne un JSON structuré incluant `trace_id` pour debugging instantané.

### 8.3 Patterns de résilience

- Retry avec backoff exponentiel + jitter (100ms → 400ms → 1600ms, max 3)
- Timeouts explicites partout (HTTP 5s, DB 3s, NATS 2s)
- Circuit breakers (seuils 50% erreur / 10 appels)
- Bulkheads (pools de ressources isolés)
- Graceful degradation (notif down n'empêche pas la saisie de note)
- Graceful shutdown (SIGTERM → drain 30s → SIGKILL)

### 8.4 Erreurs asynchrones (NATS)

- Consumer durable avec reprise au dernier ack
- Retry + DLQ dédiée
- Poison message → parking lot

### 8.5 SLO V1

| Métrique                        | SLO           |
| ------------------------------- | ------------- |
| Disponibilité API (par cellule) | 99.5% mensuel |
| Latence p95                     | < 500ms       |
| Latence p99                     | < 1s          |
| Taux 5xx                        | < 0.5%        |
| Onboarding tenant               | < 30s (p95)   |
| Event → notification email      | < 2 min (p95) |

---

## 9. Stratégie de tests & qualité

### 9.1 Pyramide

| Niveau      | %   | Outils                        | Bloquant merge      |
| ----------- | --- | ----------------------------- | ------------------- |
| Unit        | 55% | Jest                          | Oui                 |
| Integration | 25% | Jest + Testcontainers (reuse) | Oui                 |
| Contract    | 15% | Pact + broker self-hosted     | Oui                 |
| E2E         | 5%  | Playwright (staging, nightly) | Non (investigation) |

### 9.2 Tests sécurité

| Type           | Outil                     | Fréquence       |
| -------------- | ------------------------- | --------------- |
| SAST           | Semgrep + OWASP rules     | À chaque PR     |
| Dep scan       | Dependabot + npm audit    | Continu         |
| Secret scan    | gitleaks                  | Pre-commit + CI |
| Container scan | Trivy                     | Chaque build    |
| DAST           | OWASP ZAP                 | Nightly staging |
| RLS tests      | Tests custom cross-tenant | CI              |

### 9.3 Load tests

- **Smoke** en CI (10 users, 1 min)
- **Full** avant chaque release (1000 users, p95 < 500ms)

### 9.4 Chaos testing

- V1 : scénarios intégrés aux tests d'intégration (arrêt DB, latence NATS via toxiproxy)
- V2 : Chaos Mesh / Litmus automatisé

### 9.5 Qualité du code

- ESLint + Prettier + commitlint (bloquant)
- TypeScript `strict: true`
- `dependency-cruiser` pour les boundaries architecturales
- SonarCloud (V1), SonarQube self-hosted (V2 si justifié)

### 9.6 Environnements

| Env     | Usage                      | Données                      |
| ------- | -------------------------- | ---------------------------- |
| local   | Dev solo, docker-compose   | Seeds                        |
| ci      | Tests automatisés          | Fixtures éphémères           |
| staging | Tests manuels, DAST, démos | Anonymisées                  |
| prod    | Production                 | Réelles + RGPD + chiffrement |

**Règle stricte** : aucune donnée de prod vers les autres environnements.

---

## 10. Déploiement & CI/CD

### 10.1 Infrastructure as Code

- **Terraform** : infra cloud (VPC, K8s, DB managées, S3, DNS)
- **Helm charts** : services dans K8s
- **Kustomize** : variations par env
- **ArgoCD** : GitOps, le cluster reflète toujours Git

### 10.2 Pipeline GitLab CI/CD

1. Lint & format
2. Build Docker images
3. Tests (unit + integration + contract)
4. Security scans (Semgrep, Trivy, gitleaks, npm audit)
5. Deploy staging (auto via ArgoCD)
6. Tests staging (smoke, DAST)
7. Manual approval
8. Deploy prod (rolling cellule par cellule)
9. Smoke tests prod + monitoring SLO 15 min
10. Rollback automatique si SLO dégrade

### 10.3 Stratégies de déploiement

- Rolling update par défaut
- Blue-Green pour schémas DB irréversibles
- Canary pour releases majeures (5% → 25% → 100%)
- Feature flags (Unleash) pour découpler deploy et release

### 10.4 Versioning

- SemVer sur les APIs (`v1`, `v2` dans l'URL)
- Backward compat obligatoire (deprecate avant remove, 6 mois)
- Events versionnés via champ `version`

### 10.5 Migrations DB

- Forward-only
- Règle de Braintree : jamais une migration qui casse l'ancien code
  1. Déployer code compatible ancien+nouveau schéma
  2. Appliquer la migration
  3. Déployer code qui n'utilise que le nouveau schéma

### 10.6 Observabilité prod

- Prometheus (metrics) + Tempo (traces) + Loki (logs) via OTEL
- Dashboards Grafana par service + transverses par tenant
- Alertmanager → PagerDuty/OpsGenie
- Runbooks liés à chaque alerte

---

## 11. Stack technique finale V1

| Couche            | Technologie                                | Port (interface)              |
| ----------------- | ------------------------------------------ | ----------------------------- |
| Frontend          | Next.js 14+ (App Router)                   | —                             |
| Backend services  | NestJS + TypeScript strict                 | —                             |
| Base de données   | PostgreSQL + RLS                           | `IRepository<T>`              |
| Messaging         | NATS JetStream                             | `IEventBus`                   |
| Cache             | Redis                                      | `ICacheStore`                 |
| Stockage fichiers | S3-compatible (MinIO dev, S3 prod)         | `IFileStorage`                |
| Auth              | Keycloak                                   | `IIdentityProvider`           |
| Secrets           | SOPS + K8s Secrets                         | `ISecretsProvider`            |
| Authorization     | Guards NestJS custom                       | `IPolicyEngine`               |
| Observabilité     | OpenTelemetry + Grafana stack              | `IMetricsRecorder`, `ITracer` |
| Conteneurisation  | Docker + K8s                               | —                             |
| IaC               | Terraform + Helm + Kustomize               | —                             |
| CI/CD             | GitLab CI/CD + ArgoCD                      | —                             |
| Code source       | GitHub (miroir GitLab)                     | —                             |
| Tests             | Jest, Testcontainers, Pact, Playwright, k6 | —                             |

**Principe clé** : chaque technologie est derrière un port (interface). Migration d'une techno = changer l'adaptateur, pas la logique.

---

## 12. Équipe & organisation

- **V1** : développement solo (Jean Arole) + Claude comme co-développeur
- **Trajectoire** : croissance à 50+ développeurs
- **Contraintes de l'architecture** :
  - Monorepo Turborepo (un seul clone, builds indépendants)
  - Templates de service (scaffolding nouveau service en < 1 min)
  - Documentation obligatoire par service (README + ADR)
  - Conventions strictes (NestJS structure imposée, hexagonal architecture)

---

## 13. Roadmap haut niveau (non engageante)

### Phase 0 — Fondations

- Monorepo Turborepo + tooling (ESLint, Prettier, commitlint, dependency-cruiser)
- Templates de service
- CI/CD minimal (lint + test + build)
- Infrastructure locale docker-compose
- Documentation ADR (Architecture Decision Records)

### Phase 1 — MVP core

- Control Plane minimal (tenant onboarding)
- identity-svc + tenancy-svc + people-svc
- 1 cellule fonctionnelle
- Frontend Next.js avec flows de base (login, dashboard)

### Phase 2 — Modules métier

- grades-svc + attendance-svc + schedule-svc + coursework-svc
- messaging-svc + notifications-svc (providers email + push)
- files-svc + audit-svc + reporting-svc

### Phase 3 — Production-ready

- mTLS SPIFFE complet
- Observabilité OpenTelemetry déployée
- Tests complets (unit + integration + contract + E2E)
- Sécurité : pentest, DAST, bug bounty préparation
- Déploiement multi-cellules

### Phase 4 — GA & scaling

- Documentation utilisateur
- Onboarding commercial
- SLA formel
- Premiers établissements pilotes

---

## 14. Risques identifiés

| Risque                                 | Impact                     | Mitigation                                   |
| -------------------------------------- | -------------------------- | -------------------------------------------- |
| Complexité microservices pour solo dev | Retard V1                  | Templates, monorepo, tooling fort            |
| Dette technique cellule isolée         | Migration future difficile | Automatisation outillage migration dès V2    |
| Adoption faible sans marketing         | Projet sans utilisateurs   | Phase pilote avec établissements partenaires |
| Conformité RGPD incomplète             | Blocage légal              | DPO consulté, audit conformité avant GA      |
| Coût infrastructure multi-cellules     | Marge négative             | Seuil minimum tenants/cell, pricing adapté   |

---

## 15. Ce qui N'EST PAS dans le scope V1

Documenté explicitement pour éviter la dérive :

- Migration de tenant entre cellules (V2)
- Self-hosted pour clients (V2)
- LMS / cours en ligne / vidéos (V2)
- Paiements (V2)
- Intégration ENT (V2)
- Vault (remplacé par SOPS + K8s Secrets en V1)
- OPA/Cedar (remplacé par Guards NestJS en V1)
- Chaos Mesh automatisé (V2)
- Multi-établissements pour un même parent (V2 via identity federation)
- WebAuthn/Passkeys généralisé (V2, TOTP suffit en V1)
- Message signing HMAC NATS (V2)
- Watermark PDF dynamique (V2, statique suffit en V1)

---

## 16. Décisions architecturales (ADR à créer)

Chaque décision majeure devra faire l'objet d'un ADR dans `docs/architecture/decisions/` :

- ADR-001 : Choix TypeScript full-stack
- ADR-002 : Architecture cellulaire multi-tenant
- ADR-003 : PostgreSQL RLS pour isolation tenant
- ADR-004 : NATS JetStream comme event bus
- ADR-005 : Hexagonal architecture + ports/adapters
- ADR-006 : Monorepo Turborepo
- ADR-007 : SOPS + K8s Secrets en V1 (Vault en V2)
- ADR-008 : Guards NestJS en V1 (OPA/Cedar en V2)
- ADR-009 : Saga orchestrée (vs chorégraphie) en V1
- ADR-010 : Outbox pattern avec worker polling en V1

---

## 17. Glossaire

- **Cellule** : instance complète et autonome de la plateforme (microservices + DB + NATS + Redis), hébergeant N tenants
- **Tenant** : établissement scolaire client
- **Control Plane** : composants transverses gérant les tenants, billing, routing — ne touche jamais aux données éducatives
- **RLS** : Row Level Security, policies PostgreSQL filtrant les données par `tenant_id`
- **SPIFFE** : standard d'identité cryptographique pour les workloads
- **Outbox pattern** : écriture d'événements dans une table DB, puis relayage vers le message bus
- **Saga** : transaction distribuée avec compensation en cas d'échec
- **Hexagonal architecture** : séparation logique métier / adaptateurs techniques (aka Ports & Adapters)
- **NEXUS** : cloud privé indépendant développé par Jean Arole, sur lequel la plateforme sera déployée

---

## 18. Questions ouvertes à trancher avant implémentation

1. **Système éducatif de référence V1** — à confirmer (français par défaut)
2. **Fournisseurs email/SMS** — choix providers (Sendgrid vs Mailgun, Twilio vs autres) à trancher en phase d'implémentation
3. **Région(s) cloud cible** — impact sur latence et conformité (RGPD = data residency UE obligatoire)
4. **Langue(s) officielle(s) de la documentation technique** — français ou anglais

## 19. Prochaines étapes

Après validation de ce design :

1. Self-review de la spec (placeholders, ambiguïtés, scope) ✓
2. Validation utilisateur de la spec écrite
3. Transition vers la rédaction du plan d'implémentation détaillé (décomposition en sous-projets)
4. Premier commit du dépôt avec : CLAUDE.md, .gitignore, docs/, README
5. Setup du monorepo Turborepo
6. Scaffolding du premier service (identity-svc) comme référence
