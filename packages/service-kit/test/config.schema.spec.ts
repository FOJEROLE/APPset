import { buildServiceConfigSchema, parseServiceConfig } from '../src/config/config.schema';

describe('Service config schema', () => {
  it('accepts a minimal valid config', () => {
    const input = {
      NODE_ENV: 'production',
      SERVICE_NAME: 'grades-svc',
      SERVICE_PORT: '3001',
      LOG_LEVEL: 'info',
    };
    const config = parseServiceConfig(buildServiceConfigSchema(), input);
    expect(config.NODE_ENV).toBe('production');
    expect(config.SERVICE_NAME).toBe('grades-svc');
    expect(config.SERVICE_PORT).toBe(3001);
    expect(config.LOG_LEVEL).toBe('info');
  });

  it('defaults LOG_LEVEL to "info" when absent', () => {
    const config = parseServiceConfig(buildServiceConfigSchema(), {
      NODE_ENV: 'development',
      SERVICE_NAME: 'x',
      SERVICE_PORT: '3000',
    });
    expect(config.LOG_LEVEL).toBe('info');
  });

  it('rejects invalid NODE_ENV', () => {
    expect(() =>
      parseServiceConfig(buildServiceConfigSchema(), {
        NODE_ENV: 'bogus',
        SERVICE_NAME: 'x',
        SERVICE_PORT: '3000',
      }),
    ).toThrow(/NODE_ENV/);
  });

  it('rejects non-numeric SERVICE_PORT', () => {
    expect(() =>
      parseServiceConfig(buildServiceConfigSchema(), {
        NODE_ENV: 'production',
        SERVICE_NAME: 'x',
        SERVICE_PORT: 'not-a-port',
      }),
    ).toThrow(/SERVICE_PORT/);
  });

  it('rejects missing SERVICE_NAME', () => {
    expect(() =>
      parseServiceConfig(buildServiceConfigSchema(), {
        NODE_ENV: 'development',
        SERVICE_PORT: '3000',
      }),
    ).toThrow(/SERVICE_NAME/);
  });

  it('extension schema adds custom fields', () => {
    const schema = buildServiceConfigSchema({
      DATABASE_URL: (z) => z.string().url(),
    });
    const config = parseServiceConfig(schema, {
      NODE_ENV: 'development',
      SERVICE_NAME: 'x',
      SERVICE_PORT: '3000',
      DATABASE_URL: 'postgres://localhost/x',
    });
    expect(config.DATABASE_URL).toBe('postgres://localhost/x');
  });
});
