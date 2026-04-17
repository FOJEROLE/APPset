import type { TenantId } from './tenant-context.js';

/**
 * Standard envelope for all NATS events published across Faro School.
 * Every domain event is wrapped in this envelope by the outbox relayer.
 */
export interface EventEnvelope<TPayload = unknown> {
  /** ULID or UUID, unique per event. */
  readonly eventId: string;
  /** Event type: `grade.recorded`, `tenant.provisioned`, etc. */
  readonly eventType: string;
  /** Schema version of payload (semver major). Consumers are expected to handle multiple versions. */
  readonly version: number;
  /** ISO 8601 timestamp when event was created. */
  readonly occurredAt: string;
  /** Tenant ID — never null for cell-scoped events. */
  readonly tenantId: TenantId;
  /** OpenTelemetry trace context for distributed tracing propagation. */
  readonly traceparent?: string;
  /** Aggregate ID that produced the event (e.g., student ID, grade ID). */
  readonly aggregateId: string;
  /** Monotonic sequence within the aggregate — enables idempotent projections. */
  readonly sequence: number;
  /** Event-specific payload. */
  readonly payload: TPayload;
}
