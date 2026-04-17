import { Test } from '@nestjs/testing';
import { z } from 'zod';
import { ServiceConfigModule, SERVICE_CONFIG } from '../src/config/config.module';
import { buildServiceConfigSchema } from '../src/config/config.schema';

describe('ServiceConfigModule', () => {
  it('forRoot parses env and exposes frozen config via SERVICE_CONFIG token (DI-resolved)', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ServiceConfigModule.forRoot({
          schema: buildServiceConfigSchema(),
          env: {
            NODE_ENV: 'test',
            SERVICE_NAME: 'test-svc',
            SERVICE_PORT: '4000',
            LOG_LEVEL: 'debug',
          },
        }),
      ],
    }).compile();

    const config = module.get<Readonly<Record<string, unknown>>>(SERVICE_CONFIG);
    expect(config).toEqual({
      NODE_ENV: 'test',
      SERVICE_NAME: 'test-svc',
      SERVICE_PORT: 4000,
      LOG_LEVEL: 'debug',
    });
    expect(Object.isFrozen(config)).toBe(true);
  });

  it('forRoot throws when env fails validation (fail fast at module-definition time)', () => {
    expect(() =>
      ServiceConfigModule.forRoot({
        schema: buildServiceConfigSchema(),
        env: { NODE_ENV: 'bogus', SERVICE_NAME: 'x', SERVICE_PORT: '3000' },
      }),
    ).toThrow(/NODE_ENV/);
  });

  it('buildServiceConfigSchema rejects extensions that collide with base keys', () => {
    expect(() =>
      buildServiceConfigSchema({
        NODE_ENV: (zod: typeof z) => zod.string(),
      } as never),
    ).toThrow(/cannot override base fields/);
  });
});
