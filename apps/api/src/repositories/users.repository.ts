import { Injectable } from '@nestjs/common';
import type { Theme, User } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** Users: teachers and students, their secrets and their settings. */
@Injectable()
export class UsersRepository {
  constructor(private readonly db: TransactionHost) {}

  createTeacher(data: { name: string; email: string; passwordHash: string }): Promise<User> {
    return this.db.client.user.create({ data: { kind: 'teacher', ...data } });
  }

  createStudent(data: { nickname: string; pinHash: string }): Promise<User> {
    return this.db.client.user.create({ data: { kind: 'student', ...data } });
  }

  /** A teacher that was not deleted, by e-mail. */
  findTeacherByEmail(email: string): Promise<User | null> {
    return this.db.client.user.findFirst({ where: { email, kind: 'teacher', deletedAt: null } });
  }

  /** A user that was not deleted. */
  findActive(id: string): Promise<User | null> {
    return this.db.client.user.findFirst({ where: { id, deletedAt: null } });
  }

  /** The name a teacher shows to the students (null for none). */
  async nameOf(id: string): Promise<string | null> {
    const user = await this.db.client.user.findUnique({ where: { id }, select: { name: true } });
    return user?.name ?? null;
  }

  /** Wrong passwords or PINs in a row, and until when the account stays locked. */
  setLoginFailures(id: string, failedLogins: number, lockedUntil: Date | null): Promise<User> {
    return this.db.client.user.update({ where: { id }, data: { failedLogins, lockedUntil } });
  }

  /** A new PIN, which also unlocks the account. */
  setPin(id: string, pinHash: string): Promise<User> {
    return this.db.client.user.update({ where: { id }, data: { pinHash, failedLogins: 0, lockedUntil: null } });
  }

  updateSettings(id: string, data: { theme?: Theme; soundOn?: boolean }): Promise<User> {
    return this.db.client.user.update({ where: { id }, data });
  }
}
