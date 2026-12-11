import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validarAmbiente } from './config/ambiente.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SaudeModule } from './saude/saude.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validarAmbiente }),
    PrismaModule,
    SaudeModule,
  ],
})
export class AppModule {}
