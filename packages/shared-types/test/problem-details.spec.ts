import { Problem, isProblem, createProblem } from '../src/problem-details.js';

describe('ProblemDetails (RFC 7807)', () => {
  it('isProblem returns true for valid Problem object', () => {
    const p: Problem = {
      type: 'https://example.com/errors/out-of-stock',
      title: 'Out of stock',
      status: 409,
      detail: 'Only 2 items left',
      instance: '/orders/12345',
    };
    expect(isProblem(p)).toBe(true);
  });

  it('isProblem returns false for objects missing required fields', () => {
    expect(isProblem({ title: 'missing status' })).toBe(false);
    expect(isProblem({ status: 500 })).toBe(false);
    expect(isProblem(null)).toBe(false);
    expect(isProblem('not an object')).toBe(false);
  });

  it('createProblem produces a valid Problem with defaults', () => {
    const p = createProblem({
      title: 'Internal Server Error',
      status: 500,
    });
    expect(p.type).toBe('about:blank');
    expect(p.title).toBe('Internal Server Error');
    expect(p.status).toBe(500);
    expect(isProblem(p)).toBe(true);
  });

  it('createProblem preserves optional fields', () => {
    const p = createProblem({
      type: 'https://faroschool.app/errors/not-found',
      title: 'Not found',
      status: 404,
      detail: 'Resource X does not exist',
      instance: '/api/x/1',
      traceId: 'abc123',
    });
    expect(p.detail).toBe('Resource X does not exist');
    expect(p.traceId).toBe('abc123');
  });

  it('createProblem preserves errors array', () => {
    const p = createProblem({
      title: 'Validation failed',
      status: 422,
      errors: [
        { field: 'email', message: 'must be valid' },
        { field: 'age', message: 'must be positive' },
      ],
    });
    expect(p.errors).toHaveLength(2);
    expect(p.errors?.[0]?.field).toBe('email');
  });
});

describe('isProblem edge cases', () => {
  it('isProblem rejects values with wrong-typed required fields', () => {
    expect(isProblem({ type: 1, title: 'x', status: 200 })).toBe(false);
    expect(isProblem({ type: 'x', title: 1, status: 200 })).toBe(false);
    expect(isProblem({ type: 'x', title: 'x', status: '200' })).toBe(false);
    expect(isProblem({ type: 'x', title: 'x', status: NaN })).toBe(false);
    expect(isProblem({ type: 'x', title: 'x', status: Infinity })).toBe(false);
  });
});
