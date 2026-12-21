import { Injectable } from '@nestjs/common';
import type { School, SchoolMember } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** Schools and who works in each one. */
@Injectable()
export class SchoolsRepository {
  constructor(private readonly db: TransactionHost) {}

  /** A school with its first member, its owner. */
  createWithOwner(name: string, ownerId: string): Promise<School> {
    return this.db.client.school.create({
      data: { name, members: { create: { usersId: ownerId, role: 'owner' } } },
    });
  }

  /** The schools where the user works, by name. */
  membershipsOf(userId: string): Promise<(SchoolMember & { school: School })[]> {
    return this.db.client.schoolMember.findMany({
      where: { usersId: userId, deletedAt: null, school: { deletedAt: null } },
      include: { school: true },
      orderBy: { school: { name: 'asc' } },
    });
  }

  /** The user's place in a school that was not deleted, if they work there. */
  findMembership(schoolId: string, userId: string): Promise<SchoolMember | null> {
    return this.db.client.schoolMember.findFirst({
      where: { schoolsId: schoolId, usersId: userId, deletedAt: null, school: { deletedAt: null } },
    });
  }
}
