import { ServiceConfigModule, SERVICE_CONFIG } from '../src/config/config.module';
import { buildServiceConfigSchema } from '../src/config/config.schema';

describe('ServiceConfigModule', () => {
  it('forRoot validates env at module definition time and exposes parsed config via SERVICE_CONFIG', () => {
    const module = ServiceConfigModule.forRoot({
      schema: buildServiceConfigSchema(),
      env: {
        NODE_ENV: 'test',
        SERVICE_NAME: 'test-svc',
        SERVICE_PORT: '4000',
        LOG_LEVEL: 'debug',
      },
    });

    const provider = module.providers?.find(
      (p): p is { provide: symbol; useValue: unknown } =>
        typeof p === 'object' && 'provide' in p && p.provide === SERVICE_CONFIG,
    );

    expect(provider).toBeDefined();
    expect(provider?.useValue).toEqual({
      NODE_ENV: 'test',
      SERVICE_NAME: 'test-svc',
      SERVICE_PORT: 4000,
      LOG_LEVEL: 'debug',
    });
  });

  it('forRoot throws when env fails validation (fail fast at boot)', () => {
    expect(() =>
      ServiceConfigModule.forRoot({
        schema: buildServiceConfigSchema(),
        env: { NODE_ENV: 'bogus', SERVICE_NAME: 'x', SERVICE_PORT: '3000' },
      }),
    ).toThrow(/NODE_ENV/);
  });
});
