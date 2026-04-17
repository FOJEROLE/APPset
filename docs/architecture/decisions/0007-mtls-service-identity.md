# ADR-0007 : mTLS + Service Identity (Zero-Trust interne)

- **Status** : accepted
- **Date** : 2026-04-17
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : communication inter-service (Control Plane, Cell Router, services par cellule)

## Contexte

Faro School déploie des microservices en mesh interne (NestJS + NATS + PostgreSQL par cellule). Dans une architecture cellulaire multi-tenant, le périmètre réseau (VPC, namespace K8s) **ne peut pas être la seule barrière** :

- Un compromis K8s namespace, un conteneur mal isolé, un opérateur malveillant doit trouver une **seconde couche** qui bloque les appels inter-service
- La spec Faro School (section 11) prévoit SPIFFE/SPIRE pour V2+
- Le cloud NEXUS (cible production) est déjà Zero-Trust

**Le problème V1** : mettre en place SPIFFE/SPIRE dès Plan 3 ajoute ~3 tasks par service (cert gen dev, NestJS HTTPS, rotation, loading mode dev-vs-prod). Cela retarde chaque plan suivant sans réduire significativement la surface d'attaque V1 : avec 1 cellule locale en `docker-compose`, le réseau interne est la cellule entière, et un compromis qui pénètre ce réseau local a de toute façon les secrets Docker.

## Décision

**Intent accepté, implémentation en deux phases :**

### V1 (Plans 3-10) — Architecture mTLS-ready, transport cleartext

- Toute communication inter-service **passe par un `ServiceClient` abstrait** (interface NestJS injectable dans `service-kit`) — aucun `fetch()` nu, aucune URL hardcodée dans la logique métier
- En V1, `ServiceClient` implémente HTTP cleartext
- Le trust boundary V1 = la cellule entière (incluant Control Plane + Cell Router + services par cellule)
- Les identités service (`service.name`, attesté via env + config validée) sont déjà un first-class concept (Plan 2 OpenTelemetry resource attributes)

### V2+ (Plan 11) — SPIFFE/SPIRE + mTLS automatique

- Déploiement SPIRE agent par node K8s, SPIRE server central
- Chaque service reçoit une SVID X.509 via SPIRE workload API
- `ServiceClient` implémente mTLS transparentement (via Envoy sidecar ou Node.js `tls` module + SPIRE workload API)
- Le basculement est **additif** : pas de changement métier, seul `service-kit` voit l'impact

## Alternatives évaluées

- **mTLS self-signed en V1 avec Docker secrets** — cert gen à chaque boot, rotation manuelle, distribution via mount Docker. Rejeté : cost/bénéfice défavorable en local où un compromis a déjà les secrets ; friction dev experience importante (chaque `pnpm dev` doit monter des certs) ; la mise en prod via NEXUS remplacera de toute façon cette PKI artisanale par SPIRE.
- **Envoy sidecars + Istio mesh V1** — maturité reconnue mais overkill pour 1 cellule locale ; complexité de configuration importante ; retarde Plan 3 de plusieurs sessions.
- **Aucune contrainte architecturale V1** (`fetch()` libre dans les services) — rejeté : aucune couture pour Plan 11, qui devrait alors refactorer chaque service pour router via mTLS.
- **WireGuard / Tailscale intra-cellule** — solution réseau plutôt qu'applicative ; couple l'identité à l'IP, pas à l'identité workload ; pas aligné avec SPIFFE pour la suite.

## Conséquences

### Positives

- V1 garde la vélocité : pas de cert management, dev experience simple
- Plan 11 peut activer mTLS sans rewriter le métier — c'est un swap de l'implémentation de `ServiceClient` dans `service-kit`
- La discipline "pas de `fetch()` nu" force un cartographe clair des appels inter-service, utile aussi pour observabilité (traces auto-propagées)
- Le cloud NEXUS (Zero-Trust natif) recevra une plateforme déjà prête

### Négatives / compromis

- V1 reste vulnérable à un attaquant déjà dans le mesh local (trust boundary = cellule). Acceptable car :
  1. La surface réseau externe est minimisée (1 seul ingress point = Cell Router, validé JWT)
  2. Les services métier ne sont pas exposés directement
  3. Le blast radius reste limité à la cellule compromise (design cellulaire)
- `ServiceClient` introduit un pattern à respecter ; un développeur qui écrit `fetch()` dans un service échappe à mTLS futur. **Mitigation** : lint rule custom ou dep-cruiser règle "no direct fetch/http imports from services" (Plan 3).

### Neutres

- `ServiceClient` interface vit dans `packages/service-kit` (ajoute ~2 tasks à Plan 3)
- Les tests existants (Plan 2) ne sont pas impactés

## Références

- Design spec Faro School — section 11 (SPIFFE/SPIRE en Plan 11)
- [SPIFFE SVID specification](https://github.com/spiffe/spiffe/blob/main/standards/X509-SVID.md)
- [NIST SP 800-207 — Zero Trust Architecture](https://csrc.nist.gov/publications/detail/sp/800-207/final)
- ADR-0006 (RLS PostgreSQL) — couche données Zero-Trust complémentaire
