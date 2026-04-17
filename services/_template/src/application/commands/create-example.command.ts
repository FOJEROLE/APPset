import { Inject, Injectable } from '@nestjs/common';
import { Example } from '../../domain/example.entity';
import { EXAMPLE_REPOSITORY, type IExampleRepository } from '../ports/example.repository';

export interface CreateExampleInput {
  readonly label: string;
}

export interface CreateExampleOutput {
  readonly id: string;
  readonly label: string;
  readonly createdAt: Date;
}

/**
 * Application use case: create an Example.
 * Depends on the port (interface), not on a concrete adapter. NestJS DI resolves
 * EXAMPLE_REPOSITORY to the correct implementation at module load time.
 */
@Injectable()
export class CreateExampleCommand {
  constructor(@Inject(EXAMPLE_REPOSITORY) private readonly repository: IExampleRepository) {}

  async execute(input: CreateExampleInput): Promise<CreateExampleOutput> {
    const example = Example.create(input);
    await this.repository.save(example);
    return { id: example.id, label: example.label, createdAt: example.createdAt };
  }
}
