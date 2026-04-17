import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import { Example } from '../../src/domain/example.entity';
import {
  PostgresExampleRepository,
  type ExampleSchema,
} from '../../src/infrastructure/persistence/postgres-example.repository';

interface Schema {
  examples: ExampleSchema;
}

describe('PostgresExampleRepository (integration)', () => {
  let container: StartedPostgreSqlContainer;
  let db: Kysely<Schema>;
  let repo: PostgresExampleRepository;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16.4-alpine').start();
    db = new Kysely<Schema>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString: container.getConnectionUri() }),
      }),
    });
    await sql`
      CREATE TABLE examples (
        id UUID PRIMARY KEY,
        label TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL
      )
    `.execute(db);
    repo = new PostgresExampleRepository(db);
  }, 60_000);

  afterAll(async () => {
    await db.destroy();
    await container.stop();
  }, 30_000);

  it('saves and retrieves an Example by id', async () => {
    const e = Example.create({ label: 'integration-test' });
    await repo.save(e);

    const loaded = await repo.findById(e.id);
    expect(loaded).not.toBeNull();
    if (loaded === null) throw new Error('Expected loaded Example to be non-null');
    expect(loaded.id).toBe(e.id);
    expect(loaded.label).toBe('integration-test');
    expect(loaded.createdAt.toISOString()).toBe(e.createdAt.toISOString());
  });

  it('findById returns null for unknown id', async () => {
    const loaded = await repo.findById('00000000-0000-4000-8000-ffffffffffff');
    expect(loaded).toBeNull();
  });
});
