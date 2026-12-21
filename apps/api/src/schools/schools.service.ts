import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { SchoolsRepository } from '../repositories/schools.repository.js';
import type { CreateSchoolDto, SchoolDto } from './dto/school.dto.js';

@Injectable()
export class SchoolsService {
  constructor(private readonly schools: SchoolsRepository) {}

  /** A teacher creates a school and becomes its owner. */
  async create(user: AuthUser, dto: CreateSchoolDto): Promise<SchoolDto> {
    const school = await this.schools.createWithOwner(dto.name, user.id);
    return { id: school.id, name: school.name, role: 'owner' };
  }

  /** Schools where the user works. */
  async listMine(user: AuthUser): Promise<SchoolDto[]> {
    const memberships = await this.schools.membershipsOf(user.id);
    return memberships.map((m) => ({ id: m.school.id, name: m.school.name, role: m.role }));
  }
}
