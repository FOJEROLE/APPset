# ADR-0010 : Audit log immuable avec hash chain (structure V1, vérification live V2)

- **Status** : accepted
- **Date** : 2026-04-17
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : Control Plane, PostgreSQL (couche audit)

## Contexte

Le **Control Plane** gère les opérations sensibles : création/suppression de tenants, assignation à une cell, modifications des rôles admin, potentiellement billing (V2+). C'est le **trésor de guerre** de la plateforme :

- Un attaquant ou un admin mal intentionné doit **laisser une trace qu'il ne peut pas effacer**
- Pour la conformité (RGPD, potentiellement SOC2 futur, règlementation secteur éducatif en fonction du pays), un audit trail immuable est souvent obligatoire
- Un incident de sécurité (compromis admin, attaque insider) doit être **forensiquement traçable**

**Challenge** : une "blockchain légère interne" avec hash chain vérifiée en live à chaque insert (lock de la dernière entrée, read previous, compute hash, atomic insert) introduit de la complexité (locks concurrents, coûts de verification, alerting) qui n'est **pas justifiée pour le volume V1** (~10-100 mutations admin par jour, 1 seul admin humain).

Mal implémenté, un hash chain non vérifié donne une **fausse assurance** : le dashboard affiche "intégrité OK" parce que personne n'a vérifié, alors que la chaîne est peut-être déjà cassée.

## Décision

**V1 : Structure immuable et tamper-evident complète. Vérification live de la chaîne décalée en V2.**

### V1 (Plan 3 Control Plane)

Schéma PostgreSQL (table `audit_log` dans le schéma Control Plane) :

```sql
CREATE TABLE audit_log (
  id            BIGSERIAL PRIMARY KEY,
  occurred_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id      UUID NOT NULL,           -- user ou service qui a agi
  actor_type    TEXT NOT NULL,           -- 'admin_user', 'service:control-plane', etc.
  action        TEXT NOT NULL,           -- 'tenant.created', 'tenant.cell_changed', etc.
  resource_type TEXT NOT NULL,           -- 'tenant', 'admin_role', etc.
  resource_id   TEXT NOT NULL,           -- l'id de la ressource cible
  payload       JSONB NOT NULL,          -- détails structurés
  prev_hash     BYTEA,                   -- sha256 de l'entrée précédente (NULL pour row 1)
  curr_hash     BYTEA NOT NULL           -- sha256(prev_hash || tous les champs ci-dessus)
);

-- Index pour query performante
CREATE INDEX idx_audit_log_resource ON audit_log (resource_type, resource_id);
CREATE INDEX idx_audit_log_occurred_at ON audit_log (occurred_at DESC);
```

Grants stricts :

```sql
-- Rôle applicatif : INSERT et SELECT seulement
GRANT INSERT, SELECT ON audit_log TO control_plane_app;
GRANT USAGE, SELECT ON SEQUENCE audit_log_id_seq TO control_plane_app;

-- UPDATE et DELETE explicitement RÉVOQUÉS (même pour le rôle admin applicatif)
REVOKE UPDATE, DELETE ON audit_log FROM PUBLIC;
REVOKE UPDATE, DELETE ON audit_log FROM control_plane_app;

-- Seul un rôle DBA d'urgence (non utilisé par les services) peut contourner
-- Ce rôle doit être auditioné lui-même à un niveau supérieur (logs PG séparés)
```

Service logique :

- `AuditService.record(event)` dans le Control Plane = **single writer** vers `audit_log`
- Hash computé au moment de l'INSERT : `curr_hash = sha256(prev_hash || occurred_at || actor_id || action || resource_type || resource_id || payload_canonical_json)`
- `prev_hash` lu via `SELECT curr_hash FROM audit_log ORDER BY id DESC LIMIT 1 FOR UPDATE` dans la même transaction (serializable isolation) — coût acceptable car volume faible

Toute mutation critique du Control Plane passe par `AuditService.record()` (interface injectée ; refus de silently bypass).

### V2 (Plan 11 observability)

- **Job async périodique** (toutes les 5min initialement) : scan chronologique de `audit_log`, recompute chaque hash, vérifie l'intégrité complète de la chaîne
- **Alerte sécurité immédiate** (via PagerDuty ou équivalent NEXUS) si mismatch détecté → bloque les actions admin jusqu'à investigation
- **Mirror externe append-only** (stream S3 Object Lock, ou service cloud d'audit dédié) pour le cas où un attaquant avec grant DBA d'urgence réécrirait cohéremment toute la chaîne

## Alternatives évaluées

- **Audit dans la même table que les données métier** — rejeté : le service qui mute les tenants peut aussi muter son audit (même rôle PG). Pas de separation of grants.
- **External append-only log en V1** (Kafka avec retention infinite, AWS CloudTrail, Loki dédié) — infra lourde, complique le dev local. Rejeté V1 ; ajouté en Plan 11 comme miroir, pas comme source.
- **Hash chain vérifié à chaque insert (full blockchain semantics)** — atomic read-previous-hash + compute + insert en mode serializable, avec re-check à la validation → coût CPU + lock contention important sur un volume de 10-100/jour. Rejeté V1 (over-engineering) ; acceptable plus tard si le volume explose avec le billing automatique V2+.
- **Pas de hash chain V1, ajout en V2** — rejeté : pas de couture pour V2 ; il faudrait backfill des hash a posteriori (risque de corruption si un attaquant a déjà inséré) ; plus simple de coder la structure dès V1.
- **Timestamping externe (RFC 3161 timestamp server)** — option forte pour audit réglementé, mais trop coûteux V1. Piste V3+.

## Conséquences

### Positives

- **Tamper-evidence structurelle dès V1** — même sans vérification live, l'attaquant qui écrit dans `audit_log` sans respecter la chaîne casse visuellement la structure
- **Grants PG stricts** : impossible à un bug applicatif ou un admin compromis d'effacer via le rôle standard
- **V2 additif** : la vérification live + alerting + mirror externe sont ajoutés **sans modifier le schéma**, juste en ajoutant des jobs et des consumers
- **Forensics immédiate V1** : un admin peut query manuellement `audit_log` pour voir l'historique complet de toute mutation

### Négatives / compromis

- **V1 ne détecte pas un attaquant avec grant DBA qui réécrit cohéremment toute la chaîne** — acceptable car : (1) grant DBA d'urgence est lui-même un événement à auditer à un niveau supérieur (logs PG ou NEXUS cloud logs), (2) Plan 11 apporte le mirror externe qui ferme ce trou.
- **Serialization isolation** sur `SELECT ... FOR UPDATE` lors de l'insert audit peut sérialiser les mutations Control Plane. Acceptable vu le volume (100/jour max V1). À re-profiler si le volume explose.
- **Payload canonique** : il faut un format JSON canonique stable pour le hash (keys triées, pas d'espaces variables). Mitigation : `sortKeys = true` dans la sérialisation, testée avec suite de tests.

### Neutres

- `AuditService` vit dans le package `service-kit` OU dans le Control Plane (à trancher brainstorming Plan 3 — probablement service-kit pour réutilisation).
- Migration initiale de la table `audit_log` = première task de Plan 3.

## Références

- Design spec Faro School — sections 7 (Sécurité) et 8 (Observabilité)
- [PostgreSQL documentation — GRANT / REVOKE](https://www.postgresql.org/docs/current/sql-grant.html)
- [PostgreSQL documentation — Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html) (SERIALIZABLE)
- [NIST SP 800-92 — Guide to Computer Security Log Management](https://csrc.nist.gov/publications/detail/sp/800-92/final)
- ADR-0006 (RLS PostgreSQL) — isolation tenant via RLS ; l'audit n'est PAS soumis à RLS (table cross-tenant admin)
- ADR-0007 (mTLS Plan 11) — l'identité de l'actor service est vérifiée cryptographiquement en V2+
