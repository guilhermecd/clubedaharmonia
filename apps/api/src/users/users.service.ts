import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UserDto } from './dto/user.dto.js';

/** Reads users. */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** A user that was not deleted; 404 otherwise. */
  async findActive(userId: string): Promise<UserDto> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw new NotFoundException('user not found');
    return UserDto.from(user);
  }
}
