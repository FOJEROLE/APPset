/**
 * RFC 7807 Problem Details for HTTP APIs.
 * https://datatracker.ietf.org/doc/html/rfc7807
 */

/** Structured field-level error used inside Problem.errors (Faro extension). */
export interface ErrorDetail {
  readonly field: string;
  readonly message: string;
}

export interface Problem {
  /** URI reference identifying the problem type. "about:blank" if none. */
  readonly type: string;
  /** Short human-readable summary. */
  readonly title: string;
  /** HTTP status code. */
  readonly status: number;
  /** Human-readable explanation specific to this occurrence. */
  readonly detail?: string;
  /** URI reference identifying the specific occurrence. */
  readonly instance?: string;
  /** OpenTelemetry trace ID for cross-service correlation (Faro extension). */
  readonly traceId?: string;
  /** Structured field-level errors (Faro extension, optional). */
  readonly errors?: readonly ErrorDetail[];
}

export interface CreateProblemInput {
  readonly type?: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly traceId?: string;
  readonly errors?: readonly ErrorDetail[];
}

export function createProblem(input: CreateProblemInput): Problem {
  const problem: Problem = {
    type: input.type ?? 'about:blank',
    title: input.title,
    status: input.status,
    ...(input.detail !== undefined && { detail: input.detail }),
    ...(input.instance !== undefined && { instance: input.instance }),
    ...(input.traceId !== undefined && { traceId: input.traceId }),
    ...(input.errors !== undefined && { errors: input.errors }),
  };
  return problem;
}

export function isProblem(value: unknown): value is Problem {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.type === 'string' &&
    typeof v.title === 'string' &&
    typeof v.status === 'number' &&
    Number.isFinite(v.status)
  );
}
