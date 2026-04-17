import { randomUUID } from 'node:crypto';

export interface ExampleFromPersistence {
  readonly id: string;
  readonly label: string;
  readonly createdAt: Date;
}

export interface ExampleCreateInput {
  readonly label: string;
}

/**
 * Example domain entity — demonstrates:
 * - private constructor (enforce factory use)
 * - factory methods `create()` and `fromPersistence()` (distinguish new vs hydrated)
 * - invariant validation in one place
 * - immutable once constructed
 *
 * Domain layer has NO framework or infrastructure dependencies. Only Node stdlib
 * (randomUUID from node:crypto). This is the "pure core" of hexagonal architecture.
 */
export class Example {
  private constructor(
    public readonly id: string,
    public readonly label: string,
    public readonly createdAt: Date,
  ) {}

  static create(input: ExampleCreateInput): Example {
    if (input.label.length === 0) {
      throw new Error('Example label must not be empty');
    }
    if (input.label.length > 100) {
      throw new Error('Example label must not exceed 100 characters');
    }
    return new Example(randomUUID(), input.label, new Date());
  }

  static fromPersistence(data: ExampleFromPersistence): Example {
    return new Example(data.id, data.label, data.createdAt);
  }
}
