import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';

export interface OtelBootstrapOptions {
  readonly serviceName: string;
  readonly serviceVersion: string;
  /**
   * OTLP/HTTP collector endpoint. Leave UNSET (not empty string) to skip
   * exporter wiring entirely — traces are generated but discarded.
   */
  readonly otlpEndpoint?: string;
}

/**
 * Bootstrap OpenTelemetry Node SDK. MUST be called before any other imports
 * that need instrumentation. A service's `main.ts` should import a tiny
 * `otel.ts` file FIRST, which in turn calls this function. Example:
 *
 * ```ts
 * // services/foo/src/otel.ts
 * import { bootstrapOtel } from '@faro/service-kit';
 * bootstrapOtel({ serviceName: 'foo-svc', serviceVersion: '0.0.0',
 *   otlpEndpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT });
 *
 * // services/foo/src/main.ts
 * import './otel';   // MUST be first
 * import { NestFactory } from '@nestjs/core';
 * // ...
 * ```
 *
 * Registers a SIGTERM handler that calls `sdk.shutdown()` to flush spans
 * on graceful termination.
 *
 * NOTE: `resourceFromAttributes` is NOT available in
 * `@opentelemetry/resources@1.27.0` — the canonical API at this version is
 * `new Resource({...})`, which is used here.
 */
export function bootstrapOtel(options: OtelBootstrapOptions): NodeSDK {
  const exporter =
    options.otlpEndpoint !== undefined
      ? new OTLPTraceExporter({ url: `${options.otlpEndpoint}/v1/traces` })
      : undefined;

  const sdk = new NodeSDK({
    resource: new Resource({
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
    void sdk.shutdown().catch((err: unknown) => {
      console.error('Error shutting down OTel SDK', err);
    });
  });

  return sdk;
}
