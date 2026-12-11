import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configurarApp } from '../src/configurar-app.js';

describe('API', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /saude: API e banco no ar', async () => {
    const resposta = await request(app.getHttpServer()).get('/saude').expect(200);
    expect(resposta.body).toEqual({ status: 'ok', banco: 'ok' });
  });

  it('Swagger documenta a rota com o DTO de resposta', async () => {
    const resposta = await request(app.getHttpServer()).get('/docs-json').expect(200);
    expect(resposta.body.paths['/saude'].get).toBeDefined();
    expect(resposta.body.components.schemas.SaudeRespostaDto).toBeDefined();
  });
});
