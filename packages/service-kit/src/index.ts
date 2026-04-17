// Public API of @faro/service-kit — populated by subsequent tasks.

export {
  buildServiceConfigSchema,
  parseServiceConfig,
  type BaseServiceConfig,
  type ServiceConfigExtensions,
  type InferServiceConfig,
} from './config/config.schema';
export { ServiceConfigModule, SERVICE_CONFIG } from './config/config.module';
export { ServiceLoggerModule, type ServiceLoggerOptions } from './logger/logger.module';
export { problemFromError, type ProblemContext } from './errors/problem-from-error';
export { GlobalExceptionFilter } from './errors/global-exception.filter';
export {
  ServiceHealthModule,
  HealthController,
  READINESS_INDICATORS,
  type ServiceHealthModuleOptions,
} from './health/health.module';
export { bootstrapOtel, type OtelBootstrapOptions } from './observability/otel.bootstrap';
export { AuthGuard } from './guards/auth.guard';
export { TenantGuard } from './guards/tenant.guard';
