import { HttpException, NotFoundException, type ArgumentsHost } from '@nestjs/common';
import { trace, isSpanContextValid, TraceFlags, type Span } from '@opentelemetry/api';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { GlobalExceptionFilter } from '../src/errors/global-exception.filter';

interface RecordedSend {
  status?: number;
  type?: string;
  body?: unknown;
}

function makeHost(url: string): { host: ArgumentsHost; recorded: RecordedSend } {
  const recorded: RecordedSend = {};

  // Type the reply stub explicitly so TS can resolve the self-referential return type
  const reply: {
    status(code: number): typeof reply;
    type(mime: string): typeof reply;
    send(body: unknown): void;
  } = {
    status(code: number) {
      recorded.status = code;
      return reply;
    },
    type(mime: string) {
      recorded.type = mime;
      return reply;
    },
    send(body: unknown): void {
      recorded.body = body;
    },
  };

  const request = { url } as unknown as FastifyRequest;

  const host: ArgumentsHost = {
    switchToHttp: () => ({
      getResponse: () => reply as unknown as FastifyReply,
      getRequest: () => request as unknown as FastifyRequest,
      getNext: () => undefined as never,
    }),
    switchToRpc: () => ({
      getContext: () => ({}) as unknown,
      getData: () => ({}) as unknown,
    }),
    switchToWs: () => ({
      getClient: () => ({}) as unknown,
      getData: () => ({}) as unknown,
      getPattern: () => '',
    }),
    getArgs: () => [] as unknown[],
    getArgByIndex: () => undefined as unknown,
    getType: () => 'http',
  } as unknown as ArgumentsHost;

  return { host, recorded };
}

/** Build a minimal Span stub with the given span context values. */
function makeSpan(traceId: string, spanId: string, traceFlags: TraceFlags): Span {
  const stub: Span = {
    spanContext: () => ({ traceId, spanId, traceFlags }),
    setAttribute: () => stub,
    setAttributes: () => stub,
    addEvent: () => stub,
    addLink: () => stub,
    addLinks: () => stub,
    setStatus: () => stub,
    updateName: () => stub,
    end: () => undefined,
    isRecording: () => false,
    recordException: () => undefined,
  };
  return stub;
}

describe('GlobalExceptionFilter', () => {
  let filter: GlobalExceptionFilter;

  beforeEach(() => {
    filter = new GlobalExceptionFilter();
    // Make sure no active span leaks between tests
    jest.restoreAllMocks();
  });

  it('responds with application/problem+json and correct status', () => {
    const { host, recorded } = makeHost('/api/students/42');
    filter.catch(new NotFoundException('Student not found'), host);
    expect(recorded.status).toBe(404);
    expect(recorded.type).toBe('application/problem+json');
    expect(recorded.body).toMatchObject({
      status: 404,
      title: 'Not Found',
      detail: 'Student not found',
      instance: '/api/students/42',
    });
  });

  it('strips query string from instance (does not leak sensitive params)', () => {
    const { host, recorded } = makeHost('/api/secret?token=abc123&foo=bar');
    filter.catch(new NotFoundException('x'), host);
    const body = recorded.body as { instance: string };
    expect(body.instance).toBe('/api/secret');
    expect(body.instance).not.toContain('token');
  });

  it('defaults instance to / when request.url is missing', () => {
    const { host, recorded } = makeHost(undefined as unknown as string);
    filter.catch(new HttpException('x', 500), host);
    const body = recorded.body as { instance: string };
    expect(body.instance).toBe('/');
  });

  it('does NOT set traceId when there is no active span', () => {
    jest.spyOn(trace, 'getActiveSpan').mockReturnValue(undefined);
    const { host, recorded } = makeHost('/x');
    filter.catch(new NotFoundException('x'), host);
    const body = recorded.body as { traceId?: string };
    expect(body.traceId).toBeUndefined();
  });

  it('sets traceId from a valid OTel span context', () => {
    const validTraceId = '0af7651916cd43dd8448eb211c80319c';
    const validSpanId = 'b7ad6b7169203331';
    const fakeSpan = makeSpan(validTraceId, validSpanId, TraceFlags.SAMPLED);
    // Sanity-check the test setup itself: this context IS valid
    expect(isSpanContextValid(fakeSpan.spanContext())).toBe(true);
    jest.spyOn(trace, 'getActiveSpan').mockReturnValue(fakeSpan);
    const { host, recorded } = makeHost('/x');
    filter.catch(new NotFoundException('x'), host);
    const body = recorded.body as { traceId?: string };
    expect(body.traceId).toBe(validTraceId);
  });

  it('does NOT set traceId when the active span has an all-zeros (invalid) context', () => {
    const invalidSpan = makeSpan(
      '00000000000000000000000000000000',
      '0000000000000000',
      0 as TraceFlags,
    );
    // Sanity-check the test setup itself: this context is NOT valid
    expect(isSpanContextValid(invalidSpan.spanContext())).toBe(false);
    jest.spyOn(trace, 'getActiveSpan').mockReturnValue(invalidSpan);
    const { host, recorded } = makeHost('/x');
    filter.catch(new NotFoundException('x'), host);
    const body = recorded.body as { traceId?: string };
    expect(body.traceId).toBeUndefined();
  });
});
