import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { trace } from '@opentelemetry/api';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { problemFromError } from './problem-from-error';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const httpCtx = host.switchToHttp();
    const response = httpCtx.getResponse<FastifyReply>();
    const request = httpCtx.getRequest<FastifyRequest>();
    const traceId = trace.getActiveSpan()?.spanContext().traceId;

    const problem = problemFromError(error, {
      instance: request.url,
      ...(traceId !== undefined && { traceId }),
    });

    if (problem.status >= 500) {
      this.logger.error({ err: error, problem }, 'Unhandled error');
    }

    void response.status(problem.status).type('application/problem+json').send(problem);
  }
}
