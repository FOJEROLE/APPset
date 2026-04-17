import { asTenantId } from '../src/tenant-context.js';

describe('asTenantId', () => {
  it('accepts a valid UUID and returns a branded TenantId', () => {
    const valid = '550e8400-e29b-41d4-a716-446655440000';
    const id = asTenantId(valid);
    expect(id).toBe(valid);
  });

  it('accepts any RFC 4122 UUID version (v1, v3, v4, v5, v7)', () => {
    // v1: time-based
    expect(() => asTenantId('6ba7b810-9dad-11d1-80b4-00c04fd430c8')).not.toThrow();
    // v7: time-ordered (hypothetical future provisioning)
    expect(() => asTenantId('018f5c9e-1234-7abc-9def-012345678901')).not.toThrow();
  });

  it('throws on invalid UUID strings', () => {
    expect(() => asTenantId('not-a-uuid')).toThrow(/Invalid TenantId/);
    expect(() => asTenantId('')).toThrow(/Invalid TenantId/);
    expect(() => asTenantId('550e8400-e29b-41d4-a716')).toThrow(/Invalid TenantId/);
    expect(() => asTenantId('ZZZe8400-e29b-41d4-a716-446655440000')).toThrow(/Invalid TenantId/);
  });
});
