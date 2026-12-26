import { STAGE_AVAILABILITIES, type StageAvailability } from '@clube/games';
import { plainToInstance } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, MinLength, validateSync } from 'class-validator';

/** API environment variables, validated at startup. */
export class Env {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  /** Certificate authority of the database (PEM text), to verify a database on another machine. */
  @IsOptional()
  @IsString()
  DATABASE_CA_CERT?: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  /** Address of the web app; several separated by commas. */
  @IsString()
  @IsNotEmpty()
  WEB_ORIGIN: string = 'http://localhost:5173';

  /** Secret used to sign access tokens. At least 32 characters. */
  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  /** Access token lifetime, e.g. "7d" or "12h". */
  @IsString()
  JWT_EXPIRES_IN: string = '7d';

  /**
   * Which stages are open (`StageCatalog`): `authorized`, the default and production's, only the
   * stages authorized by the owner (`AUTHORIZED_STAGES` in `packages/games`); `implemented`, in
   * homologação and development, every stage built, in every flow like the authorized ones. Never
   * chosen by the client. A value out of these stops the API at startup.
   */
  @IsIn(STAGE_AVAILABILITIES)
  STAGE_AVAILABILITY: StageAvailability = 'authorized';
}

/** The site of homologação, the only one out of a computer where every built stage may open. */
export const HOMOLOGATION_ORIGINS: readonly string[] = ['https://teste.clubedaharmonia.com.br'];

/**
 * Where the API answers on the site of homologação: the ingress of `.do/app.yaml` sends `/api/...`
 * to the API without the prefix, so the Swagger tells its "Try it out" to call through it.
 */
export const HOMOLOGATION_API_PREFIX = '/api';

/** Whether `WEB_ORIGIN` is the site of homologação, and only it (every origin, comma-separated). */
export function isHomologationOrigin(webOrigin: string): boolean {
  return webOrigin
    .split(',')
    .map((origin) => origin.trim())
    .every((origin) => HOMOLOGATION_ORIGINS.includes(origin));
}

/**
 * Whether the API may open every built stage (`STAGE_AVAILABILITY=implemented`) for this web app:
 * only if every origin of `WEB_ORIGIN` is a computer of development or the site of homologação.
 * A copy of the homologação settings pasted into production fails here and the API does not start
 * (the version running stays), instead of opening unauthorized stages to students.
 */
export function mayOpenEveryBuiltStage(webOrigin: string): boolean {
  return webOrigin
    .split(',')
    .map((origin) => origin.trim())
    .every(
      (origin) => HOMOLOGATION_ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin),
    );
}

export function validateEnv(config: Record<string, unknown>): Env {
  const env = plainToInstance(Env, config, { enableImplicitConversion: true });
  const errors = validateSync(env);
  const list = errors.map((e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`);
  if (env.STAGE_AVAILABILITY === 'implemented' && !mayOpenEveryBuiltStage(env.WEB_ORIGIN)) {
    list.push(
      `STAGE_AVAILABILITY: 'implemented' only for development or homologação (${HOMOLOGATION_ORIGINS.join(', ')}), not for ${env.WEB_ORIGIN}`,
    );
  }
  if (list.length > 0) throw new Error(`Invalid environment variables:\n- ${list.join('\n- ')}`);
  return env;
}
