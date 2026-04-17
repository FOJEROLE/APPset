import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { isSpanContextValid, trace } from '@opentelemetry/api';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { problemFromError } from './problem-from-error';

/**
 * RFC 7807 Problem Details exception filter.
 *
 * Wires into a service via `app.useGlobalFilters(new GlobalExceptionFilter())`
 * in `main.ts` (Task 11 pattern). If a future version needs to inject other
 * services (e.g., an error-reporting client), register it via APP_FILTER
 * instead:
 *
 * ```ts
 * providers: [{ provide: APP_FILTER, useClass: GlobalExceptionFilter }]
 * ```
 *
 * Both approaches are DI-compatible; the APP_FILTER path enables constructor
 * injection without changing the filter's runtime behavior.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const httpCtx = host.switchToHttp();
    const response = httpCtx.getResponse<FastifyReply>();
    const request = httpCtx.getRequest<FastifyRequest>();

    const activeSpan = trace.getActiveSpan();
    const spanCtx = activeSpan?.spanContext();
    const traceId =
      spanCtx !== undefined && isSpanContextValid(spanCtx) ? spanCtx.traceId : undefined;

    // Defensive fallback: Fastify types url as string, but guard against
    // misconfigured or mocked hosts that may omit it (e.g. test stubs).
    const rawUrl: string = (request.url as string | undefined) ?? '/';
    const qIdx = rawUrl.indexOf('?');
    const instance = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);

    const problem = problemFromError(error, {
      instance,
      ...(traceId !== undefined && { traceId }),
    });

    if (problem.status >= 500) {
      this.logger.error({ err: error, problem }, 'Unhandled error');
    }

    void response.status(problem.status).type('application/problem+json').send(problem);
  }
}
