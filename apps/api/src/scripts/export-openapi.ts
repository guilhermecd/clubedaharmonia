import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { buildOpenApiDocument } from '../setup-app.js';

/**
 * Writes the OpenAPI document (the same one served at /docs-json) to openapi.json,
 * without starting the server or connecting to the database.
 * The frontend generates its typed API client from this file.
 */
// the app's settings are checked here too (JWT_SECRET...): say why, instead of failing silently
const app = await NestFactory.create(AppModule, { preview: true, logger: ['error'] });
const document = buildOpenApiDocument(app);
writeFileSync('openapi.json', `${JSON.stringify(document, null, 2)}\n`);
console.log(`openapi.json: ${Object.keys(document.paths).length} routes`);
