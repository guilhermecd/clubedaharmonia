import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import type { Ambiente } from './config/ambiente.js';
import { configurarApp } from './configurar-app.js';

const app = await NestFactory.create(AppModule);
configurarApp(app);
const porta = app.get<ConfigService<Ambiente, true>>(ConfigService).get('PORT', { infer: true });
await app.listen(porta);
console.log(`API em http://localhost:${porta} · Swagger em http://localhost:${porta}/docs`);
