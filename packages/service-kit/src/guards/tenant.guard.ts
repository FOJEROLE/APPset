import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { TenantContext } from '@faro/shared-types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Asserts that `request.tenantContext` exists and has a valid-looking
 * `tenantId`. Populated upstream by AuthGuard (Plan 4, identity-svc) from
 * validated JWT claims.
 *
 * This guard does NOT verify auth — chain it AFTER AuthGuard in each
 * protected controller: `@UseGuards(AuthGuard, TenantGuard)`.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ tenantContext?: TenantContext }>();
    const ctx = req.tenantContext;
    if (ctx === undefined) {
      throw new UnauthorizedException('Missing tenant context');
    }
    if (!UUID_RE.test(ctx.tenantId)) {
      throw new UnauthorizedException('Invalid tenant_id');
    }
    return true;
  }
}
