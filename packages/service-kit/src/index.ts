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
