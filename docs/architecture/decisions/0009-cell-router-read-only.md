# ADR-0009 : Cell Router strictement read-only, cache Redis + PostgreSQL source de vérité

- **Status** : accepted
- **Date** : 2026-04-17
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : Cell Router, Control Plane, PostgreSQL, Redis

## Contexte

Le **Cell Router** est la seule surface applicative directement exposée à l'Internet via l'ingress (ou en V1 le reverse proxy). Sa fonction est minimale : traduire `(tenant_id, JWT)` en `cellId → endpoint` et forwarder la requête vers la bonne cellule.

Trois propriétés sont critiques :

1. **Surface d'attaque minimale** — si le router est compromis ou bugué, le blast radius sur les données tenants doit être nul.
2. **Scalabilité horizontale** — l'ingress doit supporter des pics, sans coordination entre instances router.
3. **Cohérence lookup** — tous les routers voient la même vue du registre (même pendant un déploiement de plusieurs instances).

Naïvement, un Cell Router pourrait implémenter lui-même la logique de provisioning (création de tenants). **C'est une fuite de responsabilité** : mettre l'écriture et la lecture dans le même composant l'expose à des bugs qui corrompent l'état.

## Décision

**Le Cell Router est strictement read-only** vis-à-vis du registre tenants.

### Contrat

- API exposée : uniquement le forward HTTP, pas d'endpoint public admin
- Seule dépendance donnée : `TenantRegistryReader` (port hexagonal) — `lookupCell(tenantId) → { cellId, endpoint } | null`
- **Zéro endpoint d'écriture**, zéro fonction de mutation compilée dans le binaire router

### Topologie V1

- **Source de vérité** : PostgreSQL Control Plane, table `tenant_registry (tenant_id, cell_id, endpoint, status, ...)`
- **Cache** : Redis read-through TTL 30 secondes par entrée
- **Flow lookup** :
  1. Router query Redis `tenant:{id}:cell`
  2. Miss → Router query PG Control Plane (via rôle `cell_router_ro`)
  3. Hit → Router cache dans Redis avec TTL 30s
  4. Réponse Cell Router

### Enforcement au niveau infrastructure

- Rôle PostgreSQL `cell_router_ro` : grant `SELECT` uniquement sur `tenant_registry`, **aucun** `INSERT/UPDATE/DELETE`, aucune colonne sensible (pas de billing, pas de keys tenant). Enforced côté DB par PostgreSQL, pas par la discipline applicative.
- Redis auth : le router a un user Redis ACL limité à `GET/SET/DEL` sur le pattern `tenant:*:cell`, rien d'autre.

### Invalidation

- Le Control Plane publie un event NATS `tenant.updated` / `tenant.deleted` → le router invalide l'entrée cache correspondante (ou laisse expirer via TTL 30s en fallback).

## Alternatives évaluées

- **Logical replication PostgreSQL (Control Plane → Router DB)** — élégant (lecture locale, pas de single-point-of-failure Redis) mais infra lourde (slot de réplication, monitoring lag, gestion de WAL). Rejeté V1 (1 seule cellule) ; peut être réévalué V2+ si la latence Redis devient un problème.
- **Cache mémoire local dans le router** — plus rapide encore, mais incohérent entre instances router horizontalement scalées (un tenant nouvellement créé ne serait pas visible par toutes les instances). Rejeté.
- **Router qui auto-provisionne les tenants** (lazy creation au premier accès) — rejeté : viole la separation of concerns, étend le blast radius, rend le Control Plane redondant avec le router.
- **Routing basé sur un sous-domaine hardcodé par tenant** (`tenant-a.faroschool.app` → cell 1) — rejeté : force un DNS par tenant, couple la topologie DNS à la topologie cell, bloque la migration tenant→cell en V2.

## Conséquences

### Positives

- **Blast radius router = zéro sur les données** — même un bug majeur ou un compromis du router ne peut pas corrompre l'état tenants.
- **Routers recréables et stateless** — scaling horizontal trivial, redémarrage sans risque, crash loops inoffensifs.
- **Défense-en-profondeur au niveau DB** : l'isolation du router est enforced par PostgreSQL (grant SELECT only), pas par la discipline du code.
- **Séparation claire du modèle écriture/lecture** (pattern CQRS naturel) : Control Plane écrit, Router lit.
- Latence lookup dominée par Redis (sub-millisecond cache hit, ~5ms cache miss vers PG).

### Négatives / compromis

- **Propagation d'un changement tenant prend jusqu'à 30s** (TTL cache) si l'event NATS d'invalidation est raté. Acceptable car :
  - Un tenant nouvellement créé ne fait pas de requête dans les premières secondes (onboarding flow)
  - Un tenant supprimé voit son TTL expirer — pas de risque de fuite de données, juste un 404 tardif
- **Deux points de cohérence** (Redis cache + PG source). Mitigation : PG est toujours autoritatif au cache miss ; Redis est une optimisation, pas une source.
- La fonction `TenantRegistryReader` est un goulot si la cellule Redis tombe — le router devra fallback PG direct (acceptable dégradé).

### Neutres

- Le pattern `TenantRegistryReader` (port) vit dans `service-kit` ou un nouveau package shared — à trancher au brainstorming Plan 3.
- Le rôle PG `cell_router_ro` est créé par une migration du Control Plane lors du setup initial.

## Références

- Design spec Faro School — sections 3.3 (Topologie) et 7.6 (Defense in Depth)
- [PostgreSQL documentation — GRANT](https://www.postgresql.org/docs/current/sql-grant.html) (pour le rôle `cell_router_ro`)
- [Redis ACL documentation](https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/)
- ADR-0004 (Hexagonal Architecture) — `TenantRegistryReader` est un port
- ADR-0007 (mTLS Plan 11) — Router et Control Plane s'authentifient mutuellement en V2+
