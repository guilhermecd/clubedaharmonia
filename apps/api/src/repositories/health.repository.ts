import { Injectable } from '@nestjs/common';
import { TransactionHost } from '../prisma/transaction-host.js';

/** Whether the database answers. */
@Injectable()
export class HealthRepository {
  constructor(private readonly db: TransactionHost) {}

  /** True when a trivial query runs. */
  async ping(): Promise<boolean> {
    try {
      await this.db.client.$queryRaw`select 1`;
      return true;
    } catch {
      return false;
    }
  }
}
