import type { Example } from '../../domain/example.entity';

/**
 * Port: the application layer depends on this interface, not on a concrete
 * PostgreSQL adapter. An implementation lives in
 * `infrastructure/persistence/postgres-example.repository.ts` (Task 13) and is
 * wired in `infrastructure/http/example.module.ts` via DI token EXAMPLE_REPOSITORY.
 */
export interface IExampleRepository {
  save(example: Example): Promise<void>;
  findById(id: string): Promise<Example | null>;
}

export const EXAMPLE_REPOSITORY = Symbol('EXAMPLE_REPOSITORY');
