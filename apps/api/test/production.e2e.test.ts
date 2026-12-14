import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { REGISTER_LIMIT } from '../src/common/rate-limit.js';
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
