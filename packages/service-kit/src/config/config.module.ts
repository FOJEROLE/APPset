import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import type { z } from 'zod';
import { parseServiceConfig } from './config.schema';

export const SERVICE_CONFIG = Symbol('SERVICE_CONFIG');

export interface ServiceConfigModuleOptions<TSchema extends z.ZodTypeAny> {
  schema: TSchema;
  /** Optional env source — defaults to process.env. Useful in tests. */
  env?: Record<string, unknown>;
}

@Global()
@Module({})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class ServiceConfigModule {
  static forRoot<TSchema extends z.ZodTypeAny>(
    options: ServiceConfigModuleOptions<TSchema>,
  ): DynamicModule {
    const parsed = parseServiceConfig(options.schema, options.env ?? process.env);
    return {
      module: ServiceConfigModule,
      imports: [NestConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true })],
      providers: [{ provide: SERVICE_CONFIG, useValue: parsed }],
      exports: [NestConfigModule, SERVICE_CONFIG],
    };
  }
}
