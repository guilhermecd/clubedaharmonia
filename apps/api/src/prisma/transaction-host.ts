import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

/** What a repository queries: the open transaction of this operation, or the pool. */
export type Db = Prisma.TransactionClient;

/**
 * The transaction of the operation running now, shared by every repository.
 *
 * A service that must write several things together calls `run`: inside it, every repository
 * reads `client` and gets the same transaction, without passing it along. Outside `run`,
 * `client` is the pool, and each query stands alone. A `run` inside another joins the open
 * transaction (it never opens a second one), so a service can call another that also uses `run`.
 * Any error inside rolls everything back.
 */
@Injectable()
export class TransactionHost {
  private readonly current = new AsyncLocalStorage<Db>();

  constructor(private readonly prisma: PrismaService) {}

  /** The client for the query about to run. Repositories only ever use this one. */
  get client(): Db {
    return this.current.getStore() ?? this.prisma;
  }

  /** Runs `work` in one transaction: all of it is written, or nothing is. */
  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.current.getStore()) return work();
    return this.prisma.$transaction((tx) => this.current.run(tx, work));
  }
}
