import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SaudeRespostaDto } from './saude.dto.js';

@Injectable()
export class SaudeService {
  constructor(private readonly prisma: PrismaService) {}

  async verificar(): Promise<SaudeRespostaDto> {
    try {
      await this.prisma.$queryRaw`select 1`;
      return { status: 'ok', banco: 'ok' };
    } catch {
      return { status: 'ok', banco: 'fora' };
    }
  }
}
