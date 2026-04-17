import { Body, Controller, Post } from '@nestjs/common';
import { CreateExampleCommand } from '../../application/commands/create-example.command';

/**
 * HTTP adapter: translates an HTTP POST /examples into a CreateExampleCommand
 * execution and formats the response. No domain logic here.
 *
 * Note: runtime body validation is NOT enforced here — demonstration services
 * in Plan 3+ will add a Zod or class-validator pipeline. For now, an invalid
 * label triggers the domain's invariant check which throws an Error that
 * GlobalExceptionFilter converts to a 500. A real service should layer
 * validation before the use case to produce 400 responses.
 */
interface CreateExampleRequestBody {
  label: string;
}

@Controller('examples')
export class ExampleController {
  constructor(private readonly createExample: CreateExampleCommand) {}

  @Post()
  async create(
    @Body() body: CreateExampleRequestBody,
  ): Promise<{ id: string; label: string; createdAt: string }> {
    const result = await this.createExample.execute({ label: body.label });
    return {
      id: result.id,
      label: result.label,
      createdAt: result.createdAt.toISOString(),
    };
  }
}
