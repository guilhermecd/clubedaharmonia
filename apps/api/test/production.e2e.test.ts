import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { REGISTER_LIMIT } from '../src/common/rate-limit.js';
import { setupApp } from '../src/setup-app.js';
import { api, createTestApp } from './support/test-app.js';

describe('API in production', () => {
  let app: INestApplication;
  const before = process.env.NODE_ENV;
  beforeAll(async () => {
    process.env.NODE_ENV = 'production';
    app = await createTestApp();
  });
  afterAll(async () => {
    process.env.NODE_ENV = before;
    await app.close();
  });

  it('does not show the Swagger', async () => {
    await api(app).get('/docs').expect(404);
    await api(app).get('/docs-json').expect(404);
    await api(app).get('/health').expect(200);
  });

  it('limits attempts per visitor', async () => {
    const register = (ip: string) => api(app).post('/auth/teachers/register').set('do-connecting-ip', ip).send({});
    for (let i = 0; i < REGISTER_LIMIT.limit; i++) await register('203.0.113.1').expect(400);
    await register('203.0.113.1').expect(429);
    // another visitor, and the login of the same one, go on
    await register('203.0.113.2').expect(400);
    await api(app).post('/auth/students/login').set('do-connecting-ip', '203.0.113.1').send({}).expect(400);
  });
});

describe('API in homologação (NODE_ENV=production, the site of homologação)', () => {
  let app: INestApplication;
  const before = process.env.NODE_ENV;
  beforeAll(async () => {
    process.env.NODE_ENV = 'production';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    // WEB_ORIGIN as .do/app.yaml sets it in homologação (${APP_URL})
    const config = app.get(ConfigService);
    const get = config.get.bind(config) as (key: string, options?: object) => unknown;
    vi.spyOn(config, 'get').mockImplementation(((key: string, options?: object) =>
      key === 'WEB_ORIGIN' ? 'https://teste.clubedaharmonia.com.br' : get(key, options)) as never);
    setupApp(app);
    await app.init();
  });
  afterAll(async () => {
    process.env.NODE_ENV = before;
    vi.restoreAllMocks();
    await app.close();
  });

  it('shows the Swagger, with "Try it out" through /api', async () => {
    // the ingress strips /api: https://teste.clubedaharmonia.com.br/api/docs-json reaches /docs-json
    const { body } = await api(app).get('/docs-json').expect(200);
    expect(body.servers).toEqual([{ url: '/api' }]);
    expect(Object.keys(body.paths)).toContain('/health');

    // the page under /api/docs asks its files by relative paths (/api/docs/swagger-ui.css...)
    const page = await api(app).get('/docs').expect(200);
    expect(page.text).toContain('src="./docs/swagger-ui-init.js"');
    expect(page.text).not.toMatch(/(src|href)="\/(?!\/)/);
    await api(app).get('/docs/swagger-ui.css').expect(200);
    await api(app).get('/docs/swagger-ui-bundle.js').expect(200);
    const init = await api(app).get('/docs/swagger-ui-init.js').expect(200);
    expect(init.text).toMatch(/"servers": \[\s*\{\s*"url": "\/api"/);
  });

  it('keeps the limits of production', async () => {
    const register = () => api(app).post('/auth/teachers/register').set('do-connecting-ip', '203.0.113.9').send({});
    for (let i = 0; i < REGISTER_LIMIT.limit; i++) await register().expect(400);
    await register().expect(429);
  });
});
