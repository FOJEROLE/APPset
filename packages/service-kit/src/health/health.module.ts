import { Controller, DynamicModule, Get, Inject, Module, Optional } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckResult,
  HealthCheckService,
  HealthIndicatorFunction,
  TerminusModule,
} from '@nestjs/terminus';

/**
 * DI token for the list of readiness indicator functions. A service can provide
 * its own list via `ServiceHealthModule.forRoot({ readinessIndicators })` to
 * report readiness based on real dependencies (DB, NATS, Redis, etc.).
 * Liveness never runs indicators — it only reports that the process is alive.
 */
export const READINESS_INDICATORS = Symbol('READINESS_INDICATORS');

export interface ServiceHealthModuleOptions {
  /** Indicator functions run on /health/readiness. Empty array = always ready. */
  readonly readinessIndicators?: readonly HealthIndicatorFunction[];
}

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    @Optional()
    @Inject(READINESS_INDICATORS)
    private readonly readinessIndicators: readonly HealthIndicatorFunction[] | null,
  ) {}

  @Get('liveness')
  @HealthCheck()
  liveness(): Promise<HealthCheckResult> {
    // Liveness = the process is running. No external checks.
    return this.health.check([]);
  }

  @Get('readiness')
  @HealthCheck()
  readiness(): Promise<HealthCheckResult> {
    const indicators = this.readinessIndicators ?? [];
    return this.health.check([...indicators]);
  }
}

/**
 * Health module exposing /health/liveness and /health/readiness endpoints.
 *
 * Use the static module (no custom indicators):
 * ```ts
 * imports: [ServiceHealthModule]
 * ```
 *
 * Use `forRoot` to register readiness indicators (e.g., DB ping):
 * ```ts
 * imports: [
 *   ServiceHealthModule.forRoot({
 *     readinessIndicators: [() => this.db.pingCheck('postgres')],
 *   }),
 * ]
 * ```
 */
@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  exports: [TerminusModule],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class ServiceHealthModule {
  static forRoot(options: ServiceHealthModuleOptions = {}): DynamicModule {
    return {
      module: ServiceHealthModule,
      imports: [TerminusModule],
      controllers: [HealthController],
      providers: [
        {
          provide: READINESS_INDICATORS,
          useValue: options.readinessIndicators ?? [],
        },
      ],
      exports: [TerminusModule],
    };
  }
}
