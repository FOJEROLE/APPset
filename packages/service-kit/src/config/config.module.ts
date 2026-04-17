import { DynamicModule, Global, Module } from '@nestjs/common';
import type { z } from 'zod';
import { parseServiceConfig } from './config.schema';

export const SERVICE_CONFIG = Symbol('SERVICE_CONFIG');

export interface ServiceConfigModuleOptions<TSchema extends z.ZodTypeAny> {
  schema: TSchema;
  /**
   * @internal Test-only override of env source. DO NOT use in production code —
   * production services should rely on `process.env` (the default).
   * Defaults to `process.env`.
   */
  env?: Record<string, unknown>;
}

@Global()
@Module({})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class ServiceConfigModule {
  static forRoot<TSchema extends z.ZodTypeAny>(
    options: ServiceConfigModuleOptions<TSchema>,
  ): DynamicModule {
    const parsed = Object.freeze(parseServiceConfig(options.schema, options.env ?? process.env));
    return {
      module: ServiceConfigModule,
      providers: [{ provide: SERVICE_CONFIG, useValue: parsed }],
      exports: [SERVICE_CONFIG],
    };
  }
}
