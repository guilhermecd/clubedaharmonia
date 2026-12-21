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
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import type { User } from '../generated/prisma/client.js';
import { hashSecret, verifySecret } from '../common/secrets.js';
import { TransactionHost } from '../prisma/transaction-host.js';
import { ClassroomsRepository } from '../repositories/classrooms.repository.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { UsersRepository } from '../repositories/users.repository.js';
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
    private readonly users: UsersRepository,
    private readonly classrooms: ClassroomsRepository,
    private readonly enrollments: EnrollmentsRepository,
    private readonly transaction: TransactionHost,
    private readonly jwt: JwtService,
  ) {}

  async registerTeacher(dto: RegisterTeacherDto): Promise<AuthResponseDto> {
    try {
      const user = await this.users.createTeacher({
        name: dto.name,
        email: dto.email,
        passwordHash: await hashSecret(dto.password),
      });
      return this.issue(user);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('email already registered');
      throw error;
    }
  }

  async loginTeacher(dto: TeacherLoginDto): Promise<AuthResponseDto> {
    const user = await this.users.findTeacherByEmail(dto.email);
    if (!user?.passwordHash) throw new UnauthorizedException('wrong email or password');
    await this.checkSecret(user, user.passwordHash, dto.password, 'wrong email or password');
    return this.issue(user);
  }

  /** A student joins a class for the first time, choosing a nickname and a PIN. */
  async joinClassroom(dto: StudentJoinDto): Promise<AuthResponseDto> {
    const classroom = await this.classrooms.findByInviteCode(normalizeInviteCode(dto.inviteCode));
    if (!classroom) throw new NotFoundException('invite code not found');

    const key = nicknameKey(dto.nickname);
    const pinHash = await hashSecret(dto.pin);
    try {
      // the student and their place in the class, together or not at all
      const user = await this.transaction.run(async () => {
        const student = await this.users.createStudent({ nickname: dto.nickname, pinHash });
        await this.enrollments.create({
          classroomsId: classroom.id,
          studentId: student.id,
          nickname: dto.nickname,
          nicknameKey: key,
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
    const enrollment = await this.enrollments.findForLogin(
      normalizeInviteCode(dto.inviteCode),
      nicknameKey(dto.nickname),
    );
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
        await this.users.setLoginFailures(user.id, 0, null);
      }
      return;
    }

    const failedLogins = user.failedLogins + 1;
    const lock = failedLogins >= MAX_FAILED_LOGINS;
    await this.users.setLoginFailures(
      user.id,
      lock ? 0 : failedLogins,
      lock ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null,
    );
    throw new UnauthorizedException(failure);
  }

  /** Signs the access token. A student's token carries the class of the invite code they used. */
  private async issue(user: User, classroomId?: string): Promise<AuthResponseDto> {
    const payload: TokenPayload = { sub: user.id, kind: user.kind, ...(classroomId ? { cid: classroomId } : {}) };
    return { accessToken: await this.jwt.signAsync(payload), user: UserDto.from(user) };
  }
}
