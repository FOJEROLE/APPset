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
