import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Env } from './config/env.js';

/** Setup shared by the running API and the tests. */
export function setupApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.enableCors({ origin: config.get('WEB_ORIGIN', { infer: true }) });

  // Every input DTO is validated; fields outside the DTO are rejected.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Clube da Harmonia API')
      .setDescription('Rules, calculations and data of Clube da Harmonia.')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build(),
  );
  // Swagger UI at /docs; the JSON at /docs-json generates the frontend types.
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: { persistAuthorization: true },
  });
}
