# ADR-0012 : Intégrité des payloads cache Redis via signatures HMAC-SHA256

- **Status** : accepted
- **Date** : 2026-04-17
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : Cell Router, Redis cache (tenant registry)

## Contexte

Le Cell Router (ADR-0009) cache les résolutions `tenant_id → tenant_context` dans Redis avec un TTL court pour réduire la charge sur PostgreSQL. Le flow :

1. Router reçoit une requête → extrait `tenant_id`
2. `GET tenant:{id}:registry` dans Redis
3. HIT → parse le contexte → forward
4. MISS → SELECT dans PG → cache → forward

**Vulnérabilité** : si Redis est compromis (container hijack, shared Redis en V2 scénario mutualisé, opérateur hostile, bug Redis CVE), un attaquant peut :

- Injecter `tenant:{a}:registry = {cellId, cellEndpoint, status: 'active'}` pour un tenant réellement archivé → le router forwarde des requêtes vers la cellule et les services métier derrière décident (mais ils font confiance à l'en-tête tenant-context injecté par le router)
- Injecter un tenant avec un `cellEndpoint` pointant vers un service attaquant → MITM sur le trafic applicatif
- Remplacer un tenant valide par un tenant à autre tenantId → désorientation complète du service aval

Le trust boundary actuel place Redis **à l'intérieur de la cellule** — même niveau de confiance que les services. En pratique, un attaquant qui a pwned Redis a probablement déjà pwned l'instance complète. **Mais** :

- En dev local, Redis est mutualisé entre services (docker-compose)
- En V2+, Redis cluster partagé entre plusieurs cellules n'est PAS exclu par NEXUS
- Defense-in-depth : un compromis Redis ≠ compromis routing, c'est une propriété valuable

## Décision

**Tous les payloads stockés par le Cell Router dans Redis sont signés avec HMAC-SHA256. Les reads qui échouent à la vérification sont traités comme un cache miss + log d'alerte.**

### Structure

Clé partagée : `CELL_ROUTER_CACHE_HMAC_KEY` (32 bytes random, via env var injectée par K8s Secret en prod ou `.env.local` en dev). Le secret est **spécifique au Cell Router** — aucun autre service ne le connaît.

Le payload stocké dans Redis est un objet `{ data, sig }` sérialisé :

```typescript
interface SignedCacheEntry<T> {
  readonly data: T;
  readonly sig: string; // hex-encoded HMAC-SHA256(data_canonical)
}
```

Au write :

```typescript
function signPayload<T>(data: T, key: Buffer): SignedCacheEntry<T> {
  const canonical = canonicalJson(data); // deterministic serialization
  const sig = createHmac('sha256', key).update(canonical).digest('hex');
  return { data, sig };
}
```

Au read :

```typescript
function verifyPayload<T>(raw: unknown, key: Buffer): T | null {
  const parsed = SignedCacheEntrySchema.parse(raw); // Zod validation (ADR-0008)
  const canonical = canonicalJson(parsed.data);
  const expected = createHmac('sha256', key).update(canonical).digest('hex');
  if (!timingSafeEqual(Buffer.from(parsed.sig, 'hex'), Buffer.from(expected, 'hex'))) {
    logger.warn({ cacheKey: '…' }, 'Cache signature mismatch — treating as miss and alerting');
    metrics.increment('cache.signature_mismatch');
    return null; // miss, force re-fetch from PG
  }
  return parsed.data;
}
```

### Canonicalisation

`canonicalJson()` sérialise l'objet avec des keys triées (lexicographique) et pas d'espaces variables. Essentiel pour que le HMAC soit stable quel que soit l'ordre de sérialisation côté write ou l'engine JSON côté read.

Implémentation : petite fonction utilitaire (sort keys récursivement) ou bibliothèque comme `canonicalize` (RFC 8785 JCS).

### Rotation de la clé

- Rotation prévue (change programmé de la clé) : setter nouvelle key, les reads anciens échouent verification → cache miss → repopulate. Pas besoin de flush Redis.
- Rotation d'urgence (compromis suspecté) : same path, plus un `FLUSHDB` pour nettoyer les entries signées avec l'ancienne key.
- Grace period : pas implémenté V1 (la clé est strictement unique). V2+ si besoin (mais la clé ne devrait pas changer souvent).

### Alerting V1

- Sur chaque signature mismatch : log `warn` + incrément métrique Prometheus `cache.signature_mismatch`.
- Threshold V1 : log only. V2 (Plan 11) : alert PagerDuty si > 10 mismatches/min.

## Alternatives évaluées

- **Pas de signature (trust Redis)** — rejeté : viole defense-in-depth. Compromis Redis = compromis routing, blast radius élevé.
- **Encryption symmetrique (AES-GCM) au lieu de HMAC** — encrypte ET authentifie, mais les données tenant registry ne sont pas secrètes (cellId, status) donc encryption est overkill. HMAC authentifie sans encrypter, plus simple, plus rapide.
- **Signatures asymétriques (Ed25519)** — over-engineering pour un use-case intra-service. Une clé privée + publique par service = plus de surface de gestion. HMAC avec clé partagée entre les instances du même service suffit.
- **Stocker les données signées dans PG au lieu de Redis** — revient à supprimer le cache. Latence inacceptable pour un router haute fréquence.
- **Redis TLS + AUTH (défense réseau)** — bonne pratique indépendamment, mais n'empêche pas un compromis de Redis lui-même (root Redis peut write arbitraire). HMAC complémente, ne remplace pas.

## Conséquences

### Positives

- **Défense en profondeur réelle** : Redis compromis → le router détecte et refuse les entries forgées
- **Détection** : les signature mismatches sont loggués et métriqués → signal d'alerte potentiel
- **Transparent** : le code appelant `cache.get(key)` / `cache.set(key, value)` ne voit pas la signature — elle est layer-interne
- **Rotation possible** sans flush complet (grace period peut être ajouté V2)
- **Coût négligeable** : HMAC-SHA256 sur un payload de ~200 bytes ≈ 5μs avec Node.js crypto

### Négatives / compromis

- **Secret supplémentaire à gérer** : `CELL_ROUTER_CACHE_HMAC_KEY` s'ajoute aux env vars. Doit être dans Secret K8s en prod, `.env.local` en dev.
- **Pas de vraie rotation en V1** : si la key change, les entries existantes deviennent invalides (miss + repopulate). Acceptable.
- **Canonical JSON requis** : dépendance sur une fonction de canonicalisation stable. À tester (propriété-based : sign(A)=sign(B) si A et B sont sémantiquement égaux).
- **Double check Redis-connectivity** : si Redis renvoie NULL ou une string corrompue, la verification échoue → fallback PG. Idem si Redis est down. Pas d'effet négatif — juste de la latence supplémentaire temporaire.

### Neutres

- La fonction de signing/verify vit dans le service-kit (`@faro/service-kit`) comme `SignedCache` helper réutilisable par d'autres consommateurs cache futurs.
- La clé HMAC est distincte de la clé JWT (Plan 4), distincte de l'admin API key. Chaque secret a une fonction claire.

## Références

- ADR-0009 (Cell Router read-only) — cette décision renforce l'intégrité de la partie read-only
- ADR-0008 (Zod runtime validation) — la déserialisation de l'entrée cache utilise Zod
- [Node.js crypto — timingSafeEqual](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b)
- [RFC 8785 — JSON Canonicalization Scheme (JCS)](https://datatracker.ietf.org/doc/html/rfc8785)
- [OWASP — Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
