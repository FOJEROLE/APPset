import { HttpException } from '@nestjs/common';
import type { ErrorDetail, Problem } from '@faro/shared-types';
import { createProblem } from '@faro/shared-types';

export interface ProblemContext {
  readonly instance?: string;
  readonly traceId?: string;
}

interface HttpExceptionBody {
  readonly message?: string | string[];
  readonly error?: string;
  readonly statusCode?: number;
}

function extractMessage(body: unknown): {
  title: string;
  detail?: string;
  errors?: readonly ErrorDetail[];
} {
  if (typeof body === 'string') {
    return { title: body };
  }
  if (body !== null && typeof body === 'object') {
    const b = body as HttpExceptionBody;
    const title = b.error ?? 'Error';
    if (Array.isArray(b.message)) {
      return {
        title,
        errors: b.message.map((m) => ({ field: '_', message: m })),
      };
    }
    if (typeof b.message === 'string') {
      return { title, detail: b.message };
    }
    return { title };
  }
  return { title: 'Error' };
}

export function problemFromError(error: unknown, ctx: ProblemContext): Problem {
  if (error instanceof HttpException) {
    const status = error.getStatus();
    const body = error.getResponse();
    const { title, detail, errors } = extractMessage(body);
    return createProblem({
      title,
      status,
      ...(detail !== undefined && { detail }),
      ...(errors !== undefined && { errors }),
      ...(ctx.instance !== undefined && { instance: ctx.instance }),
      ...(ctx.traceId !== undefined && { traceId: ctx.traceId }),
    });
  }
  const detail = error instanceof Error ? error.message : String(error);
  return createProblem({
    title: 'Internal Server Error',
    status: 500,
    detail,
    ...(ctx.instance !== undefined && { instance: ctx.instance }),
    ...(ctx.traceId !== undefined && { traceId: ctx.traceId }),
  });
}
