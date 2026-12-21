import { Injectable } from '@nestjs/common';
import { HealthRepository } from '../repositories/health.repository.js';
import type { HealthResponseDto } from './health.dto.js';

/** Checks whether the database answers. */
@Injectable()
export class HealthService {
  constructor(private readonly database: HealthRepository) {}

  /** The API is up if this runs; the database is "down" when a trivial query fails. */
  async check(): Promise<HealthResponseDto> {
    return { status: 'ok', database: (await this.database.ping()) ? 'ok' : 'down' };
  }
}
