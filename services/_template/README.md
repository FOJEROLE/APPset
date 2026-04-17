# `_template` — Reference Faro service

This service demonstrates the Faro School architectural conventions. **Copy this folder** to start a new service:

```bash
cp -r services/_template services/<new-service-name>
```

Then:

1. Update `package.json#name` → `@faro/<new-service-name>`
2. Rename domain entity `Example` → your aggregate
3. Adjust `src/app.module.ts` config schema for your service's env vars
4. Update `Dockerfile` COPY paths (replace `services/_template` with your service path)
5. Add real migrations (this template uses inline DDL for tests only)
6. Add your service to the root `pnpm-workspace.yaml` (already matched by `services/*` glob)

## Structure (hexagonal)

```
src/
├── main.ts                        # NestJS bootstrap
├── otel.ts                        # OpenTelemetry init (imported FIRST)
├── app.module.ts                  # Composition root
├── domain/                        # Pure business logic (no external deps)
│   └── example.entity.ts
├── application/                   # Use cases, orchestration
│   ├── ports/                     # Interfaces consumed by application
│   │   └── example.repository.ts
│   └── commands/                  # Write-side use cases
│       └── create-example.command.ts
└── infrastructure/                # Adapters implementing ports
    ├── persistence/
    │   └── postgres-example.repository.ts
    └── http/
        ├── example.controller.ts
        └── example.module.ts
```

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
| `pnpm clean`            | Remove `dist`, `coverage`, `.turbo`              |

## Environment variables

Consumed via `ServiceConfigModule` (Zod-validated at bootstrap; service fails fast on invalid config):

| Variable                      | Required | Description                                                                |
| ----------------------------- | -------- | -------------------------------------------------------------------------- |
| `NODE_ENV`                    | yes      | `development`, `test`, or `production`                                     |
| `SERVICE_NAME`                | yes      | Identifier in logs/traces (e.g. `grades-svc`)                              |
| `SERVICE_PORT`                | yes      | TCP port (1–65535)                                                         |
| `LOG_LEVEL`                   | no       | One of `fatal`, `error`, `warn`, `info`, `debug`, `trace` (default `info`) |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | no       | OTLP HTTP endpoint for traces (leave unset to disable export)              |
| `DATABASE_URL`                | yes      | PostgreSQL connection string (`postgres://user:pass@host:port/db`)         |

## Health endpoints

- `GET /health/liveness` → 200 if process is alive (no external checks)
- `GET /health/readiness` → 200 if registered indicators report healthy; 503 otherwise

For real readiness indicators, pass them to `ServiceHealthModule.forRoot({ readinessIndicators: [...] })` in `app.module.ts`.

## Observability

- **Logs** — Pino (JSON in prod, pretty-printed in dev)
- **Traces** — OpenTelemetry SDK with auto-instrumentations (Fastify, pg, etc.)
- **Metrics** — via OTel (to be expanded as services mature)

## Architecture constraints

This template enforces hexagonal architecture — checked at CI via `dependency-cruiser`:

- `domain/**` can depend on **nothing else**
- `application/**` can depend on `domain/**` only (plus shared types / NestJS decorators)
- `infrastructure/**` can depend on `domain/**`, `application/**`, and external libraries
- **Never** does `domain` or `application` import from `infrastructure` (inversion via ports)

If you break these rules, `pnpm deps:check` at repo root fails.
