import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { api, createTestApp } from './support/test-app.js';

describe('health and docs', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  afterAll(() => app.close());

  it('GET /health answers without login', async () => {
    const response = await api(app).get('/health').expect(200);
    expect(response.body).toEqual({ status: 'ok', database: 'ok' });
  });

  it('Swagger documents every route with its DTOs', async () => {
    const { body } = await api(app).get('/docs-json').expect(200);
    // on a computer the API answers at the root: "Try it out" calls it with no prefix
    expect(body.servers).toEqual([]);
    expect(Object.keys(body.paths)).toEqual(
      expect.arrayContaining([
        '/health',
        '/auth/teachers/register',
        '/auth/teachers/login',
        '/auth/students/join',
        '/auth/students/login',
        '/users/me',
        '/schools',
        '/classrooms',
        '/classrooms/{classroomId}',
        '/classrooms/{classroomId}/students',
        '/classrooms/{classroomId}/students/{studentId}/reset-pin',
        '/classrooms/{classroomId}/weekly-report',
        '/classrooms/{classroomId}/trail/trial-rounds',
        '/games/sessions/{sessionId}/answers',
      ]),
    );
    expect(body.components.schemas).toHaveProperty('AuthResponseDto');
    expect(body.components.schemas).toHaveProperty('ClassroomDto');
  });

  it('openapi.json (used by the frontend client) is up to date: run `pnpm openapi` after changing routes', async () => {
    const { body } = await api(app).get('/docs-json').expect(200);
    expect(JSON.parse(readFileSync('openapi.json', 'utf8'))).toEqual(body);
  });
});
