import { Example } from '../../src/domain/example.entity';

describe('Example domain entity', () => {
  it('create produces a valid Example with generated id and timestamp', () => {
    const e = Example.create({ label: 'hello' });
    expect(e.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(e.label).toBe('hello');
    expect(e.createdAt).toBeInstanceOf(Date);
  });

  it('create rejects empty label', () => {
    expect(() => Example.create({ label: '' })).toThrow(/label/);
  });

  it('create rejects label over 100 chars', () => {
    expect(() => Example.create({ label: 'x'.repeat(101) })).toThrow(/label/);
  });

  it('fromPersistence reconstructs an Example from stored fields', () => {
    const now = new Date('2026-04-16T10:00:00Z');
    const e = Example.fromPersistence({
      id: '00000000-0000-4000-8000-000000000000',
      label: 'persisted',
      createdAt: now,
    });
    expect(e.id).toBe('00000000-0000-4000-8000-000000000000');
    expect(e.label).toBe('persisted');
    expect(e.createdAt).toBe(now);
  });
});
