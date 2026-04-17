import { Test } from '@nestjs/testing';
import { HealthCheckResult, HealthIndicatorFunction } from '@nestjs/terminus';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { HealthController, ServiceHealthModule } from '../src/health/health.module';

async function bootstrap(imports: unknown[]): Promise<NestFastifyApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: imports as never,
  }).compile();
  const app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ logger: false }),
  );
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}

describe('ServiceHealthModule', () => {
  it('exposes /health/liveness returning 200 with empty details', async () => {
    const app = await bootstrap([ServiceHealthModule]);
    try {
      const res = await app.inject({ method: 'GET', url: '/health/liveness' });
      expect(res.statusCode).toBe(200);
      const body = res.json<HealthCheckResult>();
      expect(body.status).toBe('ok');
      expect(body.info).toEqual({});
      expect(body.error).toEqual({});
    } finally {
      await app.close();
    }
  });

  it('exposes /health/readiness — always ready when no indicators registered', async () => {
    const app = await bootstrap([ServiceHealthModule]);
    try {
      const res = await app.inject({ method: 'GET', url: '/health/readiness' });
      expect(res.statusCode).toBe(200);
      expect(res.json<HealthCheckResult>().status).toBe('ok');
    } finally {
      await app.close();
    }
  });

  it('forRoot runs provided readiness indicators', async () => {
    // Returning status 'up' synchronously — HealthIndicatorFunction allows sync-compatible returns.
    const okIndicator: HealthIndicatorFunction = () =>
      Promise.resolve({ 'test-dep': { status: 'up' } });
    const app = await bootstrap([
      ServiceHealthModule.forRoot({ readinessIndicators: [okIndicator] }),
    ]);
    try {
      const res = await app.inject({ method: 'GET', url: '/health/readiness' });
      expect(res.statusCode).toBe(200);
      const body = res.json<HealthCheckResult>();
      expect(body.status).toBe('ok');
      expect(body.info).toEqual({ 'test-dep': { status: 'up' } });
    } finally {
      await app.close();
    }
  });

  it('forRoot readiness returns 503 when an indicator reports down', async () => {
    // Returning status 'down' — Terminus executor pushes it to the errors array, which
    // causes HealthCheckService to throw ServiceUnavailableException (503).
    // Raw Error (non-HealthCheckError) bypasses this path and would result in 500.
    const failingIndicator: HealthIndicatorFunction = () =>
      Promise.resolve({ 'test-db': { status: 'down' } });
    const app = await bootstrap([
      ServiceHealthModule.forRoot({ readinessIndicators: [failingIndicator] }),
    ]);
    try {
      const res = await app.inject({ method: 'GET', url: '/health/readiness' });
      expect(res.statusCode).toBe(503);
      const body = res.json<HealthCheckResult>();
      expect(body.status).toBe('error');
    } finally {
      await app.close();
    }
  });

  it('HealthController is exported for direct use', () => {
    expect(HealthController).toBeDefined();
  });
});
