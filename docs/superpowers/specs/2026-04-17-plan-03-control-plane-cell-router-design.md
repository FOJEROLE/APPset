# Plan 3 — Design : Control Plane + Cell Router (FARO intra-cellule)

- **Date** : 2026-04-17
- **Auteurs** : Jean Arole Fotsing, Claude
- **Statut** : validé (brainstorming terminé, ready pour writing-plans)
- **Scope** : Plan 3 de la roadmap Faro School (V1 MVP)

---

## 0. Pré-requis de lecture

Ce document s'appuie sur :

- **Design spec global** : `docs/superpowers/specs/2026-04-14-plateforme-educative-design.md`
- **ADR 0004** : Hexagonal Architecture
- **ADR 0006** : PostgreSQL Row Level Security pour isolation tenant
- **ADR 0007** : mTLS + Service Identity (intent V1, implémentation Plan 11)
- **ADR 0008** : Runtime schema validation (Zod) aux frontières système
- **ADR 0009** : Cell Router strictement read-only + cache Redis + PG source de vérité
- **ADR 0010** : Audit log immuable avec hash chain (structure V1, vérification V2)
- **ADR 0011** : Audit hash chain via trigger PostgreSQL + SERIALIZABLE (enforcement DB-level)
- **ADR 0012** : Cache Redis intégrité via HMAC-SHA256 (defense in depth contre Redis compromis)
- **CONVENTIONS.md** (racine) : règle `timingSafeEqual` obligatoire pour toute comparaison de secret

---

## 1. Évolution du modèle "cellule" — FARO vs NEXUS

### 1.1 Clarification par rapport au design spec initial

Le design spec 2026-04-14 décrivait FARO comme une plateforme SaaS multi-cellules, avec un Control Plane qui provisionne des tenants **across** cellules et un Cell Router qui route `tenant_id → cell_endpoint` cross-cellule.

**Cette vision est révisée. FARO n'est PAS un SaaS multi-cellules. FARO est un produit applicatif robuste, déployable, que NEXUS Cloud déploie comme une ou plusieurs cellules indépendantes.**

Séparation des responsabilités :

| Composant       | Responsabilité                                                                                                                                                                                                                | Owner |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **NEXUS Cloud** | Orchestration des cellules : création/destruction, versions de FARO par cellule (possible drift entre cellules), DNS ingress routing par client, backup/DR, observabilité cross-cellules agrégée                              | NEXUS |
| **FARO**        | Microservices métier robustes, multi-tenant **intra-cellule** (N écoles dans un même déploiement), son propre Control Plane pour gérer ses tenants, son propre Cell Router pour router le trafic tenant-aware dans la cellule | FARO  |

### 1.2 Pourquoi cette révision

- **Isolation conceptuelle forte** : FARO ne porte pas de dette architecturale "multi-cell" qui ne sert qu'à NEXUS. Chaque projet évolue à son rythme.
- **Forkabilité** : un client peut forker sa cellule et développer une branche fermée sans impacter les autres cellules (cf. cas "fork custom gouvernement" dans la topologie cible).
- **Robustesse** : FARO se focalise sur la qualité du produit (stabilité, tests, observabilité intra-cellule), NEXUS se focalise sur l'infra (fiabilité du plan de déploiement).

### 1.3 Redéfinition des composants

| Terme                    | Ancien sens (design spec 2026-04-14)                                               | Nouveau sens (Plan 3)                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Cellule**              | Unité de déploiement FARO hébergeant N tenants, gérée par le Control Plane de FARO | Unité de déploiement FARO hébergeant N tenants, gérée par NEXUS. FARO ne gère pas ses propres cellules.                |
| **Control Plane (FARO)** | Provisionne tenants across cells                                                   | Provisionne tenants **intra-cellule**. Pas de multi-cell.                                                              |
| **Cell Router (FARO)**   | Route `tenant_id → cell_endpoint` cross-cellule                                    | **API Gateway interne tenant-aware** d'une cellule FARO. Route `tenant_id → internal_service_endpoint` selon le path.  |
| **Cell Scheduler**       | Placement tenants across cells                                                     | **Supprimé** de FARO. Placement = décision NEXUS (ou un humain).                                                       |
| **Provisioning Saga**    | Orchestration onboarding multi-étapes across cells                                 | Simplifié : une transaction Control Plane (INSERT tenant_registry + INSERT audit_log + publish NATS event via outbox). |

### 1.4 Identité de cellule dans FARO

Chaque déploiement FARO connaît **son propre `cellId`** via `process.env.CELL_ID` fourni au déploiement par NEXUS (ou `cell-local-dev` en dev local).

La table `cell_registry` contient **au minimum 1 row** : self-reference de la cellule elle-même. Structure prête pour accueillir plus d'entrées (v2+ scénarios internes) mais en V1 la cellule ne "connaît" qu'elle-même.

Le `cellId` est propagé dans :

- Logs (resource attribute OTel `service.cell_id`)
- Audit events (colonne `payload.cell_id`)
- Event envelope NATS (champ `cellId` à ajouter dans `@faro/shared-types/EventEnvelope`)

### 1.5 Ce qui est hors scope Plan 3 (et plus généralement hors scope FARO)

- Cross-cellule communication de tout type
- Cell Scheduler, placement inter-cellules
- Versioning multi-cellules
- DNS tenant ingress (c'est NEXUS : `client-a.faro.app` → cellule A)
- Backup/DR cellule (c'est NEXUS)

---

## 2. Scope Plan 3 (Option B + ADRs right-sized)

**Livrables :**

1. Service `services/control-plane/` — admin tenant intra-cellule
2. Service `services/cell-router/` — tenant-aware internal gateway
3. Package `packages/service-kit/` étendu avec `ZodValidationPipe` (ADR-0008)
4. Schéma PG `control_plane` (tables `tenant_registry`, `cell_registry`, `audit_log`, `outbox_events`)
5. Migration initiale + seed `cell_registry` (1 row self-reference)
6. Rôles PG `control_plane_app` + `cell_router_ro` avec grants stricts
7. `docker-compose.yml` mis à jour : 2 databases logiques dans l'instance PG (`faro_control_plane` et `faro_cell_1`)
8. Pattern `ServiceClient` dans service-kit (couture pour mTLS Plan 11, ADR-0007)
9. Outbox worker dans Control Plane (worker interne qui publie sur NATS)
10. Admin API V1 protégée par `AdminAuthGuard` (API key env var)
11. Endpoint `GET /nexus/cellule-info` sur Control Plane (contrat NEXUS)

**Non-livrables Plan 3 (déférés à plans ultérieurs) :**

- Identité / JWT réel → Plan 4 (identity-svc)
- mTLS SPIFFE → Plan 11
- Migrations schémas métier (identity, grades, ...) → Plans 4+
- UI Admin dashboard → Plan 10 (frontend)
- Vérification live du hash chain audit → Plan 11

---

## 3. Architecture composants

### 3.1 Vue d'ensemble

```
┌──────────────────────────────────────────────────────────────────────┐
│ Cellule FARO (une instance de déploiement, orchestré par NEXUS)      │
│                                                                      │
│     ┌──────────────────┐                                             │
│     │   Ingress NEXUS  │ (cert TLS, rate-limit global, DDoS)         │
│     └─────────┬────────┘                                             │
│               │                                                      │
│               ▼                                                      │
│     ┌──────────────────┐         ┌───────────────────────────────┐   │
│     │   Cell Router    │         │   Control Plane               │   │
│     │                  │◄────────│                               │   │
│     │  • Reverse proxy │ tenant  │  • Admin API (/admin/tenants) │   │
│     │    Fastify +     │ lookup  │  • NEXUS contract (/nexus/*)  │   │
│     │    @fastify/     │         │  • AuditService               │   │
│     │    http-proxy    │         │  • Outbox worker              │   │
│     │  • JWT guard     │         │                               │   │
│     │    (stub V1)     │         │                               │   │
│     │  • Tenant ctx    │         │                               │   │
│     │    injection     │         │                               │   │
│     └─┬────────────────┘         └──────────────┬────────────────┘   │
│       │                                         │                    │
│       │ lookup                                  │ writes             │
│       │ (read-only)                             │ (INSERT/UPDATE)    │
│       ▼                                         ▼                    │
│     ┌────────┐                         ┌────────────────────┐        │
│     │ Redis  │◄────── cache fill ──────│  PG control_plane  │        │
│     │ cache  │                         │  + RLS + grants    │        │
│     └────────┘                         │  strict par rôle   │        │
│                                        └─────────┬──────────┘        │
│                                                  │ outbox            │
│                                                  ▼                   │
│                                        ┌────────────────────┐        │
│                                        │      NATS          │        │
│                                        │  tenant.created    │        │
│                                        │  tenant.updated    │        │
│                                        │  tenant.archived   │        │
│                                        └────────────────────┘        │
│                                                                      │
│     ┌──────────────────────────────────────────────────────┐         │
│     │ Cell services (Plan 4+) : identity-svc, grades-svc,  │         │
│     │ people-svc, etc.                                     │         │
│     │ En V1 : _template (pour prouver le routing)          │         │
│     └──────────────────────────────────────────────────────┘         │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.2 Control Plane — composants internes

Structure hexagonale (pattern de `services/_template/`) :

```
services/control-plane/
├── src/
│   ├── main.ts                                   # Bootstrap (service-kit)
│   ├── otel.ts                                   # OTel init
│   ├── app.module.ts                             # Composition root
│   │
│   ├── domain/
│   │   ├── tenant.entity.ts                      # Invariants tenant (display_name length, locale allowed, etc.)
│   │   ├── cell.entity.ts                        # Représentation cell (1 row self-ref en V1)
│   │   ├── audit-event.entity.ts                 # Event d'audit avec hash chain
│   │   └── outbox-event.entity.ts                # Event à publier (pattern outbox)
│   │
│   ├── application/
│   │   ├── ports/
│   │   │   ├── tenant.repository.ts              # port
│   │   │   ├── cell.repository.ts                # port
│   │   │   ├── audit.repository.ts               # port (INSERT + SELECT seul)
│   │   │   └── outbox.repository.ts              # port
│   │   └── commands/
│   │       ├── create-tenant.command.ts          # use case
│   │       ├── update-tenant.command.ts
│   │       ├── archive-tenant.command.ts         # soft delete (status='archived')
│   │       └── queries/
│   │           ├── list-tenants.query.ts
│   │           └── get-tenant.query.ts
│   │
│   ├── infrastructure/
│   │   ├── persistence/
│   │   │   ├── postgres-tenant.repository.ts     # Kysely adapter
│   │   │   ├── postgres-cell.repository.ts
│   │   │   ├── postgres-audit.repository.ts      # Hash chain computation au SELECT FOR UPDATE
│   │   │   └── postgres-outbox.repository.ts
│   │   ├── http/
│   │   │   ├── admin-auth.guard.ts               # V1 = API key, injectable (seam admin-gateway V2)
│   │   │   ├── admin-tenants.controller.ts       # /admin/tenants CRUD
│   │   │   ├── admin-tenants.module.ts
│   │   │   └── nexus-info.controller.ts          # GET /nexus/cellule-info (public)
│   │   └── outbox/
│   │       ├── outbox-worker.ts                  # Poll outbox + publish NATS
│   │       └── outbox.module.ts
│   │
│   └── shared/
│       ├── audit.service.ts                      # Service central : toute mutation passe par record()
│       └── hash-chain.ts                         # Computation sha256 chain (pure function)
```

### 3.3 Cell Router — composants internes

Beaucoup plus simple (par design, ADR-0009) :

```
services/cell-router/
├── src/
│   ├── main.ts                                   # Bootstrap (service-kit, Fastify adapter)
│   ├── otel.ts
│   ├── app.module.ts
│   │
│   ├── application/
│   │   └── ports/
│   │       └── tenant-registry.reader.ts         # port READ-ONLY
│   │
│   ├── infrastructure/
│   │   ├── persistence/
│   │   │   └── postgres-tenant-registry.reader.ts   # SELECT seul via rôle cell_router_ro
│   │   ├── cache/
│   │   │   └── redis-tenant-cache.ts             # TTL 30s read-through
│   │   ├── http/
│   │   │   ├── proxy.middleware.ts               # Fastify + @fastify/http-proxy
│   │   │   ├── tenant-context.guard.ts           # Extract tenant_id + lookup
│   │   │   └── proxy.module.ts
│   │   └── routing/
│   │       └── service-router.ts                 # `/identity/*` → identity-svc, etc.
│   │
│   └── shared/
│       └── (vide en V1 — rien de business)
```

### 3.4 Dépendances partagées

Nouvelle capability dans `@faro/service-kit` (Plan 3) :

- `ZodValidationPipe` — global pipe pour HTTP (ADR-0008)
- `ServiceClient` interface — abstraction pour appels inter-service, impl V1 HTTP cleartext (ADR-0007)
- `AdminAuthGuard` — factory (la classe accept un token key en injection, check contre env var)
- `OutboxService` — helper pour enregistrer un event dans la table outbox atomic avec une mutation métier

Nouveau type dans `@faro/shared-types` (Plan 3) :

- Extend `EventEnvelope` avec un champ `cellId: string` (source attribution cellule)
- `TenantContext` déjà présent (Plan 2) — reste identique

---

## 4. Modèle de données (schéma `control_plane`)

### 4.1 Table `tenant_registry`

```sql
CREATE TABLE tenant_registry (
  tenant_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cell_id        TEXT NOT NULL REFERENCES cell_registry(cell_id),
  display_name   TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 200),
  status         TEXT NOT NULL CHECK (status IN ('provisioning', 'active', 'archived')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Attributs V2+ modélisés dès V1 (structure correcte, defaults applicatifs)
  plan           TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
  region         TEXT NOT NULL DEFAULT 'local-dev',
  locale         TEXT NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr', 'en')),
  max_users      INTEGER NOT NULL DEFAULT 10000 CHECK (max_users > 0)
);

CREATE INDEX idx_tenant_registry_status ON tenant_registry (status) WHERE status = 'active';
CREATE INDEX idx_tenant_registry_cell ON tenant_registry (cell_id, status);
```

### 4.2 Table `cell_registry`

```sql
CREATE TABLE cell_registry (
  cell_id        TEXT PRIMARY KEY,
  endpoint       TEXT NOT NULL,                     -- URL interne des services de cette cellule
  region         TEXT NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('active', 'draining', 'decommissioned')),
  faro_version   TEXT NOT NULL,                     -- Version FARO déployée (SemVer)
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed au boot : 1 row pour soi-même
-- INSERT ON CONFLICT DO NOTHING piloté par une migration d'init
-- qui lit `CELL_ID` de l'env.
```

### 4.3 Table `audit_log` (conforme ADR-0010 + ADR-0011)

Le hash chain est **calculé par un trigger PostgreSQL `BEFORE INSERT`**, pas par le code applicatif (ADR-0011). L'extension `pgcrypto` est requise. Toute tentative d'INSERT qui pré-renseigne `curr_hash` échoue avec une exception.

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE audit_log (
  id             BIGSERIAL PRIMARY KEY,
  occurred_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id       TEXT NOT NULL,                     -- user_id ou service_id
  actor_type     TEXT NOT NULL CHECK (actor_type IN ('admin_user', 'service', 'system')),
  action         TEXT NOT NULL,                     -- 'tenant.created', 'tenant.archived', etc.
  resource_type  TEXT NOT NULL,
  resource_id    TEXT NOT NULL,
  payload        JSONB NOT NULL,                    -- détails structurés (Zod validé au write)
  prev_hash      BYTEA,                             -- NULL pour row 1, rempli par trigger
  curr_hash      BYTEA NOT NULL,                    -- rempli par trigger, refuse si pre-set
  cell_id        TEXT NOT NULL                      -- attribution cellule source
);

-- Trigger function : ADR-0011
CREATE OR REPLACE FUNCTION compute_audit_hash()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  last_hash BYTEA;
  canonical TEXT;
BEGIN
  IF NEW.curr_hash IS NOT NULL THEN
    RAISE EXCEPTION 'curr_hash is computed by the DB trigger, do not provide it';
  END IF;

  SELECT curr_hash INTO last_hash
  FROM audit_log ORDER BY id DESC LIMIT 1
  FOR UPDATE;

  NEW.prev_hash := last_hash;

  canonical := concat_ws('|',
    coalesce(encode(last_hash, 'hex'), ''),
    NEW.occurred_at::text,
    NEW.actor_id,
    NEW.actor_type,
    NEW.action,
    NEW.resource_type,
    NEW.resource_id,
    NEW.payload::text,      -- JSONB::text ordre lexicographique stable depuis PG 12
    NEW.cell_id
  );

  NEW.curr_hash := digest(canonical, 'sha256');

  RETURN NEW;
END;
$$;

CREATE TRIGGER audit_log_hash_chain
BEFORE INSERT ON audit_log
FOR EACH ROW EXECUTE FUNCTION compute_audit_hash();

CREATE INDEX idx_audit_log_resource ON audit_log (resource_type, resource_id);
CREATE INDEX idx_audit_log_occurred_at ON audit_log (occurred_at DESC);
CREATE INDEX idx_audit_log_actor ON audit_log (actor_id, occurred_at DESC);

-- Fonction de vérification utilitaire (V1 manuel, V2 Plan 11 cron)
CREATE OR REPLACE FUNCTION verify_audit_chain()
RETURNS TABLE(id BIGINT, expected_hash BYTEA, actual_hash BYTEA, is_valid BOOLEAN)
LANGUAGE plpgsql STABLE AS $$
-- Implémentation : scan séquentiel par id, recompute each hash, compare.
-- Voir ADR-0011 pour détail.
$$;
```

**Transaction côté app** : `AuditService.record()` ouvre une transaction **SERIALIZABLE** + retry loop sur `serialization_failure` (SQLSTATE 40001, max 5 tentatives, backoff exponentiel). Voir ADR-0011.

### 4.4 Table `outbox_events`

```sql
CREATE TABLE outbox_events (
  id              BIGSERIAL PRIMARY KEY,
  event_id        UUID NOT NULL UNIQUE,              -- idempotency key, propagé dans NATS envelope
  event_type      TEXT NOT NULL,                     -- 'tenant.created', etc.
  payload         JSONB NOT NULL,                    -- Zod-validé selon event type
  aggregate_id    TEXT NOT NULL,
  cell_id         TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at    TIMESTAMPTZ,                       -- NULL = pas encore publié
  publish_attempts INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_outbox_events_pending ON outbox_events (created_at) WHERE published_at IS NULL;
```

### 4.5 Rôles PG et grants (conforme ADR-0009, ADR-0010)

```sql
-- Rôle applicatif Control Plane : écrit tenant_registry, lit outbox, écrit audit_log
CREATE ROLE control_plane_app LOGIN PASSWORD '<from-env>';
GRANT USAGE ON SCHEMA control_plane TO control_plane_app;
GRANT SELECT, INSERT, UPDATE ON tenant_registry TO control_plane_app;
GRANT SELECT, INSERT, UPDATE ON cell_registry TO control_plane_app;
GRANT SELECT, INSERT ON audit_log TO control_plane_app;            -- pas d'UPDATE, pas de DELETE
REVOKE UPDATE, DELETE ON audit_log FROM control_plane_app;
REVOKE UPDATE, DELETE ON audit_log FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON outbox_events TO control_plane_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA control_plane TO control_plane_app;

-- Rôle read-only Cell Router : SELECT seulement sur tenant_registry + cell_registry
CREATE ROLE cell_router_ro LOGIN PASSWORD '<from-env>';
GRANT USAGE ON SCHEMA control_plane TO cell_router_ro;
GRANT SELECT ON tenant_registry TO cell_router_ro;
GRANT SELECT ON cell_registry TO cell_router_ro;
-- Aucun autre grant. Enforced côté DB.
```

---

## 5. Flux de données clés

### 5.1 Création d'un tenant (admin POST /admin/tenants)

```
Admin (humain ou outil)
  │
  │ POST /admin/tenants + header x-admin-api-key
  │ body: { display_name, locale?, plan?, region?, max_users? }
  ▼
Control Plane
  │
  │ 1. AdminAuthGuard check :
  │    ├── Buffer comparison via timingSafeEqual (CONVENTIONS.md + ADR-0008)
  │    ├── Les two buffers doivent avoir la même length, sinon reject immédiat
  │    └── Aucun log de la clé (ni provided ni expected)
  │ 2. ZodValidationPipe → CreateTenantDto (ADR-0008)
  │ 3. CreateTenantCommand.execute(dto)
  │    ├── a. BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE (retry loop sur 40001)
  │    ├── b. INSERT tenant_registry (status='active', cell_id=process.env.CELL_ID)
  │    ├── c. INSERT audit_log (action='tenant.created', payload=tenantData)
  │    │      → trigger PG compute_audit_hash() remplit prev_hash + curr_hash (ADR-0011)
  │    │      → toute tentative de pré-renseigner curr_hash est refusée par le trigger
  │    ├── d. INSERT outbox_events (event_type='tenant.created', payload=tenantData)
  │    └── e. COMMIT (ou retry si serialization_failure)
  │ 4. Return 201 Created { tenant_id, ... }
  │
  ▼ (asynchrone)
Outbox worker (poll 1-2s)
  │
  │ SELECT pending events FROM outbox_events WHERE published_at IS NULL ORDER BY created_at LIMIT 100
  │ Pour chaque event :
  │   Publier sur NATS subject `tenant.created.<tenant_id>` avec EventEnvelope (incluant cellId)
  │   UPDATE outbox_events SET published_at = now()
```

**Invariants :**

- La transaction (b→e) est atomic. Si crash après INSERT audit_log mais avant commit, rien n'est persisté.
- Le hash chain audit est **impossible à corrompre au niveau applicatif** (ADR-0011) — même un bug qui renseignerait curr_hash directement échoue via RAISE EXCEPTION.
- Si le worker crash après publish NATS mais avant UPDATE published_at, le même event sera republié (at-least-once). Les consumers doivent être idempotents (via event_id).
- Retry loop SERIALIZABLE : max 5 tentatives, backoff exponentiel 10ms → 160ms. Si échec après 5, 500 renvoyé au client + log error.

### 5.2 Lookup tenant par Cell Router

```
Requête entrante (depuis ingress NEXUS)
  │ e.g., GET /identity/users/me + header authorization: Bearer <JWT>
  ▼
Cell Router
  │
  │ 1. TenantContextGuard (composition selon NODE_ENV) :
  │    ├── En NODE_ENV=production : ProductionTenantContextGuard
  │    │   └── Exige JWT valide (V1 stub trust-on-first-use, V4 JWKS verification)
  │    │       x-tenant-id-debug ou tout header similaire → rejet 401 immédiat
  │    └── En NODE_ENV=development/test : DevTenantContextGuard
  │        └── Accepte x-tenant-id-debug header (+ Zod UUID validation)
  │        (Ce guard n'est PAS composé dans le bundle prod)
  │    → Extract tenant_id
  │    → TenantRegistryReader.lookup(tenant_id)
  │         ├── Redis GET `tenant:{id}:registry` → SignedCacheEntry (ADR-0012)
  │         │   ├── verifyHmac(entry.sig, entry.data, CELL_ROUTER_CACHE_HMAC_KEY)
  │         │   │   via timingSafeEqual (CONVENTIONS.md)
  │         │   │   ├── INVALID → log warn + metric increment + treat as MISS
  │         │   │   └── VALID → return entry.data
  │         │   └── MISS (absent or invalid sig) → continue
  │         ├── PG SELECT tenant_registry + cell_registry (join)
  │         │   WHERE tenant_id = $1 AND status = 'active'
  │         │   ├── not found → throw NotFoundException → 404
  │         │   └── found → construct tenant context
  │         └── Sign payload (HMAC-SHA256) + Redis SETEX tenant:{id}:registry 30 <signed>
  │ 2. Inject x-tenant-id + x-tenant-context headers dans la requête
  │ 3. ServiceRouter.resolve(request.url) → `identity` → identity-svc endpoint
  │ 4. Fastify @fastify/http-proxy forwarde (stream bytes)
  │
  ▼
Internal service (identity, grades, ...)
  │
  │ Reçoit requête avec x-tenant-id trusted (car Router = trust boundary interne cellule)
  │ Set app.tenant_id session setting (RLS, ADR-0006)
  │ Exécute logique métier
  │ Return response (forwardée par Router au client)
```

**Sécurité supplémentaire** :

- **Debug header strict** : `DevTenantContextGuard` est **uniquement** composé dans `AppModule` si `process.env.NODE_ENV !== 'production'`. En production, le Guard n'existe pas dans le runtime — impossible d'accepter `x-tenant-id-debug` même si quelqu'un le force. Le Guard production **rejette activement** ce header (et tout autre header de debug) avec 401 Unauthorized si présent, plutôt que de l'ignorer silencieusement.
- **Cache HMAC** : toute entrée Redis est `{ data, sig }` signée avec `CELL_ROUTER_CACHE_HMAC_KEY`. Un attaquant qui a compromis Redis ne peut pas forger un payload valide sans la clé. Miss + warn/metric sur sig invalide (ADR-0012).

### 5.3 Invalidation du cache Redis Router

```
Control Plane mute tenant (create/update/archive)
  │
  │ INSERT outbox_events (tenant.updated, ...)
  ▼
Outbox worker publie NATS event tenant.updated
  │
  ▼
Cell Router subscribe `tenant.*` (subscriber léger intra-service)
  │
  │ À chaque event : DEL tenant:{id}:registry (Redis)
  │ (Fallback : TTL 30s expire naturellement)
```

### 5.4 NEXUS cellule-info (monitoring NEXUS)

```
NEXUS probe
  │
  │ GET /nexus/cellule-info (public, aucun auth V1 — c'est endpoint d'identification cellule)
  ▼
Control Plane
  │
  │ Return { cellId, faroVersion, startedAt, status: 'ready' | 'degraded' }
  │ (status dérivé : 'ready' si PG + NATS + Redis reachable, 'degraded' sinon)
```

---

## 6. Gestion d'erreurs et réponses

Toutes les erreurs passent par `GlobalExceptionFilter` (Plan 2, `@faro/service-kit`) → RFC 7807 Problem Details.

### 6.1 Erreurs Control Plane

| Code HTTP | Cas                                                                                   | Problem type                 |
| --------- | ------------------------------------------------------------------------------------- | ---------------------------- |
| 400       | Body Zod invalide                                                                     | `/errors/validation-failed`  |
| 401       | Header x-admin-api-key absent ou invalide                                             | `/errors/missing-admin-auth` |
| 403       | (future) non-admin tente /admin/\*                                                    | `/errors/admin-required`     |
| 404       | GET /admin/tenants/:id — tenant inexistant                                            | `/errors/tenant-not-found`   |
| 409       | POST /admin/tenants avec display_name déjà existant (cas improbable V1 mais modélisé) | `/errors/tenant-conflict`    |
| 500       | Erreur interne (PG down, etc.)                                                        | `/errors/internal`           |

### 6.2 Erreurs Cell Router

| Code HTTP | Cas                                                           | Problem type                           |
| --------- | ------------------------------------------------------------- | -------------------------------------- |
| 400       | Request sans header d'auth (V1 stub) ou tenant_id extractable | `/errors/missing-tenant-context`       |
| 404       | tenant_id résolu mais `status != 'active'` OR inexistant      | `/errors/tenant-not-found-or-archived` |
| 502       | Internal service unreachable                                  | `/errors/upstream-unavailable`         |
| 503       | PG ou Redis indisponibles (lookup impossible)                 | `/errors/registry-unavailable`         |

### 6.3 Audit de sécurité

Tous les événements auth 401/403 sur `/admin/*` sont loggés au niveau `warn` avec `{ actorIp, pathAttempted, timestamp }`. Préparation pour rate limiter (Plan 10/11) : détection brute force.

---

## 7. Tests

### 7.1 Control Plane

**Unit (domain + application, pas de PG réel)** :

- `tenant.entity.spec.ts` — invariants (display_name length, locale valide, max_users > 0, status transitions)
- `cell.entity.spec.ts`
- `audit-event.entity.spec.ts`
- `create-tenant.command.spec.ts` — use case avec repositories mockés
- `admin-auth.guard.spec.ts` — timingSafeEqual comportement, buffer length mismatch, header absent, clé incorrecte (CONVENTIONS.md)

**Integration (Testcontainers PG 16.4-alpine + pgcrypto)** :

- `postgres-tenant.repository.integration.spec.ts` — CRUD + constraints DB
- `audit-trigger.integration.spec.ts` — **ADR-0011** :
  - Trigger calcule `curr_hash` et `prev_hash` correctement sur 100 inserts séquentiels
  - Tentative d'INSERT avec `curr_hash` pré-renseigné → `RAISE EXCEPTION`
  - Transactions concurrentes (10 parallèles) en SERIALIZABLE → soit COMMIT succès, soit `serialization_failure` + retry OK ; aucun fork de chaîne
  - `verify_audit_chain()` retourne `is_valid=true` sur toute la séquence
  - Insertion malicieuse via SQL direct qui fait `UPDATE audit_log SET payload = ...` → `permission denied` (grant strict)
- `postgres-outbox.repository.integration.spec.ts` — publish pending, retry on failure
- `admin-tenants.e2e.spec.ts` — Fastify + NestJS testing module + Testcontainers PG — HTTP complet (auth timingSafeEqual, validation, CRUD, audit side-effect)
- `nexus-info.e2e.spec.ts` — GET /nexus/cellule-info + readiness checks (Redis/NATS down → degraded)

**Grants PG test** :

- Test qui démarre PG Testcontainer + apply migrations + tente `DELETE FROM audit_log` via rôle `control_plane_app` → doit échouer (permission denied). Test équivalent pour `UPDATE audit_log`.

### 7.2 Cell Router

**Unit** :

- `service-router.spec.ts` — path → service resolution, edge cases (path vide, path trop long)
- `tenant-context.guard.spec.ts` — avec `TenantRegistryReader` mocké

**Integration (Testcontainers PG + Redis 7.4.1-alpine)** :

- `redis-tenant-cache.integration.spec.ts` — cache hit/miss/TTL expiry + **ADR-0012 HMAC** :
  - Write entry → sig correct, read retourne data
  - Manuel tamper Redis (corrompre payload via `redis-cli SET`) → read détecte sig mismatch, traite comme MISS, log warn, métrique incrémentée
  - Clé HMAC différente entre write et read → MISS attendu
- `postgres-tenant-registry.reader.integration.spec.ts` — grant `cell_router_ro` SELECT only, tentative INSERT → permission denied
- `proxy.e2e.spec.ts` — lancer un mock service aval (supertest ou fastify mock) + Cell Router + Testcontainers PG + Redis, prouver forward + header injection
- `tenant-context.guard.prod-mode.integration.spec.ts` — avec `NODE_ENV=production` :
  - `x-tenant-id-debug` présent → 401 rejeté
  - Pas de JWT, pas de header → 401 rejeté
  - Aucun chemin d'acceptation du header debug ne doit exister

**Load smoke (facultatif V1)** :

- `autocannon` 100 req/s pendant 10s pour vérifier que le cache Redis absorbe bien.

### 7.3 Règles CI ajoutées

- `pnpm deps:check` inchangé (hexagonal rules de Plan 1)
- Ajout d'un test spécial qui assure que `audit_log` est toujours `INSERT + SELECT` only pour `control_plane_app` : script en CI qui boot un PG Testcontainer + apply migrations + query `pg_catalog` pour enumerate grants.

---

## 8. Environment et configuration

### 8.1 Variables d'environnement

| Variable                      | Service       | Required | Description                                                                                           |
| ----------------------------- | ------------- | -------- | ----------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                    | both          | yes      | development / test / production                                                                       |
| `SERVICE_NAME`                | both          | yes      | `control-plane` ou `cell-router`                                                                      |
| `SERVICE_PORT`                | both          | yes      | Port HTTP (3001 control-plane, 3000 cell-router)                                                      |
| `SERVICE_VERSION`             | both          | yes      | SemVer FARO de ce binaire                                                                             |
| `CELL_ID`                     | both          | yes      | Identifiant de la cellule (`cell-local-dev` en dev)                                                   |
| `LOG_LEVEL`                   | both          | no       | Défaut `info`                                                                                         |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | both          | no       | Collector OTel                                                                                        |
| `ADMIN_API_KEY`               | control-plane | yes      | 32+ bytes random hex (`openssl rand -hex 32`). En prod via K8s Secret. Comparé via `timingSafeEqual`. |
| `CONTROL_PLANE_DATABASE_URL`  | control-plane | yes      | postgres://control_plane_app:\*\*\*@host/faro_control_plane                                           |
| `CELL_ROUTER_DATABASE_URL`    | cell-router   | yes      | postgres://cell_router_ro:\*\*\*@host/faro_control_plane (même DB, rôle différent)                    |
| `REDIS_URL`                   | cell-router   | yes      | redis://host:port/db                                                                                  |
| `CELL_ROUTER_CACHE_HMAC_KEY`  | cell-router   | yes      | 32+ bytes random hex (`openssl rand -hex 32`). Signe/vérifie les payloads cache (ADR-0012).           |
| `NATS_URL`                    | control-plane | yes      | nats://host:4222                                                                                      |
| `INTERNAL_SERVICES_*`         | cell-router   | yes      | Map service name → URL. V1: `INTERNAL_SERVICES_TEMPLATE=http://_template:3099`                        |

### 8.2 Docker Compose dev local

Modifications `docker-compose.yml` :

- `init.sql` étendu : `CREATE DATABASE faro_control_plane; CREATE DATABASE faro_cell_1;` (remplace l'unique `faro_dev`)
- Migrations initiales du Control Plane exécutées au premier start (via `docker-compose up` dans un init container ou script `make db-migrate`)

### 8.3 Seed cell_registry

Au premier boot du Control Plane, une migration idempotente fait :

```sql
INSERT INTO cell_registry (cell_id, endpoint, region, status, faro_version)
VALUES (
  current_setting('app.cell_id'),
  'http://cell-router:3000',         -- endpoint interne pour introspection
  'local-dev',
  'active',
  current_setting('app.faro_version')
)
ON CONFLICT (cell_id) DO UPDATE
  SET faro_version = EXCLUDED.faro_version,
      updated_at = now();
```

`current_setting('app.cell_id')` est initialisé par la migration à partir de `CELL_ID` env var.

---

## 9. Pattern outbox (détail d'implémentation)

Ce pattern garantit que les mutations DB + publication NATS sont **cohérentes à la fenêtre près** (at-least-once). Essentiel car si NATS publish échoue AVANT le COMMIT DB, on a un tenant mais pas d'event — un consumer audit-svc (futur) ne serait pas alerté.

**Étape 1 : enregistrement atomic**

```typescript
// dans CreateTenantCommand.execute
// Avec retry loop sur serialization_failure (40001) — max 5, backoff 10→160ms
await runInSerializableTxn(db, async (trx) => {
  const tenant = await tenantRepo.create(trx, dto);
  // auditService.record NE calcule PAS le hash — le trigger PG s'en occupe (ADR-0011)
  await auditService.record(trx, {
    action: 'tenant.created',
    actor_id: actor.id,
    actor_type: actor.type,
    resource_type: 'tenant',
    resource_id: tenant.id,
    payload: tenant,
    cell_id: CELL_ID,
    // curr_hash et prev_hash omis volontairement — trigger les remplit
  });
  await outboxRepo.enqueue(trx, {
    event_id: randomUUID(),
    event_type: 'tenant.created',
    aggregate_id: tenant.id,
    payload: tenant,
    cell_id: CELL_ID,
  });
});
```

**Étape 2 : worker périodique**

```typescript
// OutboxWorker.run (setInterval 1s)
const pending = await outboxRepo.findPending((batchSize = 100));
for (const event of pending) {
  try {
    await natsClient.publish(
      `tenant.${event.event_type.split('.')[1]}.${event.aggregate_id}`,
      envelope(event),
    );
    await outboxRepo.markPublished(event.id);
  } catch (err) {
    await outboxRepo.incrementAttempts(event.id);
    logger.warn({ err, eventId: event.event_id }, 'Outbox publish failed, will retry');
  }
}
```

**Propriétés garanties :**

- At-least-once delivery
- Events ordonnés par `created_at` dans le worker (best-effort ; true ordering = topic compacted NATS)
- Consumers idempotents (via `event_id`) — convention documentée dans `CONVENTIONS.md`

---

## 10. Décisions volontairement simples (différées à plans ultérieurs)

| Décision                | Simplification V1                                                                                                                                     | Amélioration prévue                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| JWT auth                | Stub : `DevTenantContextGuard` accepte `x-tenant-id-debug` en `NODE_ENV=development`. En prod le Guard rejète activement tout header debug (ADR-0008) | Plan 4 : identity-svc vérifie JWT via JWKS         |
| mTLS inter-service      | HTTP cleartext                                                                                                                                        | Plan 11 : SPIFFE/SPIRE (ADR-0007)                  |
| Admin auth              | Static API key env + `timingSafeEqual` (CONVENTIONS.md)                                                                                               | Plan 4+ : admin-gateway avec user DB + JWT admin   |
| Audit hash chain        | Computation via trigger PG + SERIALIZABLE (ADR-0011), vérification `verify_audit_chain()` manuelle                                                    | Plan 11 : job cron + alerting automatique          |
| Cache Redis intégrité   | HMAC-SHA256 sign/verify (ADR-0012)                                                                                                                    | Plan 11+ : rotation clé programmée / grace period  |
| Outbox dedup            | Côté consumer (idempotence via event_id)                                                                                                              | Plan 11 : exactly-once via JetStream deduplication |
| Rate limiting           | Aucun V1                                                                                                                                              | Plan 11 : par tenant, per-endpoint                 |
| cell_registry multi-row | 1 row self-ref                                                                                                                                        | Non-applicable (multi-cellules = NEXUS, pas FARO)  |

---

## 11. Estimation Plan 3

**Tasks attendues : ~28**

- Task 1-2 : service-kit ZodValidationPipe + ServiceClient + OutboxService helpers + `SignedCache` (HMAC helper ADR-0012) + tests
- Task 3 : Extension EventEnvelope avec cellId
- Task 4 : Docker compose + init.sql 2 databases logiques + script make db-migrate
- Task 5 : migrations control_plane schema (tenant_registry, cell_registry, **audit_log + trigger compute_audit_hash + verify_audit_chain ADR-0011**, outbox_events, roles, grants, pgcrypto extension)
- Task 6-7 : Control Plane scaffold (package.json, tsconfigs, module hexagonal skeleton)
- Task 8 : Control Plane domain entities + unit tests
- Task 9 : Control Plane ports + use cases (CreateTenant, UpdateTenant, ArchiveTenant, list, get) + unit tests
- Task 10 : Control Plane infra persistence (Kysely adapters) + integration tests Testcontainers
- Task 11 : Control Plane audit service (wrapper trigger PG, retry SERIALIZABLE, pas de calcul hash app-side) + audit-trigger.integration.spec.ts (ADR-0011)
- Task 12 : Control Plane outbox repo + worker + integration test
- Task 13 : Control Plane admin API HTTP (controller + DTO Zod + **AdminAuthGuard avec timingSafeEqual**) + e2e tests (dont test timing attack resistance)
- Task 14 : Control Plane NEXUS contract endpoint + readiness checks
- Task 15 : Cell Router scaffold + app.module
- Task 16 : Cell Router TenantRegistryReader (port + postgres adapter read-only + Redis cache **HMAC signé ADR-0012**)
- Task 17 : Cell Router proxy middleware + ServiceRouter + **Guards composés selon NODE_ENV** (ProductionTenantContextGuard vs DevTenantContextGuard) + e2e tests forward vers mock service
- Task 18 : Cell Router subscribe NATS tenant.\* → cache invalidation (avec HMAC re-sign au re-populate)
- Task 19 : CI grants test (Testcontainer verification permissions)
- Task 20 : **Test sécurité strict prod mode** : CI runs e2e avec `NODE_ENV=production` et vérifie que tous les headers debug sont rejetés 401
- Task 21 : Dockerfiles multi-stage pour les 2 services + CI build
- Task 22 : README Control Plane
- Task 23 : README Cell Router
- Task 24 : Wire \_template à Cell Router via INTERNAL_SERVICES_TEMPLATE + smoke e2e
- Task 25 : Update docs (architecture README, runbooks preliminary)
- Task 26-28 : Validation + self-review spec vs implémentation + push

---

## 12. Risques et mitigations

| Risque                                                                     | Probabilité                         | Impact                                          | Mitigation                                                                                                          |
| -------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Hash chain incohérent sous charge concurrente                              | **Faible** (enforcement DB trigger) | Catastrophique (perte de l'audit trail)         | ADR-0011 : trigger PG + SERIALIZABLE + retry loop. Impossible de forger côté app. Test concurrence 10 parallèles.   |
| Admin API key timing attack                                                | **Faible** (mitigé)                 | Élevé                                           | `timingSafeEqual` (CONVENTIONS.md) + jamais de log de la clé + audit 401/403 ; rate limit Plan 11                   |
| Redis compromis → cache poisoning                                          | **Faible** (mitigé)                 | Élevé (router pourrait forward vers attaquant)  | ADR-0012 : HMAC-SHA256 sur entries cache. Sig invalide = MISS + alerte métrique.                                    |
| Debug header spoofé en production                                          | **Faible** (mitigé)                 | Catastrophique (impersonation tenant)           | `ProductionTenantContextGuard` rejette activement 401 ; DevGuard non-composé en prod ; test CI dédié Plan 3 Task 20 |
| Cache Redis désync après un tenant mutation                                | Moyen                               | Latence 30s avant visibilité                    | TTL + NATS invalidation ; si NATS down, TTL garantit cohérence eventual                                             |
| `cell_router_ro` peut être utilisé par d'autres services si env var leakée | Faible                              | Moyen (lecture seule, pas de mutation possible) | Secret management K8s en prod ; rotation mot de passe au redéploiement Plan 11                                      |
| Admin API key brute-force                                                  | Faible V1 (peu exposée)             | Élevé                                           | 32 bytes random + rate limit à Plan 11 + audit 401/403 dans les logs dès V1                                         |
| Outbox worker en double (ex: crash + relance)                              | Faible                              | Moyen (events publiés 2x)                       | event_id unique + consumers idempotents ; au pire cas at-least-once mais jamais perte                               |
| cellId mal configuré au déploiement                                        | Faible                              | Moyen (events attribués à mauvaise cellule)     | Validation Zod boot : CELL_ID non vide, format slug ; migration idempotente ; test e2e vérifie correspondance       |
| Clé HMAC cache leakée                                                      | Faible                              | Moyen (attacker peut forger cache entries)      | Secret K8s ; rotation prévue (Plan 11 grace period) ; compromis Redis seul ne suffit plus                           |

---

## 13. Définition de "fait" (Plan 3)

Plan 3 est considéré fait quand :

- [ ] Les 2 services (control-plane + cell-router) compilent, démarrent, passent leurs tests unitaires + intégration
- [ ] `make check` passe (lint, typecheck, deps:check, tests, intégration avec Docker)
- [ ] Un POST /admin/tenants réussi crée un tenant + row audit_log + row outbox_events ; le worker publie sur NATS dans les 2s
- [ ] Un GET à travers le Cell Router (tenant valide) est forwardé vers `_template` et retourne son payload ; un tenant invalide renvoie 404 RFC 7807
- [ ] Les grants PG sont enforced : `control_plane_app` ne peut pas DELETE un audit_log, `cell_router_ro` ne peut pas INSERT tenant_registry. Testé en CI.
- [ ] Le Dockerfile de chaque service build et run avec un `docker compose up` propre
- [ ] Tous les events NATS incluent `cellId`
- [ ] Le hash chain audit est cohérent sur une séquence de 100 inserts en test
- [ ] README pour chacun des 2 services documente env vars, endpoints, run local
- [ ] Les 6 ADRs applicables (0006, 0007, 0008, 0009, 0010, 0011, 0012) sont respectés dans le code et testés où pertinent
- [ ] `verify_audit_chain()` retourne toutes rows valides après 100 inserts séquentiels + 10 concurrents (ADR-0011)
- [ ] Test CI `NODE_ENV=production` : header `x-tenant-id-debug` refusé avec 401 (jamais ignoré silencieusement)
- [ ] Cache HMAC : tamper simulé dans Redis → MISS + log warn + metric incrementé (ADR-0012)
- [ ] `AdminAuthGuard` utilise `timingSafeEqual` ; test `mismatch-byte-0` vs `mismatch-byte-last` ne diffère pas en timing observable (propriété en test, pas métrique)

---

## 14. Notes d'évolution FARO/NEXUS (pour ce plan uniquement)

Ce plan acte la clarification conceptuelle suivante, qui sera propagée dans les plans suivants :

- **FARO n'est pas un SaaS multi-cellules**. C'est un produit microservices robuste qu'on déploie.
- **NEXUS** est le cloud privé qui orchestre les cellules (création, version par cellule, DNS ingress).
- **Une cellule** = un déploiement FARO complet et autonome. FARO ne connaît qu'une cellule : la sienne.
- Les concepts "Cell Scheduler" et "Provisioning Saga multi-cellules" du design spec 2026-04-14 **ne font plus partie de FARO** — ils sont des concerns NEXUS.
- Le design spec 2026-04-14 n'est pas révisé maintenant (session dédiée à prévoir si nécessaire) ; Plan 3 implémente selon la vision clarifiée ici.
