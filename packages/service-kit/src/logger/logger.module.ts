import { DynamicModule, Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import type { Options as PinoHttpOptions } from 'pino-http';

export interface ServiceLoggerOptions {
  serviceName: string;
  logLevel: string;
  /** Enable pino-pretty transport for human-readable output in dev. Disable in production. */
  pretty: boolean;
}

@Module({})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class ServiceLoggerModule {
  static forRoot(options: ServiceLoggerOptions): DynamicModule {
    const pinoHttp: PinoHttpOptions = {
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
      ...(options.pretty
        ? {
            transport: {
              target: 'pino-pretty',
              options: { singleLine: true, colorize: true },
            },
          }
        : {}),
      customProps: (req) => {
        const maybe = (req as { tenantContext?: { tenantId?: string } }).tenantContext;
        return maybe?.tenantId !== undefined ? { tenantId: maybe.tenantId } : {};
      },
    };

    return {
      module: ServiceLoggerModule,
      imports: [PinoLoggerModule.forRoot({ pinoHttp })],
      exports: [PinoLoggerModule],
    };
  }
}
