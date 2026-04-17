# Faro School — Conventions de code

Ce fichier rassemble les conventions transverses à tous les workspaces du monorepo. Les conventions spécifiques à un package/service vivent dans son propre README.

## TypeScript

### DTOs et `exactOptionalPropertyTypes`

Le `base.json` de `@faro/tsconfig` active `exactOptionalPropertyTypes: true`. Cette option distingue :

- `prop?: string` — la propriété peut être **absente**, et si présente doit être `string` (jamais `undefined`)
- `prop: string | undefined` — la propriété doit être **présente**, et peut valoir `string` ou `undefined`
- `prop?: string | undefined` — la propriété peut être absente, et si présente peut valoir `string` ou `undefined`

**Problème avec `class-transformer` / `class-validator`** (utilisés dans les DTOs NestJS) : `plainToInstance` produit toujours des instances avec **toutes les propriétés déclarées**, les optionnelles absentes étant affectées à `undefined`. Sous `exactOptionalPropertyTypes`, ces objets ne satisfont pas le type `prop?: string`.

**Convention** — Dans tout DTO consommé par `class-transformer` ou `class-validator`, déclarer les propriétés optionnelles ainsi :

```ts
export class CreateThingDto {
  name!: string;
  description?: string | undefined; // ← explicite, compatible class-transformer
}
```

Ne pas écrire `description?: string` pour ces DTOs — le typage strict refuserait les instances produites par `plainToInstance`.

Pour les types de domaine pur (entités, value objects) qui ne passent jamais par `class-transformer`, utiliser `prop?: string` reste préférable (plus strict).

## Sécurité

### Comparaison constant-time pour les secrets

Toute comparaison de secrets (API keys, tokens, HMACs, mots de passe hashés) **DOIT** utiliser `crypto.timingSafeEqual` de Node.js, **jamais** l'opérateur `===`.

**Pourquoi** : les comparaisons string avec `===` shortcircuitent au premier byte différent. La différence de timing entre "premier byte différent" et "dernier byte différent" est mesurable par un attaquant avec suffisamment de requêtes, permettant de deviner le secret byte par byte (timing attack).

**Convention** :

```ts
import { timingSafeEqual } from 'node:crypto';

function verifyApiKey(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');

  // timingSafeEqual requires equal length — pre-check avoids throwing
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}
```

**Règle supplémentaire** : ne jamais logger un secret (même partiellement). Les logs 401/403 mentionnent uniquement `{ actorIp, path, timestamp }`, jamais la valeur du header.

**Appliqué à** : `AdminAuthGuard` (ADR-0008), JWT secret verification (Plan 4+), HMAC signatures cache (ADR-0012), toute comparaison de hash.
