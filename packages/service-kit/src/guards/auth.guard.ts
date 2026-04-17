import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

/**
 * AuthGuard skeleton. Plan 4 (identity-svc) will provide the concrete
 * implementation that verifies JWTs against JWKS and populates
 * `request.tenantContext`.
 *
 * Current behavior: rejects requests without `Authorization: Bearer ...`
 * header. Downstream guards (TenantGuard) assume an upstream AuthGuard has
 * populated `tenantContext`.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: unknown;
    }>();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }
    // Concrete token verification wired by the consumer (Plan 4+).
    return true;
  }
}
