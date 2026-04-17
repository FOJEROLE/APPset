# ADR-0011 : Hash chain de l'audit log enforced par trigger PostgreSQL

- **Status** : accepted
- **Date** : 2026-04-17
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : Control Plane, PostgreSQL, audit_log
- **Remplace** : précise et renforce la décision ADR-0010 sans la remplacer

## Contexte

ADR-0010 acte l'existence d'une table `audit_log` immutable avec hash chain. Le design initial de Plan 3 proposait de **calculer `curr_hash` au niveau applicatif** au moment de l'INSERT, via un `SELECT curr_hash FROM audit_log ORDER BY id DESC LIMIT 1 FOR UPDATE` puis un `INSERT ... curr_hash = sha256(prev_hash || …)`.

Ce pattern est **insuffisant** pour les raisons suivantes :

1. **Concurrence** — `FOR UPDATE` pose un lock sur la row lue. Mais `ORDER BY id DESC LIMIT 1` renvoie une row différente selon l'instant de la query. En mode `READ COMMITTED` ou `REPEATABLE READ`, deux transactions concurrentes peuvent lire la même "dernière row" et insérer deux rows successives avec le **même `prev_hash`** — créant une fourche silencieuse dans la chaîne.
2. **SERIALIZABLE ne suffit pas à l'app-level** — même avec `SERIALIZABLE`, la garantie dépend de la correction du code applicatif. Un bug qui contourne le SELECT ou utilise une autre connexion DB (jamais vu, mais possible via un outil admin) peut casser la chaîne sans que personne ne s'en aperçoive.
3. **Defense in depth** — la robustesse de l'audit doit vivre **au niveau DB**, pas au niveau app. ADR-0006 (RLS PostgreSQL) pose ce principe : les garanties critiques sont enforced à la couche la plus basse possible. Le hash chain doit suivre cette règle.

## Décision

**Le `curr_hash` est calculé par un trigger PL/pgSQL `BEFORE INSERT` sur `audit_log`. Aucun code applicatif ne renseigne `curr_hash` — il est refusé s'il est fourni en INSERT.**

### Structure

L'extension `pgcrypto` est activée dans la DB Control Plane (pour `digest(…, 'sha256')`).

Le trigger fonctionne ainsi :

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION compute_audit_hash()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  last_hash BYTEA;
  canonical TEXT;
BEGIN
  -- Le client ne peut PAS pré-renseigner curr_hash
  IF NEW.curr_hash IS NOT NULL THEN
    RAISE EXCEPTION 'curr_hash is computed by the DB, do not provide it';
  END IF;

  -- Lock serializé sur la dernière row (ou aucune si première insertion)
  SELECT curr_hash INTO last_hash
  FROM audit_log
  ORDER BY id DESC
  LIMIT 1
  FOR UPDATE;

  NEW.prev_hash := last_hash;

  -- Canonical serialization : ordre fixe des champs, JSON canonicalisé
  canonical := concat_ws(
    '|',
    coalesce(encode(last_hash, 'hex'), ''),
    NEW.occurred_at::text,
    NEW.actor_id,
    NEW.actor_type,
    NEW.action,
    NEW.resource_type,
    NEW.resource_id,
    NEW.payload::text,       -- JSONB::text is stable (sorted keys depuis PG 12)
    NEW.cell_id
  );

  NEW.curr_hash := digest(canonical, 'sha256');

  RETURN NEW;
END;
$$;

CREATE TRIGGER audit_log_hash_chain
BEFORE INSERT ON audit_log
FOR EACH ROW
EXECUTE FUNCTION compute_audit_hash();

-- Enforcement strict : la colonne peut être NOT NULL car le trigger la remplit
ALTER TABLE audit_log ALTER COLUMN curr_hash SET NOT NULL;
```

### Transaction isolation du writer

Le service applicatif (`AuditService`) qui insère dans `audit_log` utilise **`SERIALIZABLE`** en transaction isolation (`SET TRANSACTION ISOLATION LEVEL SERIALIZABLE` au début). Si deux INSERT concurrents tentent de compute leurs hash en parallèle, PostgreSQL serialise l'accès via predicate locks et lève une `serialization_failure` si conflit — le client (`AuditService`) **retry automatiquement avec backoff exponentiel**, max 5 tentatives.

Le `FOR UPDATE` du trigger sérialise aussi au row-level, ce qui aide mais ne suffit pas sans SERIALIZABLE.

### Validation de la chaîne (V1 passive, V2 active)

- **V1** : une fonction utilitaire SQL `verify_audit_chain()` peut être appelée manuellement par un admin. Elle scanne toute la table et recompute les hash (read-only, ne modifie rien). Disponible mais pas automatiquement exécutée.
- **V2 (Plan 11)** : job cron qui exécute `verify_audit_chain()` périodiquement et alerte en cas de mismatch.

## Alternatives évaluées

- **App-level hash chain avec SERIALIZABLE + retry** — initialement proposé (Plan 3 design spec §4.3 draft). Rejeté pour les raisons énumérées en Contexte. La garantie dépend de la correction du code applicatif, pas de la DB.
- **App-level + trigger comme filet de secours** — redondance coûteuse : 2x le travail, plus de chemins d'erreur possibles, plus dur à tester. Rejeté — le trigger seul est suffisant.
- **Append-only log externe (Kafka, S3 Object Lock)** — pattern V2+ (ADR-0010 mentions), pas un remplacement mais un complément. Hors scope V1.
- **HMAC au lieu de SHA256 simple** — non justifié en V1 : un attaquant qui peut écrire dans `audit_log` via grant DBA est déjà root ; HMAC ajoute une clé à rotater sans changer la difficulté de l'attaque. V2 avec mirror externe signé est plus défensif.

## Conséquences

### Positives

- **Impossible d'insérer une row d'audit sans hash correct** — même via `INSERT` direct en `psql`, le trigger s'exécute.
- **Ordre strict garanti** — `BEFORE INSERT` voit `NEW.id` assigné par la séquence, et le `FOR UPDATE` sérialise.
- **`prev_hash` et `curr_hash` tous deux computés par le trigger** — le client ne peut pas corrompre la chaîne en fournissant un `prev_hash` mensonger.
- **SERIALIZABLE isolation côté app** → les conflits sont détectés (serialization_failure) et gérés par retry, plutôt que silencieusement écrits.
- **Code applicatif simple** — `AuditService.record()` fait juste un INSERT sans se soucier du hash. Moins de logique = moins de bugs.

### Négatives / compromis

- **Dépendance `pgcrypto`** — extension PostgreSQL standard mais pas toujours activée. Migration initiale exécute `CREATE EXTENSION IF NOT EXISTS pgcrypto`.
- **Performance INSERT** — le trigger ajoute ~200μs par INSERT (SELECT + sha256 + UPDATE NEW). Négligeable pour le volume V1 (~10/jour), à profiler si billing auto V2+ pousse le volume à 10k/jour.
- **Retry loop côté app** — `AuditService.record()` doit implémenter retry sur `serialization_failure` (SQLSTATE 40001). Testable avec concurrence simulée dans les intégration tests.
- **Canonical serialization fragile** — le payload `JSONB` doit avoir des keys dans un ordre canonique pour que le hash soit reproductible lors de la vérification. PostgreSQL ≥ 12 garantit que `::text` sort les keys en ordre lexicographique pour JSONB. Documenté dans le code du trigger et testé.

### Neutres

- Le trigger vit dans une migration SQL du Control Plane (première migration du schéma `control_plane`).
- La fonction `verify_audit_chain()` est une fonction PL/pgSQL shippée avec le schéma, lisible par le rôle `control_plane_app` (et un futur rôle `auditor` V2).

## Références

- ADR-0006 (RLS PostgreSQL) — precedent pattern "enforcement DB-level"
- ADR-0010 (Audit log immutable) — decision parente, ce ADR précise l'implémentation
- [PostgreSQL documentation — pgcrypto](https://www.postgresql.org/docs/current/pgcrypto.html)
- [PostgreSQL documentation — Trigger BEFORE INSERT](https://www.postgresql.org/docs/current/plpgsql-trigger.html)
- [PostgreSQL documentation — Transaction Isolation SERIALIZABLE](https://www.postgresql.org/docs/current/transaction-iso.html#XACT-SERIALIZABLE)
