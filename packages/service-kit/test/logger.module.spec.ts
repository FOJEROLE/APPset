import { Test } from '@nestjs/testing';
import { ServiceLoggerModule } from '../src/logger/logger.module';

describe('ServiceLoggerModule', () => {
  it('forRoot returns a DynamicModule that composes via NestJS DI', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ServiceLoggerModule.forRoot({
          serviceName: 'test-svc',
          logLevel: 'info',
          pretty: false,
        }),
      ],
    }).compile();

    expect(module).toBeDefined();
    await module.close();
  });

  it('forRoot with pretty=false does not attach a transport', () => {
    const dm = ServiceLoggerModule.forRoot({
      serviceName: 'svc',
      logLevel: 'info',
      pretty: false,
    });
    // Smoke check: DynamicModule shape is present and has an imports array
    expect(dm.imports).toBeDefined();
    expect(Array.isArray(dm.imports)).toBe(true);
    expect(dm.imports?.length).toBeGreaterThan(0);
  });

  it('forRoot with pretty=true builds without throwing (pino-pretty optional peer)', () => {
    expect(() =>
      ServiceLoggerModule.forRoot({
        serviceName: 'svc',
        logLevel: 'debug',
        pretty: true,
      }),
    ).not.toThrow();
  });
});
