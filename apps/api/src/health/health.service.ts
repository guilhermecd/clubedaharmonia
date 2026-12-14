import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { HealthResponseDto } from './health.dto.js';

/** Checks whether the database answers. */
@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  /** The API is up if this runs; the database is "down" when a trivial query fails. */
  async check(): Promise<HealthResponseDto> {
    try {
      await this.prisma.$queryRaw`select 1`;
      return { status: 'ok', database: 'ok' };
    } catch {
      return { status: 'ok', database: 'down' };
    }
  }
}
