import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { problemFromError } from '../src/errors/problem-from-error';

describe('problemFromError', () => {
  it('maps NotFoundException to 404 Problem', () => {
    const p = problemFromError(new NotFoundException('Student not found'), {
      instance: '/api/students/1',
      traceId: 'abc',
    });
    expect(p.status).toBe(404);
    expect(p.title).toBe('Not Found');
    expect(p.detail).toBe('Student not found');
    expect(p.instance).toBe('/api/students/1');
    expect(p.traceId).toBe('abc');
  });

  it('maps BadRequestException with validation array to errors field', () => {
    const exc = new BadRequestException({
      message: ['age must be positive', 'name must be a string'],
      error: 'Bad Request',
      statusCode: 400,
    });
    const p = problemFromError(exc, { instance: '/x' });
    expect(p.status).toBe(400);
    expect(p.title).toBe('Bad Request');
    expect(p.errors).toEqual([
      { field: '_', message: 'age must be positive' },
      { field: '_', message: 'name must be a string' },
    ]);
  });

  it('maps unknown Error to 500 Problem', () => {
    const err = new Error('kaboom');
    const p = problemFromError(err, {});
    expect(p.status).toBe(500);
    expect(p.title).toBe('Internal Server Error');
    expect(p.detail).toBe('kaboom');
  });

  it('custom HttpException keeps its status', () => {
    class Teapot extends HttpException {
      constructor() {
        super({ message: 'I am a teapot', error: 'Teapot' }, 418);
      }
    }
    const p = problemFromError(new Teapot(), {});
    expect(p.status).toBe(418);
    expect(p.title).toBe('Teapot');
    expect(p.detail).toBe('I am a teapot');
  });

  it('maps non-Error throwable (e.g., string) to 500 with stringified detail', () => {
    const p = problemFromError('raw string thrown', {});
    expect(p.status).toBe(500);
    expect(p.title).toBe('Internal Server Error');
    expect(p.detail).toBe('raw string thrown');
  });

  it('includes instance and traceId when provided on non-HttpException', () => {
    const p = problemFromError(new Error('boom'), {
      instance: '/api/thing',
      traceId: 'trace-xyz',
    });
    expect(p.instance).toBe('/api/thing');
    expect(p.traceId).toBe('trace-xyz');
  });

  it('maps HttpException with plain-string body to title-only Problem', () => {
    const exc = new HttpException('Unprocessable', 422);
    const p = problemFromError(exc, {});
    expect(p.status).toBe(422);
    expect(p.title).toBe('Unprocessable');
    expect(p.detail).toBeUndefined();
    expect(p.errors).toBeUndefined();
  });

  it('maps HttpException with object body lacking message to title-only Problem', () => {
    const exc = new HttpException({ error: 'Gone', statusCode: 410 }, 410);
    const p = problemFromError(exc, {});
    expect(p.status).toBe(410);
    expect(p.title).toBe('Gone');
    expect(p.detail).toBeUndefined();
    expect(p.errors).toBeUndefined();
  });
});
