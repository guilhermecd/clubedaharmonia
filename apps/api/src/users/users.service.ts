import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateSettingsDto } from './dto/update-settings.dto.js';
import { UserDto } from './dto/user.dto.js';

/** Reads users and changes their settings. */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** A user that was not deleted; 404 otherwise. */
  async findActive(userId: string): Promise<UserDto> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw new NotFoundException('user not found');
    return UserDto.from(user);
  }

  /** Changes the Configurações of the user; what is left out stays as it is. */
  async updateSettings(userId: string, { theme, soundOn }: UpdateSettingsDto): Promise<UserDto> {
    await this.findActive(userId);
    const data = { ...(theme !== undefined && { theme }), ...(soundOn !== undefined && { soundOn }) };
    return UserDto.from(await this.prisma.user.update({ where: { id: userId }, data }));
  }
}
