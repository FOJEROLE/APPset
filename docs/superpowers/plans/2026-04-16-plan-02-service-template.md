# Faro School — Plan 2 : Template de service NestJS

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Créer les packages partagés (`tsconfig`, `shared-types`, `service-kit`) et un service de référence `_template/` qui démontrent l'architecture hexagonale, l'observabilité OTel, la gestion d'erreurs RFC 7807, et le flux de tests unitaires + intégration (Testcontainers). Tout nouveau service dans Plan 3+ copie `_template/` et branche sa logique métier.

**Architecture:** Shared packages + hexagonal reference service. Chaque service hérite du tsconfig partagé, importe `@faro/service-kit` pour config/logger/health/OTel/guards/error-filter, et importe `@faro/shared-types` pour les contrats (RFC 7807 Problem, EventEnvelope, TenantContext).

**Tech Stack:** NestJS 11 + Fastify, Pino logger, Zod config, @nestjs/terminus health, OpenTelemetry SDK Node, Kysely (query builder), Jest 29, Testcontainers 10, Docker multi-stage.

---

## File Structure

Fichiers créés dans ce plan :

```
APPset/
├── packages/
│   ├── tsconfig/
│   │   ├── package.json
│   │   ├── base.json                     # tsconfig base pour tous workspaces
│   │   └── service.json                  # étend base + NestJS specifics
│   ├── shared-types/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── problem-details.ts       # RFC 7807
│   │   │   ├── event-envelope.ts        # standard NATS event shape
│   │   │   └── tenant-context.ts        # tenant_id typing
│   │   └── test/
│   │       └── problem-details.spec.ts
│   └── service-kit/
│       ├── package.json
│       ├── tsconfig.json
│       ├── jest.config.ts
│       ├── src/
│       │   ├── index.ts
│       │   ├── config/
│       │   │   ├── config.module.ts
│       │   │   └── config.schema.ts     # Zod schema
│       │   ├── logger/
│       │   │   └── logger.module.ts     # nestjs-pino
│       │   ├── errors/
│       │   │   ├── global-exception.filter.ts
│       │   │   └── problem-from-error.ts
│       │   ├── health/
│       │   │   └── health.module.ts
│       │   ├── observability/
│       │   │   └── otel.bootstrap.ts
│       │   └── guards/
│       │       ├── auth.guard.ts
│       │       └── tenant.guard.ts
│       └── test/
│           ├── config.schema.spec.ts
│           ├── problem-from-error.spec.ts
│           └── tenant.guard.spec.ts
├── services/
│   └── _template/
│       ├── package.json
│       ├── tsconfig.json
│       ├── tsconfig.build.json
│       ├── jest.config.ts
│       ├── jest.integration.config.ts
│       ├── Dockerfile
│       ├── .dockerignore
│       ├── README.md
│       └── src/
│           ├── main.ts
│           ├── app.module.ts
│           ├── domain/
│           │   └── example.entity.ts
│           ├── application/
│           │   ├── ports/
│           │   │   └── example.repository.ts
│           │   └── commands/
│           │       └── create-example.command.ts
│           └── infrastructure/
│               ├── persistence/
│               │   └── postgres-example.repository.ts
│               └── http/
│                   ├── example.controller.ts
│                   └── example.module.ts
│       └── test/
│           ├── unit/
│           │   └── example.entity.spec.ts
│           └── integration/
│               └── postgres-example.repository.integration.spec.ts
├── turbo.json                           # Modified: add test:integration outputs
└── .gitlab-ci.yml                       # Modified: wire real test + typecheck jobs
```

---

## Task 1 : Shared tsconfig package

**Files:**

- Create: `packages/tsconfig/package.json`
- Create: `packages/tsconfig/base.json`
- Create: `packages/tsconfig/service.json`

- [ ] **Step 1 : Ensure Node 22 active**

```bash
source ~/.nvm/nvm.sh && nvm use 22.11.0
node --version
```

Expected: `v22.11.0`.

- [ ] **Step 2 : Create `packages/tsconfig/package.json`**

```json
{
  "name": "@faro/tsconfig",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "files": ["base.json", "service.json"],
  "publishConfig": {
    "access": "restricted"
  }
}
```

- [ ] **Step 3 : Create `packages/tsconfig/base.json`**

This is the project-wide base. Services and packages extend it.

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "allowSyntheticDefaultImports": true
  },
  "exclude": ["node_modules", "dist", ".next", "coverage"]
}
```

- [ ] **Step 4 : Create `packages/tsconfig/service.json`**

Used by NestJS services. Adds decorators support + CommonJS interop for NestJS runtime.

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./base.json",
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "useDefineForClassFields": false,
    "types": ["node"]
  }
}
```

- [ ] **Step 5 : Install and verify workspace wiring**

```bash
pnpm install
```

Expected: resolves `@faro/tsconfig` as a local workspace; no errors.

- [ ] **Step 6 : Commit**

```bash
git add packages/tsconfig/
git commit -m "feat(tsconfig): add @faro/tsconfig shared package (base + service)"
```

Expected: 1 commit added.

---

## Task 2 : Shared types package (RFC 7807, events, tenant context)

**Files:**

- Create: `packages/shared-types/package.json`
- Create: `packages/shared-types/tsconfig.json`
- Create: `packages/shared-types/src/index.ts`
- Create: `packages/shared-types/src/problem-details.ts`
- Create: `packages/shared-types/src/event-envelope.ts`
- Create: `packages/shared-types/src/tenant-context.ts`
- Create: `packages/shared-types/test/problem-details.spec.ts`
- Create: `packages/shared-types/jest.config.ts`

- [ ] **Step 1 : Create `packages/shared-types/package.json`**

```json
{
  "name": "@faro/shared-types",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc --noEmit -p tsconfig.json",
    "test": "jest",
    "test:unit": "jest",
    "lint": "eslint src test --max-warnings=0",
    "clean": "rm -rf dist coverage .turbo"
  },
  "devDependencies": {
    "@faro/tsconfig": "workspace:*",
    "@types/jest": "29.5.13",
    "@types/node": "22.7.5",
    "jest": "29.7.0",
    "ts-jest": "29.2.5",
    "typescript": "5.5.4"
  }
}
```

- [ ] **Step 2 : Create `packages/shared-types/tsconfig.json`**

```json
{
  "extends": "@faro/tsconfig/base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "test"]
}
```

- [ ] **Step 3 : Create `packages/shared-types/jest.config.ts`**

```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: {
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
        },
      },
    ],
  },
  testMatch: ['<rootDir>/test/**/*.spec.ts'],
  collectCoverageFrom: ['src/**/*.ts'],
  coverageDirectory: 'coverage',
};

export default config;
```

- [ ] **Step 4 : Write failing test for RFC 7807 Problem (TDD)**

Create `packages/shared-types/test/problem-details.spec.ts`:

```typescript
import { Problem, isProblem, createProblem } from '../src/problem-details.js';

describe('ProblemDetails (RFC 7807)', () => {
  it('isProblem returns true for valid Problem object', () => {
    const p: Problem = {
      type: 'https://example.com/errors/out-of-stock',
      title: 'Out of stock',
      status: 409,
      detail: 'Only 2 items left',
      instance: '/orders/12345',
    };
    expect(isProblem(p)).toBe(true);
  });

  it('isProblem returns false for objects missing required fields', () => {
    expect(isProblem({ title: 'missing status' })).toBe(false);
    expect(isProblem({ status: 500 })).toBe(false);
    expect(isProblem(null)).toBe(false);
    expect(isProblem('not an object')).toBe(false);
  });

  it('createProblem produces a valid Problem with defaults', () => {
    const p = createProblem({
      title: 'Internal Server Error',
      status: 500,
    });
    expect(p.type).toBe('about:blank');
    expect(p.title).toBe('Internal Server Error');
    expect(p.status).toBe(500);
    expect(isProblem(p)).toBe(true);
  });

  it('createProblem preserves optional fields', () => {
    const p = createProblem({
      type: 'https://faroschool.app/errors/not-found',
      title: 'Not found',
      status: 404,
      detail: 'Resource X does not exist',
      instance: '/api/x/1',
      traceId: 'abc123',
    });
    expect(p.detail).toBe('Resource X does not exist');
    expect(p.traceId).toBe('abc123');
  });
});
```

- [ ] **Step 5 : Run test to verify it fails**

```bash
cd packages/shared-types
pnpm test
```

Expected: FAIL — module `../src/problem-details.js` not found.

- [ ] **Step 6 : Implement `packages/shared-types/src/problem-details.ts`**

```typescript
/**
 * RFC 7807 Problem Details for HTTP APIs.
 * https://datatracker.ietf.org/doc/html/rfc7807
 */
export interface Problem {
  /** URI reference identifying the problem type. "about:blank" if none. */
  readonly type: string;
  /** Short human-readable summary. */
  readonly title: string;
  /** HTTP status code. */
  readonly status: number;
  /** Human-readable explanation specific to this occurrence. */
  readonly detail?: string;
  /** URI reference identifying the specific occurrence. */
  readonly instance?: string;
  /** OpenTelemetry trace ID for cross-service correlation (Faro extension). */
  readonly traceId?: string;
  /** Structured field-level errors (Faro extension, optional). */
  readonly errors?: ReadonlyArray<{ readonly field: string; readonly message: string }>;
}

export interface CreateProblemInput {
  readonly type?: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly traceId?: string;
  readonly errors?: ReadonlyArray<{ readonly field: string; readonly message: string }>;
}

export function createProblem(input: CreateProblemInput): Problem {
  const problem: Problem = {
    type: input.type ?? 'about:blank',
    title: input.title,
    status: input.status,
    ...(input.detail !== undefined && { detail: input.detail }),
    ...(input.instance !== undefined && { instance: input.instance }),
    ...(input.traceId !== undefined && { traceId: input.traceId }),
    ...(input.errors !== undefined && { errors: input.errors }),
  };
  return problem;
}

export function isProblem(value: unknown): value is Problem {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.type === 'string' && typeof v.title === 'string' && typeof v.status === 'number';
}
```

- [ ] **Step 7 : Create `packages/shared-types/src/event-envelope.ts`**

```typescript
/**
 * Standard envelope for all NATS events published across Faro School.
 * Every domain event is wrapped in this envelope by the outbox relayer.
 */
export interface EventEnvelope<TPayload = unknown> {
  /** ULID or UUID, unique per event. */
  readonly eventId: string;
  /** Event type: `grade.recorded`, `tenant.provisioned`, etc. */
  readonly eventType: string;
  /** Schema version of payload (semver major). Consumers are expected to handle multiple versions. */
  readonly version: number;
  /** ISO 8601 timestamp when event was created. */
  readonly occurredAt: string;
  /** Tenant ID — never null for cell-scoped events. */
  readonly tenantId: string;
  /** OpenTelemetry trace context for distributed tracing propagation. */
  readonly traceparent?: string;
  /** Aggregate ID that produced the event (e.g., student ID, grade ID). */
  readonly aggregateId: string;
  /** Monotonic sequence within the aggregate — enables idempotent projections. */
  readonly sequence: number;
  /** Event-specific payload. */
  readonly payload: TPayload;
}
```

- [ ] **Step 8 : Create `packages/shared-types/src/tenant-context.ts`**

```typescript
/**
 * Per-request tenant context extracted from the JWT.
 * Injected into `request.tenantContext` by TenantGuard and set as
 * PostgreSQL session variable `app.tenant_id` for RLS enforcement.
 */
export interface TenantContext {
  readonly tenantId: string;
  readonly cellId: string;
  readonly userId: string;
  readonly roles: ReadonlyArray<string>;
}

/** Minimal identifier type for tenant references. UUID v4. */
export type TenantId = string & { readonly __brand: 'TenantId' };

export function asTenantId(value: string): TenantId {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new Error(`Invalid TenantId: expected UUID, got "${value}"`);
  }
  return value as TenantId;
}
```

- [ ] **Step 9 : Create `packages/shared-types/src/index.ts`**

```typescript
export * from './problem-details.js';
export * from './event-envelope.js';
export * from './tenant-context.js';
```

- [ ] **Step 10 : Install deps and run tests**

```bash
cd /home/fojerole/APPset
pnpm install
cd packages/shared-types
pnpm test
pnpm typecheck
```

Expected: all tests pass (4 tests), typecheck passes.

- [ ] **Step 11 : Build package**

```bash
pnpm build
ls dist/
```

Expected: `dist/` contains `index.js`, `index.d.ts`, and sibling files.

- [ ] **Step 12 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/shared-types/ pnpm-lock.yaml
git commit -m "feat(shared-types): add RFC 7807 Problem, EventEnvelope, TenantContext"
```

---

## Task 3 : service-kit package scaffold

**Files:**

- Create: `packages/service-kit/package.json`
- Create: `packages/service-kit/tsconfig.json`
- Create: `packages/service-kit/jest.config.ts`
- Create: `packages/service-kit/src/index.ts` (empty exports initially)

- [ ] **Step 1 : Create `packages/service-kit/package.json`**

```json
{
  "name": "@faro/service-kit",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc --noEmit -p tsconfig.json",
    "test": "jest",
    "test:unit": "jest",
    "lint": "eslint src test --max-warnings=0",
    "clean": "rm -rf dist coverage .turbo"
  },
  "dependencies": {
    "@faro/shared-types": "workspace:*",
    "@nestjs/common": "11.0.6",
    "@nestjs/core": "11.0.6",
    "@nestjs/config": "3.3.0",
    "@nestjs/terminus": "11.0.0",
    "@opentelemetry/api": "1.9.0",
    "@opentelemetry/auto-instrumentations-node": "0.52.1",
    "@opentelemetry/exporter-trace-otlp-http": "0.54.2",
    "@opentelemetry/sdk-node": "0.54.2",
    "@opentelemetry/semantic-conventions": "1.27.0",
    "nestjs-pino": "4.1.0",
    "pino": "9.5.0",
    "pino-http": "10.3.0",
    "reflect-metadata": "0.2.2",
    "rxjs": "7.8.1",
    "zod": "3.23.8"
  },
  "devDependencies": {
    "@faro/tsconfig": "workspace:*",
    "@types/jest": "29.5.13",
    "@types/node": "22.7.5",
    "jest": "29.7.0",
    "ts-jest": "29.2.5",
    "typescript": "5.5.4"
  }
}
```

- [ ] **Step 2 : Create `packages/service-kit/tsconfig.json`**

```json
{
  "extends": "@faro/tsconfig/service.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "test"]
}
```

- [ ] **Step 3 : Create `packages/service-kit/jest.config.ts`**

```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: {
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
        },
      },
    ],
  },
  testMatch: ['<rootDir>/test/**/*.spec.ts'],
  setupFiles: ['reflect-metadata'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.module.ts', '!src/index.ts'],
  coverageDirectory: 'coverage',
};

export default config;
```

- [ ] **Step 4 : Create `packages/service-kit/src/index.ts` (initially empty exports)**

```typescript
// Public API of @faro/service-kit — populated by subsequent tasks.
export {};
```

- [ ] **Step 5 : Install deps**

```bash
cd /home/fojerole/APPset
pnpm install
```

Expected: all deps resolve; `@nestjs/*`, `pino`, `zod`, `@opentelemetry/*` added to store.

- [ ] **Step 6 : Typecheck (should pass even with empty src)**

```bash
cd packages/service-kit
pnpm typecheck
```

Expected: exit 0.

- [ ] **Step 7 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/service-kit/ pnpm-lock.yaml
git commit -m "chore(service-kit): scaffold package with NestJS 11, Pino, Zod, OTel deps"
```

---

## Task 4 : Config module (Zod schema + NestJS ConfigModule wrapper)

**Files:**

- Create: `packages/service-kit/src/config/config.schema.ts`
- Create: `packages/service-kit/src/config/config.module.ts`
- Create: `packages/service-kit/test/config.schema.spec.ts`
- Modify: `packages/service-kit/src/index.ts`

- [ ] **Step 1 : Write failing test (TDD)**

Create `packages/service-kit/test/config.schema.spec.ts`:

```typescript
import { buildServiceConfigSchema, parseServiceConfig } from '../src/config/config.schema.js';

describe('Service config schema', () => {
  it('accepts a minimal valid config', () => {
    const input = {
      NODE_ENV: 'production',
      SERVICE_NAME: 'grades-svc',
      SERVICE_PORT: '3001',
      LOG_LEVEL: 'info',
    };
    const config = parseServiceConfig(buildServiceConfigSchema(), input);
    expect(config.NODE_ENV).toBe('production');
    expect(config.SERVICE_NAME).toBe('grades-svc');
    expect(config.SERVICE_PORT).toBe(3001);
    expect(config.LOG_LEVEL).toBe('info');
  });

  it('rejects invalid NODE_ENV', () => {
    expect(() =>
      parseServiceConfig(buildServiceConfigSchema(), {
        NODE_ENV: 'bogus',
        SERVICE_NAME: 'x',
        SERVICE_PORT: '3000',
      }),
    ).toThrow(/NODE_ENV/);
  });

  it('rejects non-numeric SERVICE_PORT', () => {
    expect(() =>
      parseServiceConfig(buildServiceConfigSchema(), {
        NODE_ENV: 'production',
        SERVICE_NAME: 'x',
        SERVICE_PORT: 'not-a-port',
      }),
    ).toThrow(/SERVICE_PORT/);
  });

  it('rejects missing SERVICE_NAME', () => {
    expect(() =>
      parseServiceConfig(buildServiceConfigSchema(), {
        NODE_ENV: 'development',
        SERVICE_PORT: '3000',
      }),
    ).toThrow(/SERVICE_NAME/);
  });

  it('extension schema adds custom fields', () => {
    const schema = buildServiceConfigSchema({
      DATABASE_URL: (z) => z.string().url(),
    });
    const config = parseServiceConfig(schema, {
      NODE_ENV: 'development',
      SERVICE_NAME: 'x',
      SERVICE_PORT: '3000',
      DATABASE_URL: 'postgres://localhost/x',
    });
    expect(config.DATABASE_URL).toBe('postgres://localhost/x');
  });
});
```

- [ ] **Step 2 : Run test to verify it fails**

```bash
cd /home/fojerole/APPset/packages/service-kit
pnpm test
```

Expected: FAIL — `../src/config/config.schema.js` not found.

- [ ] **Step 3 : Implement `packages/service-kit/src/config/config.schema.ts`**

```typescript
import { z } from 'zod';

/**
 * Base config fields required by every Faro service. Extended per service
 * via `buildServiceConfigSchema(extensions)`.
 */
const baseShape = {
  NODE_ENV: z.enum(['development', 'test', 'production']),
  SERVICE_NAME: z.string().min(1),
  SERVICE_PORT: z.coerce.number().int().positive().max(65535),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url().optional(),
} as const;

export type ServiceConfigExtensions = Record<string, (zod: typeof z) => z.ZodTypeAny>;

export function buildServiceConfigSchema(extensions: ServiceConfigExtensions = {}) {
  const extensionShape = Object.fromEntries(
    Object.entries(extensions).map(([key, factory]) => [key, factory(z)]),
  );
  return z.object({ ...baseShape, ...extensionShape });
}

export function parseServiceConfig<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  input: Record<string, unknown>,
): z.infer<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const message = result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
    throw new Error(`Service config validation failed: ${message}`);
  }
  return result.data as z.infer<TSchema>;
}

export type BaseServiceConfig = z.infer<ReturnType<typeof buildServiceConfigSchema>>;
```

- [ ] **Step 4 : Run tests — should pass**

```bash
pnpm test
```

Expected: 5 tests pass.

- [ ] **Step 5 : Create `packages/service-kit/src/config/config.module.ts`**

```typescript
import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule, ConfigService } from '@nestjs/config';
import type { z } from 'zod';
import { parseServiceConfig } from './config.schema.js';

export const SERVICE_CONFIG = Symbol('SERVICE_CONFIG');

export interface ServiceConfigModuleOptions<TSchema extends z.ZodTypeAny> {
  schema: TSchema;
}

@Global()
@Module({})
export class ServiceConfigModule {
  static forRoot<TSchema extends z.ZodTypeAny>(
    options: ServiceConfigModuleOptions<TSchema>,
  ): DynamicModule {
    return {
      module: ServiceConfigModule,
      imports: [
        NestConfigModule.forRoot({
          isGlobal: true,
          validate: (env) => parseServiceConfig(options.schema, env),
        }),
      ],
      providers: [
        {
          provide: SERVICE_CONFIG,
          useFactory: (cfg: ConfigService) => cfg['internalConfig'] ?? cfg,
          inject: [ConfigService],
        },
      ],
      exports: [NestConfigModule, SERVICE_CONFIG],
    };
  }
}
```

- [ ] **Step 6 : Update `packages/service-kit/src/index.ts`**

```typescript
export {
  buildServiceConfigSchema,
  parseServiceConfig,
  type BaseServiceConfig,
  type ServiceConfigExtensions,
} from './config/config.schema.js';
export { ServiceConfigModule, SERVICE_CONFIG } from './config/config.module.js';
```

- [ ] **Step 7 : Typecheck and test**

```bash
pnpm typecheck && pnpm test
```

Expected: both pass.

- [ ] **Step 8 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/service-kit/
git commit -m "feat(service-kit): add ServiceConfigModule with Zod validation"
```

---

## Task 5 : Logger module (Pino + NestJS)

**Files:**

- Create: `packages/service-kit/src/logger/logger.module.ts`
- Modify: `packages/service-kit/src/index.ts`

- [ ] **Step 1 : Create `packages/service-kit/src/logger/logger.module.ts`**

```typescript
import { DynamicModule, Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';

export interface ServiceLoggerOptions {
  serviceName: string;
  logLevel: string;
  pretty: boolean;
}

@Module({})
export class ServiceLoggerModule {
  static forRoot(options: ServiceLoggerOptions): DynamicModule {
    return {
      module: ServiceLoggerModule,
      imports: [
        PinoLoggerModule.forRoot({
          pinoHttp: {
            level: options.logLevel,
            base: { service: options.serviceName },
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'req.headers["x-api-key"]',
                '*.password',
                '*.token',
                '*.secret',
              ],
              censor: '***',
            },
            transport: options.pretty
              ? {
                  target: 'pino-pretty',
                  options: { singleLine: true, colorize: true },
                }
              : undefined,
            customProps: (req) => {
              const maybe = (req as { tenantContext?: { tenantId?: string } }).tenantContext;
              return maybe?.tenantId !== undefined ? { tenantId: maybe.tenantId } : {};
            },
          },
        }),
      ],
      exports: [PinoLoggerModule],
    };
  }
}
```

- [ ] **Step 2 : Update `packages/service-kit/src/index.ts` (append)**

Append to existing `index.ts`:

```typescript
export { ServiceLoggerModule, type ServiceLoggerOptions } from './logger/logger.module.js';
```

Final `index.ts` content:

```typescript
export {
  buildServiceConfigSchema,
  parseServiceConfig,
  type BaseServiceConfig,
  type ServiceConfigExtensions,
} from './config/config.schema.js';
export { ServiceConfigModule, SERVICE_CONFIG } from './config/config.module.js';
export { ServiceLoggerModule, type ServiceLoggerOptions } from './logger/logger.module.js';
```

- [ ] **Step 3 : Add `pino-pretty` to devDependencies**

Edit `packages/service-kit/package.json`, add to `devDependencies`:

```json
"pino-pretty": "11.3.0"
```

- [ ] **Step 4 : Install**

```bash
cd /home/fojerole/APPset
pnpm install
```

- [ ] **Step 5 : Typecheck**

```bash
cd packages/service-kit
pnpm typecheck
```

Expected: exit 0.

- [ ] **Step 6 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/service-kit/ pnpm-lock.yaml
git commit -m "feat(service-kit): add ServiceLoggerModule (Pino + pretty dev mode)"
```

---

## Task 6 : Error filter (RFC 7807 Problem Details)

**Files:**

- Create: `packages/service-kit/src/errors/problem-from-error.ts`
- Create: `packages/service-kit/src/errors/global-exception.filter.ts`
- Create: `packages/service-kit/test/problem-from-error.spec.ts`
- Modify: `packages/service-kit/src/index.ts`

- [ ] **Step 1 : Write failing test**

Create `packages/service-kit/test/problem-from-error.spec.ts`:

```typescript
import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { problemFromError } from '../src/errors/problem-from-error.js';

describe('problemFromError', () => {
  it('maps NotFoundException to 404 Problem', () => {
    const p = problemFromError(new NotFoundException('Student not found'), {
      instance: '/api/students/1',
      traceId: 'abc',
    });
    expect(p.status).toBe(404);
    expect(p.title).toBe('Not Found');
    expect(p.detail).toBe('Student not found');
    expect(p.instance).toBe('/api/students/1');
    expect(p.traceId).toBe('abc');
  });

  it('maps BadRequestException with validation array to errors field', () => {
    const exc = new BadRequestException({
      message: ['age must be positive', 'name must be a string'],
      error: 'Bad Request',
      statusCode: 400,
    });
    const p = problemFromError(exc, { instance: '/x' });
    expect(p.status).toBe(400);
    expect(p.title).toBe('Bad Request');
    expect(p.errors).toEqual([
      { field: '_', message: 'age must be positive' },
      { field: '_', message: 'name must be a string' },
    ]);
  });

  it('maps unknown Error to 500 Problem', () => {
    const err = new Error('kaboom');
    const p = problemFromError(err, {});
    expect(p.status).toBe(500);
    expect(p.title).toBe('Internal Server Error');
    expect(p.detail).toBe('kaboom');
  });

  it('custom HttpException keeps its status', () => {
    class Teapot extends HttpException {
      constructor() {
        super({ message: 'I am a teapot', error: 'Teapot' }, 418);
      }
    }
    const p = problemFromError(new Teapot(), {});
    expect(p.status).toBe(418);
    expect(p.title).toBe('Teapot');
    expect(p.detail).toBe('I am a teapot');
  });
});
```

- [ ] **Step 2 : Run test — fails**

```bash
cd packages/service-kit
pnpm test
```

Expected: FAIL.

- [ ] **Step 3 : Implement `packages/service-kit/src/errors/problem-from-error.ts`**

```typescript
import { HttpException } from '@nestjs/common';
import type { Problem } from '@faro/shared-types';
import { createProblem } from '@faro/shared-types';

export interface ProblemContext {
  readonly instance?: string;
  readonly traceId?: string;
}

interface HttpExceptionBody {
  readonly message?: string | string[];
  readonly error?: string;
  readonly statusCode?: number;
}

function extractMessage(body: unknown): {
  title: string;
  detail?: string;
  errors?: Problem['errors'];
} {
  if (typeof body === 'string') {
    return { title: body };
  }
  if (body !== null && typeof body === 'object') {
    const b = body as HttpExceptionBody;
    const title = b.error ?? 'Error';
    if (Array.isArray(b.message)) {
      return {
        title,
        errors: b.message.map((m) => ({ field: '_', message: m })),
      };
    }
    if (typeof b.message === 'string') {
      return { title, detail: b.message };
    }
    return { title };
  }
  return { title: 'Error' };
}

export function problemFromError(error: unknown, ctx: ProblemContext): Problem {
  if (error instanceof HttpException) {
    const status = error.getStatus();
    const body = error.getResponse();
    const { title, detail, errors } = extractMessage(body);
    return createProblem({
      title,
      status,
      ...(detail !== undefined && { detail }),
      ...(errors !== undefined && { errors }),
      ...(ctx.instance !== undefined && { instance: ctx.instance }),
      ...(ctx.traceId !== undefined && { traceId: ctx.traceId }),
    });
  }
  const detail = error instanceof Error ? error.message : String(error);
  return createProblem({
    title: 'Internal Server Error',
    status: 500,
    detail,
    ...(ctx.instance !== undefined && { instance: ctx.instance }),
    ...(ctx.traceId !== undefined && { traceId: ctx.traceId }),
  });
}
```

- [ ] **Step 4 : Create `packages/service-kit/src/errors/global-exception.filter.ts`**

```typescript
import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { trace } from '@opentelemetry/api';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { problemFromError } from './problem-from-error.js';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();
    const traceId = trace.getActiveSpan()?.spanContext().traceId;

    const problem = problemFromError(error, {
      instance: request.url,
      ...(traceId !== undefined && { traceId }),
    });

    if (problem.status >= 500) {
      this.logger.error({ err: error, problem }, 'Unhandled error');
    }

    void response.status(problem.status).type('application/problem+json').send(problem);
  }
}
```

- [ ] **Step 5 : Update `packages/service-kit/src/index.ts` (append)**

```typescript
export { problemFromError, type ProblemContext } from './errors/problem-from-error.js';
export { GlobalExceptionFilter } from './errors/global-exception.filter.js';
```

- [ ] **Step 6 : Add `fastify` to peerDependencies / dependencies**

Edit `packages/service-kit/package.json`, add to `dependencies`:

```json
"fastify": "5.1.0",
"@nestjs/platform-fastify": "11.0.6"
```

- [ ] **Step 7 : Install, test, typecheck**

```bash
cd /home/fojerole/APPset && pnpm install
cd packages/service-kit
pnpm test
pnpm typecheck
```

Expected: all tests pass (4 + 5 = 9 total), typecheck passes.

- [ ] **Step 8 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/service-kit/ pnpm-lock.yaml
git commit -m "feat(service-kit): add RFC 7807 GlobalExceptionFilter with OTel trace_id"
```

---

## Task 7 : Health module (liveness + readiness)

**Files:**

- Create: `packages/service-kit/src/health/health.module.ts`
- Modify: `packages/service-kit/src/index.ts`

- [ ] **Step 1 : Create `packages/service-kit/src/health/health.module.ts`**

```typescript
import { Controller, Get, Module } from '@nestjs/common';
import { HealthCheck, HealthCheckService, TerminusModule } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthCheckService) {}

  @Get('liveness')
  @HealthCheck()
  liveness() {
    // Liveness = the process is running. No external checks.
    return this.health.check([]);
  }

  @Get('readiness')
  @HealthCheck()
  readiness() {
    // Readiness = the service can accept traffic.
    // Concrete dependency indicators (DB, NATS, Redis) are registered
    // in each service's own HealthModule.forRoot(indicators).
    return this.health.check([]);
  }
}

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  exports: [TerminusModule],
})
export class ServiceHealthModule {}
```

- [ ] **Step 2 : Update `packages/service-kit/src/index.ts` (append)**

```typescript
export { ServiceHealthModule, HealthController } from './health/health.module.js';
```

- [ ] **Step 3 : Typecheck**

```bash
cd packages/service-kit
pnpm typecheck
```

Expected: exit 0.

- [ ] **Step 4 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/service-kit/
git commit -m "feat(service-kit): add ServiceHealthModule with /health/liveness and /readiness"
```

---

## Task 8 : OpenTelemetry bootstrap

**Files:**

- Create: `packages/service-kit/src/observability/otel.bootstrap.ts`
- Modify: `packages/service-kit/src/index.ts`

- [ ] **Step 1 : Create `packages/service-kit/src/observability/otel.bootstrap.ts`**

```typescript
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import { resourceFromAttributes } from '@opentelemetry/resources';

export interface OtelBootstrapOptions {
  serviceName: string;
  serviceVersion: string;
  otlpEndpoint?: string;
}

/**
 * Bootstrap OpenTelemetry Node SDK. MUST be called before any other imports
 * that need instrumentation (typically in a separate `otel.ts` imported first
 * in `main.ts` via `import './otel.js'`).
 */
export function bootstrapOtel(options: OtelBootstrapOptions): NodeSDK {
  const exporter = options.otlpEndpoint
    ? new OTLPTraceExporter({ url: `${options.otlpEndpoint}/v1/traces` })
    : undefined;

  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: options.serviceName,
      [ATTR_SERVICE_VERSION]: options.serviceVersion,
    }),
    ...(exporter !== undefined && { traceExporter: exporter }),
    instrumentations: [
      getNodeAutoInstrumentations({
        // fs instrumentation is noisy and low-value for services
        '@opentelemetry/instrumentation-fs': { enabled: false },
      }),
    ],
  });

  sdk.start();

  process.on('SIGTERM', () => {
    void sdk.shutdown().catch((err: unknown) => console.error('Error shutting down OTel SDK', err));
  });

  return sdk;
}
```

- [ ] **Step 2 : Add OTel resources package to dependencies**

Edit `packages/service-kit/package.json`, add to `dependencies`:

```json
"@opentelemetry/resources": "1.27.0"
```

- [ ] **Step 3 : Update `packages/service-kit/src/index.ts` (append)**

```typescript
export { bootstrapOtel, type OtelBootstrapOptions } from './observability/otel.bootstrap.js';
```

- [ ] **Step 4 : Install and typecheck**

```bash
cd /home/fojerole/APPset && pnpm install
cd packages/service-kit
pnpm typecheck
```

Expected: exit 0.

- [ ] **Step 5 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/service-kit/ pnpm-lock.yaml
git commit -m "feat(service-kit): add OpenTelemetry bootstrap (OTLP exporter, auto-instrumentation)"
```

---

## Task 9 : Guards skeleton (AuthGuard + TenantGuard)

**Files:**

- Create: `packages/service-kit/src/guards/auth.guard.ts`
- Create: `packages/service-kit/src/guards/tenant.guard.ts`
- Create: `packages/service-kit/test/tenant.guard.spec.ts`
- Modify: `packages/service-kit/src/index.ts`

- [ ] **Step 1 : Write failing test for TenantGuard**

Create `packages/service-kit/test/tenant.guard.spec.ts`:

```typescript
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { TenantGuard } from '../src/guards/tenant.guard.js';

function makeContext(req: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
      getNext: () => ({}),
    }),
  } as ExecutionContext;
}

describe('TenantGuard', () => {
  let guard: TenantGuard;

  beforeEach(() => {
    guard = new TenantGuard();
  });

  it('allows request when tenantContext is present on request', () => {
    const req = {
      tenantContext: {
        tenantId: '00000000-0000-4000-8000-000000000000',
        cellId: 'cell-1',
        userId: 'u1',
        roles: ['teacher'],
      },
    };
    expect(guard.canActivate(makeContext(req))).toBe(true);
  });

  it('throws when tenantContext is missing', () => {
    const req = {};
    expect(() => guard.canActivate(makeContext(req))).toThrow(UnauthorizedException);
  });

  it('throws when tenantContext.tenantId is malformed', () => {
    const req = {
      tenantContext: { tenantId: 'not-a-uuid', cellId: '', userId: '', roles: [] },
    };
    expect(() => guard.canActivate(makeContext(req))).toThrow(UnauthorizedException);
  });
});
```

- [ ] **Step 2 : Run — should fail**

```bash
cd packages/service-kit
pnpm test
```

Expected: FAIL.

- [ ] **Step 3 : Implement `packages/service-kit/src/guards/tenant.guard.ts`**

```typescript
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { TenantContext } from '@faro/shared-types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ tenantContext?: TenantContext }>();
    const ctx = req.tenantContext;
    if (ctx === undefined) {
      throw new UnauthorizedException('Missing tenant context');
    }
    if (!UUID_RE.test(ctx.tenantId)) {
      throw new UnauthorizedException('Invalid tenant_id');
    }
    return true;
  }
}
```

- [ ] **Step 4 : Implement `packages/service-kit/src/guards/auth.guard.ts`**

Skeleton — real JWT verification comes in Plan 4 (identity-svc). This guard is a seam services can override per Plan 3+.

```typescript
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

/**
 * AuthGuard skeleton. Plan 4 (identity-svc) will provide the concrete
 * implementation that verifies JWTs against JWKS. For now, this guard
 * rejects requests without a Bearer token header and attaches a placeholder
 * `user` to the request for downstream guards/controllers.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | undefined>; user?: unknown }>();
    const header = req.headers.authorization;
    if (header === undefined || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }
    // Concrete token verification is wired by the consumer (Plan 4+).
    return true;
  }
}
```

- [ ] **Step 5 : Run tests — should pass**

```bash
pnpm test
```

Expected: 12 tests pass (5 config + 4 errors + 3 guard).

- [ ] **Step 6 : Update `packages/service-kit/src/index.ts` (append)**

```typescript
export { AuthGuard } from './guards/auth.guard.js';
export { TenantGuard } from './guards/tenant.guard.js';
```

Full final `index.ts`:

```typescript
export {
  buildServiceConfigSchema,
  parseServiceConfig,
  type BaseServiceConfig,
  type ServiceConfigExtensions,
} from './config/config.schema.js';
export { ServiceConfigModule, SERVICE_CONFIG } from './config/config.module.js';
export { ServiceLoggerModule, type ServiceLoggerOptions } from './logger/logger.module.js';
export { problemFromError, type ProblemContext } from './errors/problem-from-error.js';
export { GlobalExceptionFilter } from './errors/global-exception.filter.js';
export { ServiceHealthModule, HealthController } from './health/health.module.js';
export { bootstrapOtel, type OtelBootstrapOptions } from './observability/otel.bootstrap.js';
export { AuthGuard } from './guards/auth.guard.js';
export { TenantGuard } from './guards/tenant.guard.js';
```

- [ ] **Step 7 : Typecheck and build**

```bash
pnpm typecheck && pnpm build
ls dist/
```

Expected: `dist/` contains `index.js` + subdirs for each module.

- [ ] **Step 8 : Commit**

```bash
cd /home/fojerole/APPset
git add packages/service-kit/
git commit -m "feat(service-kit): add AuthGuard and TenantGuard skeletons with validation"
```

---

## Task 10 : `services/_template/` scaffold (package.json + tsconfigs + jest)

**Files:**

- Create: `services/_template/package.json`
- Create: `services/_template/tsconfig.json`
- Create: `services/_template/tsconfig.build.json`
- Create: `services/_template/jest.config.ts`
- Create: `services/_template/jest.integration.config.ts`
- Create: `services/_template/.dockerignore`

- [ ] **Step 1 : Create `services/_template/package.json`**

```json
{
  "name": "@faro/_template",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "description": "Reference service demonstrating hexagonal architecture + service-kit. Copy this folder to create a new service.",
  "scripts": {
    "build": "tsc -p tsconfig.build.json",
    "dev": "node --import tsx --watch src/main.ts",
    "start": "node dist/main.js",
    "typecheck": "tsc --noEmit -p tsconfig.json",
    "test": "jest --config jest.config.ts",
    "test:unit": "jest --config jest.config.ts",
    "test:integration": "jest --config jest.integration.config.ts --runInBand",
    "lint": "eslint src test --max-warnings=0",
    "clean": "rm -rf dist coverage .turbo"
  },
  "dependencies": {
    "@faro/service-kit": "workspace:*",
    "@faro/shared-types": "workspace:*",
    "@nestjs/common": "11.0.6",
    "@nestjs/core": "11.0.6",
    "@nestjs/platform-fastify": "11.0.6",
    "fastify": "5.1.0",
    "kysely": "0.27.4",
    "pg": "8.13.1",
    "reflect-metadata": "0.2.2",
    "rxjs": "7.8.1"
  },
  "devDependencies": {
    "@faro/tsconfig": "workspace:*",
    "@testcontainers/postgresql": "10.13.2",
    "@types/jest": "29.5.13",
    "@types/node": "22.7.5",
    "@types/pg": "8.11.10",
    "jest": "29.7.0",
    "testcontainers": "10.13.2",
    "ts-jest": "29.2.5",
    "tsx": "4.19.1",
    "typescript": "5.5.4"
  }
}
```

- [ ] **Step 2 : Create `services/_template/tsconfig.json`** (used by jest + typecheck, includes tests)

```json
{
  "extends": "@faro/tsconfig/service.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "."
  },
  "include": ["src/**/*", "test/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3 : Create `services/_template/tsconfig.build.json`** (used by `pnpm build`, excludes tests)

```json
{
  "extends": "@faro/tsconfig/service.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "test"]
}
```

- [ ] **Step 4 : Create `services/_template/jest.config.ts`** (unit tests)

```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: {
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
        },
      },
    ],
  },
  testMatch: ['<rootDir>/test/unit/**/*.spec.ts'],
  setupFiles: ['reflect-metadata'],
  collectCoverageFrom: ['src/domain/**/*.ts'],
  coverageDirectory: 'coverage/unit',
};

export default config;
```

- [ ] **Step 5 : Create `services/_template/jest.integration.config.ts`** (integration, runs Testcontainers)

```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: {
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
        },
      },
    ],
  },
  testMatch: ['<rootDir>/test/integration/**/*.integration.spec.ts'],
  setupFiles: ['reflect-metadata'],
  testTimeout: 60000, // Testcontainers may take up to 60s to pull + start
  coverageDirectory: 'coverage/integration',
};

export default config;
```

- [ ] **Step 6 : Create `services/_template/.dockerignore`**

```
node_modules
dist
coverage
.turbo
.env
.env.*
!.env.example
README.md
test
tsconfig*.json
jest.config.ts
jest.integration.config.ts
```

- [ ] **Step 7 : Install workspace dependencies**

```bash
cd /home/fojerole/APPset
pnpm install
```

Expected: `@faro/_template` resolves, all deps pinned.

- [ ] **Step 8 : Typecheck (should pass — no source yet, just configs)**

```bash
cd services/_template
pnpm typecheck
```

Expected: error — no input files. That's expected because `src/` is empty. Not blocking — next task adds src files.

- [ ] **Step 9 : Commit**

```bash
cd /home/fojerole/APPset
git add services/_template/ pnpm-lock.yaml
git commit -m "chore(_template): scaffold service template package + jest configs"
```

---

## Task 11 : `_template` main.ts + AppModule using service-kit

**Files:**

- Create: `services/_template/src/main.ts`
- Create: `services/_template/src/app.module.ts`
- Create: `services/_template/src/otel.ts`

- [ ] **Step 1 : Create `services/_template/src/otel.ts`**

This MUST be imported first in `main.ts` so OTel instruments everything else.

```typescript
// OpenTelemetry MUST be initialized before any other imports that need
// instrumentation. This file is imported as the VERY FIRST thing in main.ts.
import { bootstrapOtel } from '@faro/service-kit';

bootstrapOtel({
  serviceName: process.env.SERVICE_NAME ?? '_template',
  serviceVersion: process.env.SERVICE_VERSION ?? '0.0.0',
  ...(process.env.OTEL_EXPORTER_OTLP_ENDPOINT !== undefined && {
    otlpEndpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT,
  }),
});
```

- [ ] **Step 2 : Create `services/_template/src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import {
  GlobalExceptionFilter,
  ServiceConfigModule,
  ServiceHealthModule,
  ServiceLoggerModule,
  buildServiceConfigSchema,
} from '@faro/service-kit';
import { ExampleModule } from './infrastructure/http/example.module.js';

const configSchema = buildServiceConfigSchema({
  DATABASE_URL: (z) => z.string().url(),
});

@Module({
  imports: [
    ServiceConfigModule.forRoot({ schema: configSchema }),
    ServiceLoggerModule.forRoot({
      serviceName: process.env.SERVICE_NAME ?? '_template',
      logLevel: process.env.LOG_LEVEL ?? 'info',
      pretty: process.env.NODE_ENV !== 'production',
    }),
    ServiceHealthModule,
    ExampleModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
```

- [ ] **Step 3 : Create `services/_template/src/main.ts`**

```typescript
import './otel.js'; // MUST be first import
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ trustProxy: true }),
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));

  const port = Number(process.env.SERVICE_PORT ?? 3000);
  await app.listen({ port, host: '0.0.0.0' });
  const logger = app.get(Logger);
  logger.log(`Service listening on :${String(port)}`);
}

bootstrap().catch((err: unknown) => {
  console.error('Fatal bootstrap error', err);
  process.exit(1);
});
```

- [ ] **Step 4 : Typecheck (will fail — `ExampleModule` missing)**

```bash
cd services/_template
pnpm typecheck
```

Expected: error on `import ... ExampleModule` — to be fixed in next tasks.

- [ ] **Step 5 : Commit (WIP allowed — next tasks complete the service)**

Stage only the files from this task:

```bash
cd /home/fojerole/APPset
git add services/_template/src/main.ts services/_template/src/app.module.ts services/_template/src/otel.ts
```

**DO NOT commit yet** — pre-commit hook will fail because typecheck is broken. Instead, let Tasks 12–13 create the missing pieces, then commit everything together in Task 13.

Actually — let's structure differently. Skip the commit here and combine Task 11 + Task 12 into a single commit boundary after Task 12 passes typecheck.

Instead of staging, just leave the files on disk and proceed to Task 12.

---

## Task 12 : `_template` sample domain + unit tests

**Files:**

- Create: `services/_template/src/domain/example.entity.ts`
- Create: `services/_template/test/unit/example.entity.spec.ts`
- Create: `services/_template/src/application/ports/example.repository.ts`
- Create: `services/_template/src/application/commands/create-example.command.ts`
- Create: `services/_template/src/infrastructure/http/example.controller.ts`
- Create: `services/_template/src/infrastructure/http/example.module.ts`

- [ ] **Step 1 : Write failing unit test for `Example` entity (TDD)**

Create `services/_template/test/unit/example.entity.spec.ts`:

```typescript
import { Example } from '../../src/domain/example.entity.js';

describe('Example domain entity', () => {
  it('create produces a valid Example with generated id and timestamp', () => {
    const e = Example.create({ label: 'hello' });
    expect(e.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(e.label).toBe('hello');
    expect(e.createdAt).toBeInstanceOf(Date);
  });

  it('create rejects empty label', () => {
    expect(() => Example.create({ label: '' })).toThrow(/label/);
  });

  it('create rejects label over 100 chars', () => {
    expect(() => Example.create({ label: 'x'.repeat(101) })).toThrow(/label/);
  });

  it('fromPersistence reconstructs an Example from stored fields', () => {
    const now = new Date('2026-04-16T10:00:00Z');
    const e = Example.fromPersistence({
      id: '00000000-0000-4000-8000-000000000000',
      label: 'persisted',
      createdAt: now,
    });
    expect(e.id).toBe('00000000-0000-4000-8000-000000000000');
    expect(e.label).toBe('persisted');
    expect(e.createdAt).toBe(now);
  });
});
```

- [ ] **Step 2 : Run test — fails**

```bash
cd services/_template
pnpm test
```

Expected: FAIL — module `../../src/domain/example.entity.js` not found.

- [ ] **Step 3 : Implement `services/_template/src/domain/example.entity.ts`**

```typescript
import { randomUUID } from 'node:crypto';

export interface ExampleFromPersistence {
  readonly id: string;
  readonly label: string;
  readonly createdAt: Date;
}

export interface ExampleCreateInput {
  readonly label: string;
}

/**
 * Example domain entity — demonstrates:
 * - private constructor (enforce factory use)
 * - factory methods `create()` and `fromPersistence()` (distinguish new vs hydrated)
 * - invariant validation in one place
 * - immutable once constructed
 */
export class Example {
  private constructor(
    public readonly id: string,
    public readonly label: string,
    public readonly createdAt: Date,
  ) {}

  static create(input: ExampleCreateInput): Example {
    if (input.label.length === 0) {
      throw new Error('Example label must not be empty');
    }
    if (input.label.length > 100) {
      throw new Error('Example label must not exceed 100 characters');
    }
    return new Example(randomUUID(), input.label, new Date());
  }

  static fromPersistence(data: ExampleFromPersistence): Example {
    return new Example(data.id, data.label, data.createdAt);
  }
}
```

- [ ] **Step 4 : Run tests — pass**

```bash
pnpm test
```

Expected: 4 tests pass.

- [ ] **Step 5 : Create `services/_template/src/application/ports/example.repository.ts`**

```typescript
import type { Example } from '../../domain/example.entity.js';

/**
 * Port: the application layer depends on this interface, not on a concrete
 * PostgreSQL adapter. `infrastructure/persistence/postgres-example.repository.ts`
 * provides the implementation and is wired in the HTTP module.
 */
export interface IExampleRepository {
  save(example: Example): Promise<void>;
  findById(id: string): Promise<Example | null>;
}

export const EXAMPLE_REPOSITORY = Symbol('EXAMPLE_REPOSITORY');
```

- [ ] **Step 6 : Create `services/_template/src/application/commands/create-example.command.ts`**

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { Example } from '../../domain/example.entity.js';
import { EXAMPLE_REPOSITORY, type IExampleRepository } from '../ports/example.repository.js';

export interface CreateExampleInput {
  readonly label: string;
}

export interface CreateExampleOutput {
  readonly id: string;
  readonly label: string;
  readonly createdAt: Date;
}

@Injectable()
export class CreateExampleCommand {
  constructor(@Inject(EXAMPLE_REPOSITORY) private readonly repository: IExampleRepository) {}

  async execute(input: CreateExampleInput): Promise<CreateExampleOutput> {
    const example = Example.create(input);
    await this.repository.save(example);
    return { id: example.id, label: example.label, createdAt: example.createdAt };
  }
}
```

- [ ] **Step 7 : Create `services/_template/src/infrastructure/http/example.controller.ts`**

```typescript
import { Body, Controller, Post } from '@nestjs/common';
import { CreateExampleCommand } from '../../application/commands/create-example.command.js';

interface CreateExampleRequestBody {
  label: string;
}

@Controller('examples')
export class ExampleController {
  constructor(private readonly createExample: CreateExampleCommand) {}

  @Post()
  async create(@Body() body: CreateExampleRequestBody) {
    const result = await this.createExample.execute({ label: body.label });
    return {
      id: result.id,
      label: result.label,
      createdAt: result.createdAt.toISOString(),
    };
  }
}
```

- [ ] **Step 8 : Create `services/_template/src/infrastructure/http/example.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { CreateExampleCommand } from '../../application/commands/create-example.command.js';
import { EXAMPLE_REPOSITORY } from '../../application/ports/example.repository.js';
import { PostgresExampleRepository } from '../persistence/postgres-example.repository.js';
import { ExampleController } from './example.controller.js';

@Module({
  controllers: [ExampleController],
  providers: [
    CreateExampleCommand,
    {
      provide: EXAMPLE_REPOSITORY,
      useClass: PostgresExampleRepository,
    },
  ],
})
export class ExampleModule {}
```

- [ ] **Step 9 : Typecheck (will still fail — `PostgresExampleRepository` missing)**

```bash
pnpm typecheck
```

Expected: error — module `../persistence/postgres-example.repository.js` missing. Next task fixes this.

- [ ] **Step 10 : Continue to Task 13 without committing yet.**

---

## Task 13 : `_template` PostgreSQL adapter + integration test (Testcontainers)

**Files:**

- Create: `services/_template/src/infrastructure/persistence/postgres-example.repository.ts`
- Create: `services/_template/test/integration/postgres-example.repository.integration.spec.ts`

- [ ] **Step 1 : Write failing integration test (TDD)**

Create `services/_template/test/integration/postgres-example.repository.integration.spec.ts`:

```typescript
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import { Example } from '../../src/domain/example.entity.js';
import {
  PostgresExampleRepository,
  type ExampleSchema,
} from '../../src/infrastructure/persistence/postgres-example.repository.js';

interface Schema {
  examples: ExampleSchema;
}

describe('PostgresExampleRepository (integration)', () => {
  let container: StartedPostgreSqlContainer;
  let db: Kysely<Schema>;
  let repo: PostgresExampleRepository;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16.4-alpine').start();
    db = new Kysely<Schema>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString: container.getConnectionUri() }),
      }),
    });
    await sql`
      CREATE TABLE examples (
        id UUID PRIMARY KEY,
        label TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL
      )
    `.execute(db);
    repo = new PostgresExampleRepository(db);
  }, 60000);

  afterAll(async () => {
    await db.destroy();
    await container.stop();
  }, 30000);

  it('saves and retrieves an Example by id', async () => {
    const e = Example.create({ label: 'integration-test' });
    await repo.save(e);

    const loaded = await repo.findById(e.id);
    expect(loaded).not.toBeNull();
    expect(loaded!.id).toBe(e.id);
    expect(loaded!.label).toBe('integration-test');
    expect(loaded!.createdAt.toISOString()).toBe(e.createdAt.toISOString());
  });

  it('findById returns null for unknown id', async () => {
    const loaded = await repo.findById('00000000-0000-4000-8000-ffffffffffff');
    expect(loaded).toBeNull();
  });
});
```

- [ ] **Step 2 : Run integration test — should fail (repository not implemented)**

```bash
cd services/_template
pnpm test:integration
```

Expected: FAIL — repository module missing OR test fails to start.

- [ ] **Step 3 : Implement `services/_template/src/infrastructure/persistence/postgres-example.repository.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { Kysely } from 'kysely';
import { Example } from '../../domain/example.entity.js';
import type { IExampleRepository } from '../../application/ports/example.repository.js';

export interface ExampleSchema {
  id: string;
  label: string;
  created_at: Date;
}

interface Database {
  examples: ExampleSchema;
}

@Injectable()
export class PostgresExampleRepository implements IExampleRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(example: Example): Promise<void> {
    await this.db
      .insertInto('examples')
      .values({
        id: example.id,
        label: example.label,
        created_at: example.createdAt,
      })
      .execute();
  }

  async findById(id: string): Promise<Example | null> {
    const row = await this.db
      .selectFrom('examples')
      .select(['id', 'label', 'created_at'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (row === undefined) return null;
    return Example.fromPersistence({
      id: row.id,
      label: row.label,
      createdAt: row.created_at,
    });
  }
}
```

- [ ] **Step 4 : Typecheck and unit test**

```bash
pnpm typecheck
pnpm test
```

Expected: typecheck passes, 4 unit tests pass.

- [ ] **Step 5 : Run integration test**

```bash
pnpm test:integration
```

Expected: 2 integration tests pass (takes ~30-60s on first run for image pull).

**Known issues:**

- If Docker daemon is not running, test will hang on container start. Stop, start Docker Desktop, retry.
- First run downloads `postgres:16.4-alpine` (~250MB).

- [ ] **Step 6 : Build**

```bash
pnpm build
ls dist/
```

Expected: `dist/main.js` exists.

- [ ] **Step 7 : Smoke-run the service locally (optional sanity check)**

Start the local Docker Compose stack first if not running:

```bash
cd /home/fojerole/APPset
docker compose up -d postgres
```

Then run the service:

```bash
cd services/_template
SERVICE_NAME=_template \
SERVICE_PORT=3099 \
NODE_ENV=development \
DATABASE_URL=postgres://faro_dev:faro_dev_password@localhost:5432/faro_dev \
node dist/main.js &
sleep 3
curl -s http://localhost:3099/health/liveness | head -5
```

Expected: JSON with `"status": "ok"` from Terminus.

Kill the service:

```bash
kill %1
```

- [ ] **Step 8 : Commit all template files together**

This single commit captures Tasks 11, 12, 13:

```bash
cd /home/fojerole/APPset
git add services/_template/
git commit -m "$(cat <<'EOF'
feat(_template): reference service with hexagonal architecture

- src/otel.ts: bootstraps OpenTelemetry before any instrumented imports
- src/main.ts: NestJS + Fastify bootstrap with Pino logger
- src/app.module.ts: composes service-kit modules (Config, Logger, Health)
  and registers GlobalExceptionFilter
- src/domain/example.entity.ts: factory-constructed entity with invariants
- src/application/ports/example.repository.ts: port interface + DI token
- src/application/commands/create-example.command.ts: use case
- src/infrastructure/persistence/postgres-example.repository.ts: Kysely adapter
- src/infrastructure/http/example.controller.ts + .module.ts: HTTP adapter
- test/unit/example.entity.spec.ts: 4 unit tests (domain invariants)
- test/integration/postgres-example.repository.integration.spec.ts:
  2 integration tests with Testcontainers Postgres 16.4
EOF
)"
```

---

## Task 14 : `_template` Dockerfile + README

**Files:**

- Create: `services/_template/Dockerfile`
- Create: `services/_template/README.md`

- [ ] **Step 1 : Create `services/_template/Dockerfile`**

Multi-stage build: deps → build → runtime.

```dockerfile
# syntax=docker/dockerfile:1.7

# ---- Stage 1: deps (install pnpm + workspace deps with caching) ----
FROM node:22.11.0-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate

# Copy workspace manifests only (cached layer as long as deps unchanged)
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/service-kit/package.json ./packages/service-kit/
COPY services/_template/package.json ./services/_template/
RUN pnpm install --frozen-lockfile --filter "@faro/_template..."

# ---- Stage 2: build ----
FROM deps AS build
COPY packages ./packages
COPY services/_template ./services/_template
RUN pnpm --filter "@faro/shared-types" build \
 && pnpm --filter "@faro/service-kit" build \
 && pnpm --filter "@faro/_template" build

# ---- Stage 3: runtime ----
FROM node:22.11.0-alpine AS runtime
WORKDIR /app
RUN apk add --no-cache tini && addgroup -S faro && adduser -S faro -G faro

# Runtime needs only compiled JS + production node_modules
ENV NODE_ENV=production
COPY --from=build --chown=faro:faro /app/node_modules ./node_modules
COPY --from=build --chown=faro:faro /app/packages ./packages
COPY --from=build --chown=faro:faro /app/services/_template/dist ./services/_template/dist
COPY --from=build --chown=faro:faro /app/services/_template/package.json ./services/_template/

USER faro
WORKDIR /app/services/_template
EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
```

- [ ] **Step 2 : Create `services/_template/README.md`**

````markdown
# `_template` — Reference Faro service

This service demonstrates the Faro School architectural conventions. **Copy this folder** to start a new service:

\`\`\`bash
cp -r services/\_template services/<new-service-name>
\`\`\`

Then:

1. Update `package.json#name` → `@faro/<new-service-name>`
2. Rename domain entity `Example` → your aggregate
3. Adjust `src/app.module.ts` config schema for your service's env vars
4. Update `Dockerfile` COPY paths (replace `services/_template` with your service path)
5. Add real migrations (this template uses inline DDL for tests only)
6. Add your service to the root `pnpm-workspace.yaml` (already matched by `services/*` glob)

## Structure (hexagonal)

\`\`\`
src/
├── main.ts # NestJS bootstrap
├── otel.ts # OpenTelemetry init (imported FIRST)
├── app.module.ts # Composition root
├── domain/ # Pure business logic (no external deps)
│ └── example.entity.ts
├── application/ # Use cases, orchestration
│ ├── ports/ # Interfaces consumed by application
│ │ └── example.repository.ts
│ └── commands/ # Write-side use cases
│ └── create-example.command.ts
└── infrastructure/ # Adapters implementing ports
├── persistence/
│ └── postgres-example.repository.ts
└── http/
├── example.controller.ts
└── example.module.ts
\`\`\`

## Commands

| Command                 | What                                             |
| ----------------------- | ------------------------------------------------ |
| `pnpm dev`              | Watch mode with tsx                              |
| `pnpm build`            | Compile to `dist/`                               |
| `pnpm start`            | Run compiled code                                |
| `pnpm test`             | Unit tests (domain only, fast)                   |
| `pnpm test:integration` | Integration tests with Testcontainers (Postgres) |
| `pnpm typecheck`        | Type-check without emitting                      |
| `pnpm lint`             | ESLint                                           |
| `pnpm clean`            | Remove dist, coverage, turbo cache               |

## Environment variables

Consumed via `ServiceConfigModule` (Zod-validated):

| Variable                      | Required | Description                                   |
| ----------------------------- | -------- | --------------------------------------------- | ----- | ---- | ---- | ----- | --------------------- |
| `NODE_ENV`                    | yes      | `development` / `test` / `production`         |
| `SERVICE_NAME`                | yes      | Identifier in logs/traces (e.g. `grades-svc`) |
| `SERVICE_PORT`                | yes      | TCP port (1–65535)                            |
| `LOG_LEVEL`                   | no       | `fatal                                        | error | warn | info | debug | trace`(default`info`) |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | no       | OTLP HTTP endpoint for traces                 |
| `DATABASE_URL`                | yes      | PostgreSQL connection string                  |

## Health endpoints

- `GET /health/liveness` → 200 if process is alive
- `GET /health/readiness` → 200 if critical deps are reachable (override indicators per service)
  \`\`\`

**IMPORTANT** on the triple-backticks in the `README.md` above: write them as literal triple backticks in the file. The escaping in this plan prompt is for YAML/markdown-in-markdown safety.

- [ ] **Step 3 : Verify Dockerfile syntax (skip actual build — slow)**

```bash
cd /home/fojerole/APPset
docker build --check --file services/_template/Dockerfile . 2>&1 | head -20
```
````

Expected: no errors ("no warnings detected" or a confirmation message).

If `--check` is unavailable in the local Docker version, skip it and rely on the build in CI.

- [ ] **Step 4 : Commit**

```bash
git add services/_template/Dockerfile services/_template/README.md
git commit -m "feat(_template): add multi-stage Dockerfile and README with scaffolding guide"
```

---

## Task 15 : Root integrations (turbo, gitlab-ci) + final validation + push

**Files:**

- Modify: `turbo.json`
- Modify: `.gitlab-ci.yml`

- [ ] **Step 1 : Update `turbo.json` to declare the `test:integration` task**

Current `turbo.json` already has it, but let's confirm and tighten outputs. Read current file:

```bash
cat /home/fojerole/APPset/turbo.json
```

If `test:integration` is already declared with `outputs: ["coverage/integration/**"]`, no change needed. Otherwise, update to match:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**"]
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"]
    },
    "test:unit": {
      "outputs": ["coverage/unit/**"]
    },
    "test:integration": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/integration/**"]
    },
    "lint": {
      "outputs": []
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "outputs": []
    },
    "clean": {
      "cache": false
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

(This is already the content from Task 3 of Plan 1. Just verify.)

- [ ] **Step 2 : Update `.gitlab-ci.yml` — replace placeholders with real jobs**

Replace the `test-placeholder` and `build-placeholder` stanzas. Read current file first:

```bash
cat /home/fojerole/APPset/.gitlab-ci.yml
```

Replace `test-placeholder:` block with:

```yaml
test-unit:
  stage: test
  script:
    - pnpm test:unit
  coverage: '/Lines\s*:\s*(\d+\.\d+)%/'

test-integration:
  stage: test
  services:
    - name: docker:27-dind
      command: ['--tls=false']
  variables:
    DOCKER_HOST: tcp://docker:2375
    DOCKER_TLS_CERTDIR: ''
  script:
    - apk add --no-cache docker-cli
    - pnpm test:integration
  timeout: 30 minutes
```

Replace `build-placeholder:` block with:

```yaml
build:
  stage: build
  script:
    - pnpm build
  artifacts:
    paths:
      - packages/*/dist
      - services/*/dist
    expire_in: 1 week
```

Flip `deps-check: allow_failure` back to `false` (now that services exist, deps-cruiser should have inputs):

Find:

```yaml
deps-check:
  stage: lint
  script:
    - pnpm deps:check
  allow_failure: true
```

Replace with:

```yaml
deps-check:
  stage: lint
  script:
    - pnpm deps:check
  allow_failure: false
```

- [ ] **Step 3 : Run the full local validation suite**

```bash
cd /home/fojerole/APPset
source ~/.nvm/nvm.sh && nvm use 22.11.0
make check
```

Expected:

- `pnpm lint` — passes
- `pnpm format:check` — passes
- `pnpm typecheck` — passes (all packages compile)
- `pnpm deps:check` — passes (services now have actual source files; hexagonal boundaries enforced)
- `pnpm test` — all unit tests pass across packages and services

If any step fails, STOP and report. Do not proceed to the next step.

- [ ] **Step 4 : Run integration tests (requires Docker)**

```bash
docker compose up -d
sleep 15
pnpm -r --filter "@faro/_template" test:integration
docker compose down
```

Expected: 2 integration tests pass (example repository save/findById).

- [ ] **Step 5 : Commit turbo.json (if changed) + .gitlab-ci.yml**

```bash
git add turbo.json .gitlab-ci.yml
git status
```

If `turbo.json` was identical to the existing file, only `.gitlab-ci.yml` is staged.

```bash
git commit -m "ci: wire real test-unit/test-integration/build jobs, enforce deps-check"
```

- [ ] **Step 6 : Final git log and push**

```bash
git log --oneline | head -20
```

Expected: Plan 2 adds ~13 commits on top of the 18 Plan 1 commits.

```bash
git push origin main
```

Expected: remote updated.

- [ ] **Step 7 : Verify push succeeded**

```bash
git status
```

Expected:

```
On branch main
Your branch is up to date with 'origin/main'.
nothing to commit, working tree clean
```

---

## Self-Review

**Spec coverage:**

- ✅ Hexagonal architecture in services (Plan spec section 4.4) — enforced by `.dependency-cruiser.cjs` AND demonstrated in `_template/src/{domain,application,infrastructure}`
- ✅ NestJS + Fastify (section 11) — `FastifyAdapter` in `_template/src/main.ts`
- ✅ TypeScript strict (section 11) — inherited via `@faro/tsconfig/service.json`
- ✅ Pino structured logging — `ServiceLoggerModule`
- ✅ RFC 7807 Problem Details (section 8.2) — `GlobalExceptionFilter` + `problemFromError`
- ✅ Health endpoints (section 8.3) — `ServiceHealthModule`
- ✅ OpenTelemetry dès le jour 1 (sections 3.3, 10.6) — `bootstrapOtel` + `otel.ts`
- ✅ Zod config validation — `ServiceConfigModule`
- ✅ Auth + Tenant guards skeletons — `AuthGuard`, `TenantGuard` (concrete impl in Plan 4)
- ✅ Unit + integration tests via Jest + Testcontainers (section 9.1) — demonstrated in `_template`
- ✅ Multi-stage Docker build — `_template/Dockerfile`
- ✅ Hexagonal boundary enforcement — `dependency-cruiser` rules already in place from Plan 1 (will activate on this code)

**Items NOT covered here (intentionally deferred to later plans):**

- Contract tests with Pact (Plan 3 when first inter-service call lands)
- Real JWT verification in AuthGuard (Plan 4, identity-svc)
- TenantContext population from JWT + PostgreSQL `app.tenant_id` session binding (Plan 3+)
- Database migrations framework choice & wiring (first real migration in Plan 4)
- NATS event bus wiring (Plan 3 when first event is published)
- SPIFFE/SPIRE mTLS (Plan 11)

**Placeholder scan:** no `TODO`, `TBD`, or "implement later" in the plan. References to Plan 3/4/11 are explicit deferrals with rationale, not placeholders.

**Type consistency:**

- `IExampleRepository` signature: `save(example: Example): Promise<void>` and `findById(id: string): Promise<Example | null>` — matches in port (Task 12), use case (Task 12), adapter (Task 13), and integration test (Task 13)
- `Example.create({ label })` and `Example.fromPersistence({ id, label, createdAt })` — consistent across entity (Task 12), adapter (Task 13), test (Task 13)
- `Problem` type reused from `@faro/shared-types` in `problem-from-error.ts` (Task 6)
- `TenantContext` imported from `@faro/shared-types` in `tenant.guard.ts` (Task 9)
- `ServiceConfigModule.forRoot({ schema })` signature consistent between service-kit (Task 4) and `_template/app.module.ts` (Task 11)
- `bootstrapOtel({ serviceName, serviceVersion, otlpEndpoint? })` signature consistent between service-kit (Task 8) and `_template/src/otel.ts` (Task 11)

No inconsistencies found.

---

## Execution notes

**Node version:** all commands assume Node 22.11.0 via `nvm use 22.11.0` (source `~/.nvm/nvm.sh` if not in PATH).

**Pre-commit hook:** every commit triggers `lint-staged` which runs ESLint + Prettier on changed TS/CJS/MJS and Prettier on JSON/MD/YAML. Tests also run if configured. Hook will block commits that fail these checks.

**Commit count estimate:** ~13 new commits on top of Plan 1's 18 = 31 total on `main` after Plan 2.

**Testcontainers caveat:** Docker daemon must be running for Task 13 (integration test) and Task 15 (integration test replay). If blocked, pause and ask user to start Docker Desktop.

**Expected total duration:** depends on execution mode. Subagent-driven averages ~15-30 min per task, so Plan 2 is ~4-7 hours of active time across sessions.
