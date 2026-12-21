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

export function validateEnv(config: Record<string, unknown>): Env {
  const env = plainToInstance(Env, config, { enableImplicitConversion: true });
  const errors = validateSync(env);
  if (errors.length > 0) {
    const list = errors.map((e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`);
    throw new Error(`Invalid environment variables:\n- ${list.join('\n- ')}`);
  }
  return env;
}
