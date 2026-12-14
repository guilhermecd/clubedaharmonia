import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { TokenPayload } from '../common/auth/auth-user.js';
import { nicknameKey, normalizeInviteCode } from '../common/codes.js';
import { isUniqueViolation } from '../common/prisma-errors.js';
import type { User } from '../generated/prisma/client.js';
import { hashSecret, verifySecret } from '../common/secrets.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UserDto } from '../users/dto/user.dto.js';
import type {
  AuthResponseDto,
  RegisterTeacherDto,
  StudentJoinDto,
  StudentLoginDto,
  TeacherLoginDto,
} from './dto/auth.dto.js';

/** Wrong passwords or PINs in a row before the account locks. */
export const MAX_FAILED_LOGINS = 5;
/** How long a locked account stays locked. */
export const LOCK_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async registerTeacher(dto: RegisterTeacherDto): Promise<AuthResponseDto> {
    try {
      const user = await this.prisma.user.create({
        data: {
          kind: 'teacher',
          name: dto.name,
          email: dto.email,
          passwordHash: await hashSecret(dto.password),
        },
      });
      return this.issue(user);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('email already registered');
      throw error;
    }
  }

  async loginTeacher(dto: TeacherLoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email, kind: 'teacher', deletedAt: null },
    });
    if (!user?.passwordHash) throw new UnauthorizedException('wrong email or password');
    await this.checkSecret(user, user.passwordHash, dto.password, 'wrong email or password');
    return this.issue(user);
  }

  /** A student joins a class for the first time, choosing a nickname and a PIN. */
  async joinClassroom(dto: StudentJoinDto): Promise<AuthResponseDto> {
    const classroom = await this.prisma.classroom.findFirst({
      where: { inviteCode: normalizeInviteCode(dto.inviteCode), deletedAt: null },
    });
    if (!classroom) throw new NotFoundException('invite code not found');

    const key = nicknameKey(dto.nickname);
    const pinHash = await hashSecret(dto.pin);
    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const student = await tx.user.create({
          data: { kind: 'student', nickname: dto.nickname, pinHash },
        });
        await tx.enrollment.create({
          data: { classroomsId: classroom.id, studentId: student.id, nickname: dto.nickname, nicknameKey: key },
        });
        return student;
      });
      return this.issue(user, classroom.id);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('nickname already taken in this class');
      throw error;
    }
  }

  /** A student logs back in, on any device, with invite code + nickname + PIN. */
  async loginStudent(dto: StudentLoginDto): Promise<AuthResponseDto> {
    const failure = 'wrong invite code, nickname or PIN';
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        nicknameKey: nicknameKey(dto.nickname),
        leftAt: null,
        deletedAt: null,
        classroom: { inviteCode: normalizeInviteCode(dto.inviteCode), deletedAt: null },
        student: { deletedAt: null },
      },
      include: { student: true },
    });
    if (!enrollment?.student.pinHash) throw new UnauthorizedException(failure);
    await this.checkSecret(enrollment.student, enrollment.student.pinHash, dto.pin, failure);
    return this.issue(enrollment.student, enrollment.classroomsId);
  }

  /** Checks a password or PIN, counting failures and locking the account after too many. */
  private async checkSecret(user: User, hash: string, secret: string, failure: string): Promise<void> {
    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      throw new HttpException('too many wrong attempts, try again later', HttpStatus.TOO_MANY_REQUESTS);
    }

    if (await verifySecret(hash, secret)) {
      if (user.failedLogins > 0 || user.lockedUntil) {
        await this.prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
      }
      return;
    }

    const failedLogins = user.failedLogins + 1;
    const lock = failedLogins >= MAX_FAILED_LOGINS;
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLogins: lock ? 0 : failedLogins,
        lockedUntil: lock ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null,
      },
    });
    throw new UnauthorizedException(failure);
  }

  /** Signs the access token. A student's token carries the class of the invite code they used. */
  private async issue(user: User, classroomId?: string): Promise<AuthResponseDto> {
    const payload: TokenPayload = { sub: user.id, kind: user.kind, ...(classroomId ? { cid: classroomId } : {}) };
    return { accessToken: await this.jwt.signAsync(payload), user: UserDto.from(user) };
  }
}
