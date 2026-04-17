import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { TenantGuard } from '../src/guards/tenant.guard';

function makeContext(req: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
      getNext: () => ({}),
    }),
  } as ExecutionContext;
}

describe('TenantGuard', () => {
  let guard: TenantGuard;

  beforeEach(() => {
    guard = new TenantGuard();
  });

  it('allows request when tenantContext is present and valid', () => {
    const req = {
      tenantContext: {
        tenantId: '00000000-0000-4000-8000-000000000000',
        cellId: 'cell-1',
        userId: 'u1',
        roles: ['teacher'],
      },
    };
    expect(guard.canActivate(makeContext(req))).toBe(true);
  });

  it('throws UnauthorizedException when tenantContext is missing', () => {
    expect(() => guard.canActivate(makeContext({}))).toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException when tenantId is malformed', () => {
    const req = {
      tenantContext: {
        tenantId: 'not-a-uuid',
        cellId: '',
        userId: '',
        roles: [],
      },
    };
    expect(() => guard.canActivate(makeContext(req))).toThrow(UnauthorizedException);
  });
});
