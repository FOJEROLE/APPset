import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '../src/guards/auth.guard';

function makeContext(req: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
      getNext: () => ({}),
    }),
  } as ExecutionContext;
}

describe('AuthGuard (skeleton)', () => {
  let guard: AuthGuard;

  beforeEach(() => {
    guard = new AuthGuard();
  });

  it('allows request with Authorization: Bearer <token>', () => {
    const req = { headers: { authorization: 'Bearer tok123' } };
    expect(guard.canActivate(makeContext(req))).toBe(true);
  });

  it('throws when Authorization header is missing', () => {
    const req = { headers: {} };
    expect(() => guard.canActivate(makeContext(req))).toThrow(UnauthorizedException);
  });

  it('throws when Authorization header is not Bearer', () => {
    const req = { headers: { authorization: 'Basic dXNlcjpwYXNz' } };
    expect(() => guard.canActivate(makeContext(req))).toThrow(UnauthorizedException);
  });
});
