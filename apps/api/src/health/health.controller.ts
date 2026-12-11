import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/auth/decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { HealthResponseDto } from './health.dto.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Checks that the API and the database are up' })
  @ApiOkResponse({ type: HealthResponseDto })
  async checkHealth(): Promise<HealthResponseDto> {
    try {
      await this.prisma.$queryRaw`select 1`;
      return { status: 'ok', database: 'ok' };
    } catch {
      return { status: 'ok', database: 'down' };
    }
  }
}
