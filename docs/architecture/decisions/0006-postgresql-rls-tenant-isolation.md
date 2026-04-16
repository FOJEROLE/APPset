# ADR-0006 : PostgreSQL Row Level Security pour l'isolation multi-tenant

- **Status** : accepted
- **Date** : 2026-04-16
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : tous les services qui persistent des données par tenant

## Contexte

Faro School est une plateforme SaaS multi-tenant. Plusieurs établissements (tenants) partagent la même instance de cellule. Une fuite de données cross-tenant serait catastrophique (RGPD, confiance, responsabilité civile et pénale).

Trois modèles d'isolation sont possibles au niveau données :

1. **Database-per-tenant** — chaque établissement a sa propre base PostgreSQL
2. **Schema-per-tenant** — une seule base, un schéma par établissement
3. **Row Level Security (RLS) par tenant** — une seule base, un schéma par service, filtre `tenant_id` automatique au niveau ligne

Notre contexte impose :

- Plusieurs dizaines à centaines de tenants par cellule (architecture cellulaire)
- Migrations schéma unifiées (pas de dérive par tenant)
- Coût opérationnel faible (pas de gestion de N bases par cellule)
- Defense in depth : le filtre d'isolation doit être **indépendant** du code applicatif

## Décision

Utiliser **PostgreSQL Row Level Security (RLS)** comme mécanisme primaire d'isolation multi-tenant, avec les règles suivantes :

- **Une seule base PostgreSQL par cellule**
- **Un schéma par service** (identity, tenancy, grades, ...) dans cette base
- **Toutes les tables multi-tenant portent une colonne `tenant_id UUID NOT NULL`**
- **Une policy RLS active** par table, pilotée par le setting de session `app.tenant_id`
- Le setting est injecté en début de transaction par un middleware applicatif (validé depuis le JWT)
- **Le rôle DB utilisé par les services applicatifs n'a jamais BYPASSRLS** — seul un rôle d'administration (migrations, audits) peut contourner RLS

Exemple de policy :

```sql
CREATE POLICY tenant_isolation ON grades
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades FORCE ROW LEVEL SECURITY;
```

## Alternatives évaluées

- **Database-per-tenant** — isolation la plus forte, mais coût opérationnel prohibitif à l'échelle (connexions pooling, migrations N× en parallèle, monitoring par base). Utile uniquement pour des clients enterprise on-premise (hors scope V1).
- **Schema-per-tenant** — plus léger que DB-per-tenant mais rend les migrations cauchemardesques (N schémas à migrer pour chaque évolution) et complique le pooling de connexions (chaque query doit être préfixée par le schéma cible).
- **Filtre applicatif (`WHERE tenant_id = ?`) sans RLS** — la solution naïve. Rejetée : un oubli dans une query fuite toutes les données. Fait reposer la sécurité sur la discipline du code.
- **ACL au niveau ORM (Prisma extensions, TypeORM subscribers)** — abstraction élégante mais reste au niveau applicatif : un bug dans l'ORM ou une requête brute contourne tout. Même problème de single point of failure que le filtre applicatif.

## Conséquences

### Positives

- **Isolation indépendante du code applicatif** — même si un service a un bug dans un filtre `WHERE`, la DB refuse l'accès aux lignes d'autres tenants.
- **Defense in depth réelle** : la couche données fait sa propre vérification.
- Migrations unifiées, une seule base, un seul pool, un seul monitoring par cellule.
- Support RLS natif PostgreSQL stable depuis la 9.5 (2016) — techno mature.
- Performance excellente (index multi-colonne `(tenant_id, ...)` rend le filtre quasi gratuit).

### Négatives / compromis

- Oublier d'activer RLS sur une nouvelle table = fuite potentielle. **Mitigation** : un test CI qui vérifie que toute table avec colonne `tenant_id` a `rowsecurity = true` en pg_class.
- Le setting `app.tenant_id` doit être positionné **à chaque transaction** — oublier le middleware = les queries ne filtrent plus (mais NE voient rien du tout grâce à `FORCE ROW LEVEL SECURITY` + policy fermée par défaut si le setting n'est pas défini).
- Les requêtes cross-tenant (reporting inter-établissements) exigent un rôle DB spécial avec BYPASSRLS — à utiliser avec parcimonie et toujours loggué.
- Les extensions (pgvector, PostGIS) doivent être vérifiées pour compatibilité RLS (la plupart le sont).

### Neutres

- RLS est une fonctionnalité PostgreSQL. Un remplacement futur par une autre DB (MySQL, CockroachDB, ...) impliquerait de repenser l'isolation. Acceptable : cette décision est structurante et ne se change pas légèrement.

## Références

- Spec Faro School sections 3.2 (modèle cellulaire), 7.6 (Defense in Depth — couche données)
- [PostgreSQL documentation — Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [Crunchy Data — Using Row Level Security to implement tenant isolation](https://www.crunchydata.com/blog/using-row-level-security-to-implement-tenant-isolation-in-postgresql) (pattern de référence)
