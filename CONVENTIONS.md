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
