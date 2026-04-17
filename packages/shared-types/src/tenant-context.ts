/**
 * Per-request tenant context extracted from the JWT.
 * Injected into `request.tenantContext` by TenantGuard and set as
 * PostgreSQL session variable `app.tenant_id` for RLS enforcement.
 */
export interface TenantContext {
  readonly tenantId: string;
  readonly cellId: string;
  readonly userId: string;
  readonly roles: readonly string[];
}

/** Minimal identifier type for tenant references. RFC 4122 UUID (any version). */
export type TenantId = string & { readonly __brand: 'TenantId' };

export function asTenantId(value: string): TenantId {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new Error(`Invalid TenantId: expected UUID, got "${value}"`);
  }
  return value as TenantId;
}
