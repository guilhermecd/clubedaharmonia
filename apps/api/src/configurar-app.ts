import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Ambiente } from './config/ambiente.js';

/** Configuração comum à API no ar e aos testes. */
export function configurarApp(app: INestApplication): void {
  const config = app.get<ConfigService<Ambiente, true>>(ConfigService);

  app.enableCors({ origin: config.get('WEB_ORIGIN', { infer: true }) });

  // Todo DTO de entrada é validado; campos fora do DTO são recusados.
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const documento = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Clube da Harmonia API')
      .setDescription('Regras, cálculos e dados do Clube da Harmonia.')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build(),
  );
  // Swagger em /docs; o JSON em /docs-json gera os tipos do frontend.
  SwaggerModule.setup('docs', app, documento, { jsonDocumentUrl: 'docs-json' });
}
