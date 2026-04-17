# ADR-0008 : Runtime schema validation (Zod) aux frontières système

- **Status** : accepted
- **Date** : 2026-04-17
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : tous les services (HTTP handlers, NATS subscribers, config boot, secrets, fichiers)

## Contexte

TypeScript strict valide à la **compilation**. Au **runtime**, toute donnée qui pénètre le système contourne les types :

- HTTP request bodies (JSON envoyé par un client malveillant)
- NATS event payloads (un publisher d'une autre cellule peut envoyer n'importe quoi)
- Config env vars (une variable manquante ou mal typée au boot)
- Fichiers de config montés (Docker secrets, ConfigMaps K8s)
- Responses de services externes (APIs tierces, même "de confiance", peuvent changer leur contrat)

Sans validation runtime, un `as SomeDto` cast à la frontière devient une **faille potentielle** : l'architecture hexagonale s'effondre dès le port d'entrée si le type est menti. Tous les risques OWASP Top 10 de la catégorie "Input Validation" s'appliquent ici.

## Décision

**Runtime validation obligatoire à toute frontière système, via Zod, avec échec fail-fast.**

### Règles

1. **HTTP** : toutes les routes Nest consomment leurs DTOs via `ZodValidationPipe` (fourni par `@faro/service-kit`). Échec → 400 Bad Request au format RFC 7807 (déjà en place via `GlobalExceptionFilter`).
2. **NATS subscribers** : chaque handler valide le payload avec son schéma Zod avant de toucher à la logique métier. Échec → dead-letter queue + log sécurité.
3. **Config boot** : `ServiceConfigModule` (déjà Plan 2) valide `process.env` au démarrage via Zod. Échec → service refuse de démarrer.
4. **Secrets & fichiers** : tout fichier lu au boot (certs, credentials, config.yaml) est parsé avec un schéma Zod. Échec → service refuse de démarrer.
5. **Aucun `as DTO` sans validation Zod préalable**. ESLint rule à ajouter : `@typescript-eslint/consistent-type-assertions` en mode restrictif, avec exception documentée uniquement pour post-Zod narrowing.

### Périmètre inter-service

Les appels **internes** (Service A → Service B via `ServiceClient`, cf ADR-0007) utilisent le **même schéma Zod partagé** (via `@faro/shared-types` ou un package de contrats dédié). Le service appelant valide la response ; le service appelé valide la request. Les deux côtés valident même si le contrat est en théorie partagé — defense in depth.

## Alternatives évaluées

- **class-validator + class-transformer (pattern NestJS natif)** — decorators riches et familiers, mais dédoublent la source de vérité : un champ est typé dans l'interface TS puis annoté dans la classe DTO, drift inévitable. L'écosystème NestJS migre progressivement vers les alternatives basées sur schémas unifiés (Zod, Valibot).
- **io-ts / Valibot / Ajv + JSON Schema** — fonctionnellement équivalents. Zod choisi car : (1) déjà dans les deps (Plan 2 `ServiceConfigModule`), (2) inférence type ↔ schéma native (un seul `const schema = z.object({...})` donne `type T = z.infer<typeof schema>`), (3) écosystème le plus mature en 2026 dans la communauté TS.
- **Ne rien valider au runtime** — rejeté frontalement : viole defense-in-depth, contraire aux principes d'entreprise CLAUDE.md (sécurité non-négociable).
- **Validation ad-hoc via code TypeScript** (fonctions custom) — rejeté : non-standardisé, non-testable, source de bugs, duplicate effort.

## Conséquences

### Positives

- Les bugs "données malformées" sont **détectés à la porte**, pas dans la logique métier
- Les messages d'erreur sont **précis** (Zod indique exactement quel champ et pourquoi)
- Les contrats inter-service sont **testables** (un schéma Zod est un contrat exécutable)
- Les secrets malformés ou manquants cassent le boot plutôt que de produire des bugs à 3h du matin
- Un seul type + schéma co-localisés (pas de drift)

### Négatives / compromis

- Parser un schéma Zod sur chaque requête HTTP ajoute ~5-10% de latence sur routes très courtes (<5ms). Négligeable pour un API métier ; à surveiller pour un API edge haut débit — **non notre cas**.
- Les schémas Zod complexes (refinements, discriminated unions) peuvent devenir verbeux. Mitigation : extraire en helpers dans `@faro/shared-types` (déjà le cas pour `Problem`, `EventEnvelope`, `TenantContext`).
- Les développeurs doivent résister à la tentation du `as` rapide. Mitigation : lint rule + code review discipline + `CONVENTIONS.md`.

### Neutres

- Zod est une dépendance versionnée (`zod@3.23.8` Plan 2). Un upgrade majeur éventuel (Zod 4 standard schema v1) sera un petit chantier de refactor.
- `@faro/service-kit` expose `ZodValidationPipe` et `buildServiceConfigSchema` (déjà) — un service applique le pipe globalement dans son `AppModule`.

## Références

- Design spec Faro School — sections 7 (Sécurité) et 8 (Tests & Qualité)
- [Zod documentation](https://zod.dev)
- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- ADR-0004 (Hexagonal Architecture) — les ports d'entrée sont validés ici
- `CONVENTIONS.md` (racine) — convention DTO `prop?: string | undefined` pour compatibilité `class-transformer` + `exactOptionalPropertyTypes`
