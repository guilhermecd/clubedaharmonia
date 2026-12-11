import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSchoolDto, SchoolDto } from './dto/school.dto.js';

@Injectable()
export class SchoolsService {
  constructor(private readonly prisma: PrismaService) {}

  /** A teacher creates a school and becomes its owner. */
  async create(user: AuthUser, dto: CreateSchoolDto): Promise<SchoolDto> {
    const school = await this.prisma.school.create({
      data: { name: dto.name, members: { create: { usersId: user.id, role: 'owner' } } },
    });
    return { id: school.id, name: school.name, role: 'owner' };
  }

  /** Schools where the user works. */
  async listMine(user: AuthUser): Promise<SchoolDto[]> {
    const memberships = await this.prisma.schoolMember.findMany({
      where: { usersId: user.id, deletedAt: null, school: { deletedAt: null } },
      include: { school: true },
      orderBy: { school: { name: 'asc' } },
    });
    return memberships.map((m) => ({ id: m.school.id, name: m.school.name, role: m.role }));
  }
}
