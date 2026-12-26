import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { isAllowedOrigin } from './common/cors.js';
import { type Env, HOMOLOGATION_API_PREFIX, isHomologationOrigin } from './config/env.js';
import { QUESTION_MODELS, addQuestionUnions } from './games/dto/questions/question-unions.js';

/** Setup shared by the running API and the tests. */
export function setupApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  const webOrigin = config.get('WEB_ORIGIN', { infer: true });
  const production = process.env.NODE_ENV === 'production';
  app.enableCors({
    origin: (origin: string | undefined, done: (error: Error | null, allow?: boolean) => void) =>
      done(null, isAllowedOrigin(origin, webOrigin, production)),
  });

  // Every input DTO is validated; fields outside the DTO are rejected.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  // the list of routes is for who develops and tests, not for visitors: on a computer and in
  // homologação (NODE_ENV=production there too, told apart by its site), never in production
  const homologation = production && isHomologationOrigin(webOrigin);
  if (production && !homologation) return;

  const document = buildOpenApiDocument(app);
  // in homologação the API is behind /api: "Try it out" calls through the prefix
  if (homologation) document.servers = [{ url: HOMOLOGATION_API_PREFIX }];

  // Swagger UI at /docs; the JSON at /docs-json (and openapi.json) generates the frontend client.
  // The page loads its files by relative paths, so it also works under /api/docs.
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: { persistAuthorization: true },
  });
}

/** The OpenAPI (Swagger) document of every route, built from controllers and DTOs. */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Clube da Harmonia API')
      .setDescription('Rules, calculations and data of Clube da Harmonia.')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build(),
    // operation ids = method names, so the frontend client gets clean names (createClassroom...)
    { operationIdFactory: (_controller: string, method: string) => method, extraModels: QUESTION_MODELS },
  );
  // the unions that share a value of `kind` or `type` (Monte a sequência, `inside`)
  return addQuestionUnions(document);
}
