import { plainToInstance } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, IsUrl, Max, Min, validateSync } from 'class-validator';

/** Variáveis de ambiente da API, validadas na subida. */
export class Ambiente {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsUrl({ require_tld: false })
  WEB_ORIGIN: string = 'http://localhost:5173';
}

export function validarAmbiente(config: Record<string, unknown>): Ambiente {
  const ambiente = plainToInstance(Ambiente, config, { enableImplicitConversion: true });
  const erros = validateSync(ambiente, { skipMissingProperties: false });
  if (erros.length > 0) {
    const lista = erros.map((e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`);
    throw new Error(`Variáveis de ambiente inválidas:\n- ${lista.join('\n- ')}`);
  }
  return ambiente;
}
