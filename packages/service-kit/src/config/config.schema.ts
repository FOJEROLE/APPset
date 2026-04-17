import { z } from 'zod';

/**
 * Base config fields required by every Faro service.
 * Extended per service via `buildServiceConfigSchema(extensions)`.
 * NOTE: extension keys MUST NOT collide with base keys (NODE_ENV, SERVICE_NAME,
 * SERVICE_PORT, LOG_LEVEL, OTEL_EXPORTER_OTLP_ENDPOINT) — this will throw.
 */
const baseShape = {
  NODE_ENV: z.enum(['development', 'test', 'production']),
  SERVICE_NAME: z.string().min(1),
  SERVICE_PORT: z.coerce.number().int().positive().max(65535),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  /** OTel collector endpoint. Leave UNSET (not empty string) to disable OTel export. */
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url().optional(),
} as const;

export type ServiceConfigExtensions = Record<string, (zod: typeof z) => z.ZodTypeAny>;

/**
 * Builds the config schema for a Faro service.
 *
 * The `extensions` record maps field names to factory functions that receive
 * the `zod` instance and return a ZodType. Example:
 *   `{ DATABASE_URL: (z) => z.string().url() }`
 *
 * The generic `T` preserves per-key ZodType information so that
 * `parseServiceConfig` can infer the full output type including extensions.
 */
export function buildServiceConfigSchema<
  T extends { [K in keyof T]: (zod: typeof z) => z.ZodTypeAny },
>(extensions?: T) {
  if (extensions) {
    const baseKeys = new Set(Object.keys(baseShape));
    const collisions = Object.keys(extensions).filter((k) => baseKeys.has(k));
    if (collisions.length > 0) {
      throw new Error(
        `buildServiceConfigSchema: extensions cannot override base fields: ${collisions.join(', ')}`,
      );
    }
  }
  type ExtShape = { [K in keyof T]: ReturnType<T[K]> };
  const extensionShape = Object.fromEntries(
    Object.entries(extensions ?? {}).map(([key, factory]) => [
      key,
      (factory as (zod: typeof z) => z.ZodTypeAny)(z),
    ]),
  ) as ExtShape;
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
  // result.data is typed as `any` by ZodTypeAny — the cast is intentional here
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  return result.data as z.infer<TSchema>;
}

export type BaseServiceConfig = z.infer<ReturnType<typeof buildServiceConfigSchema>>;

/**
 * Helper type: infer the parsed config type from a schema returned by
 * `buildServiceConfigSchema`. Use at injection sites:
 *   `@Inject(SERVICE_CONFIG) config: InferServiceConfig<typeof mySchema>`
 */
export type InferServiceConfig<TSchema extends z.ZodTypeAny> = z.infer<TSchema>;
