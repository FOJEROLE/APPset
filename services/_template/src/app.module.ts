import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import {
  GlobalExceptionFilter,
  ServiceConfigModule,
  ServiceHealthModule,
  ServiceLoggerModule,
  buildServiceConfigSchema,
} from '@faro/service-kit';
import { ExampleModule } from './infrastructure/http/example.module';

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
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class AppModule {}
