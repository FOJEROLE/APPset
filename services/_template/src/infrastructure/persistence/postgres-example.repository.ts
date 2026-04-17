import { Injectable } from '@nestjs/common';
import { Kysely } from 'kysely';
import { Example } from '../../domain/example.entity';
import type { IExampleRepository } from '../../application/ports/example.repository';

/**
 * Row shape for the `examples` table. Exported so the integration test can
 * declare the Kysely Database schema symmetrically.
 */
export interface ExampleSchema {
  id: string;
  label: string;
  created_at: Date;
}

interface Database {
  examples: ExampleSchema;
}

/**
 * Infrastructure adapter: PostgreSQL implementation of IExampleRepository via
 * Kysely. Receives a typed Kysely instance — the caller owns connection
 * lifecycle. The adapter contains NO business logic; all invariants live in
 * the Example entity.
 */
@Injectable()
export class PostgresExampleRepository implements IExampleRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(example: Example): Promise<void> {
    await this.db
      .insertInto('examples')
      .values({
        id: example.id,
        label: example.label,
        created_at: example.createdAt,
      })
      .execute();
  }

  async findById(id: string): Promise<Example | null> {
    const row = await this.db
      .selectFrom('examples')
      .select(['id', 'label', 'created_at'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (row === undefined) return null;
    return Example.fromPersistence({
      id: row.id,
      label: row.label,
      createdAt: row.created_at,
    });
  }
}
