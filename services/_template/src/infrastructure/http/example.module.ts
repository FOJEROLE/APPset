import { Module } from '@nestjs/common';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { parseServiceConfig, buildServiceConfigSchema } from '@faro/service-kit';
import { CreateExampleCommand } from '../../application/commands/create-example.command';
import { EXAMPLE_REPOSITORY } from '../../application/ports/example.repository';
import { PostgresExampleRepository } from '../persistence/postgres-example.repository';
import { ExampleController } from './example.controller';

/**
 * Wires the HTTP + application + infrastructure for the Example feature.
 * Creates a Kysely instance from `process.env.DATABASE_URL` (validated by
 * ServiceConfigModule at bootstrap) and binds PostgresExampleRepository to
 * the EXAMPLE_REPOSITORY port.
 *
 * In a production service you would normally have a dedicated `KyselyModule`
 * that owns the Pool lifecycle (createPool at onModuleInit, pool.end at
 * onModuleDestroy). For the template scope we inline the creation here — a
 * real service will refactor this when adding the second postgres-backed feature.
 */
const configSchema = buildServiceConfigSchema({
  DATABASE_URL: (z) => z.string().url(),
});

export const KYSELY_DB = Symbol('KYSELY_DB');

interface Database {
  examples: {
    id: string;
    label: string;
    created_at: Date;
  };
}

@Module({
  controllers: [ExampleController],
  providers: [
    {
      provide: KYSELY_DB,
      useFactory: (): Kysely<Database> => {
        const config = parseServiceConfig(configSchema, process.env);
        return new Kysely<Database>({
          dialect: new PostgresDialect({
            pool: new Pool({ connectionString: config.DATABASE_URL }),
          }),
        });
      },
    },
    CreateExampleCommand,
    {
      provide: EXAMPLE_REPOSITORY,
      useFactory: (db: Kysely<Database>) => new PostgresExampleRepository(db),
      inject: [KYSELY_DB],
    },
  ],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class ExampleModule {}
