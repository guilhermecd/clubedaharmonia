import {
  type Stage,
  type StageAvailability,
  type StageId,
  type Substage,
  availableStages,
  findStage,
  findSubstage,
  nextStage,
  trailFor,
} from '@clube/games';
import { Global, Injectable, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

/**
 * The stages open in this environment, the one place every flow of the API reads them from
 * (trail, release, tasks, Treino livre, Desafio do dia, reports, rounds). The policy comes from
 * the configuration (`STAGE_AVAILABILITY`), never from the client: `authorized` in production,
 * only the stages the owner authorized (`AUTHORIZED_STAGES`); `implemented` in homologação and
 * development, every stage built. A stage not open is "em breve": it has no part here, so nothing
 * about it can be released, assigned, played or reported. ESLint keeps the rest of the API from
 * reading the trail of `@clube/games` directly.
 */
@Injectable()
export class StageCatalog {
  private readonly trails = new Map<StageAvailability, readonly Stage[]>();

  constructor(private readonly config: ConfigService<Env, true>) {}

  /** The policy of this environment. */
  policy(): StageAvailability {
    return this.config.get('STAGE_AVAILABILITY', { infer: true });
  }

  /** The stages open here, in trail order. */
  available(): StageId[] {
    return availableStages(this.policy());
  }

  /** The trail of this environment (the same objects every call, so they can be compared). */
  trail(): readonly Stage[] {
    const policy = this.policy();
    let trail = this.trails.get(policy);
    if (!trail) {
      trail = trailFor(availableStages(policy));
      this.trails.set(policy, trail);
    }
    return trail;
  }

  /** An open stage, or undefined (a stage not open here has no parts). */
  findStage(id: string): Stage | undefined {
    return findStage(id, this.trail());
  }

  /** An open part and its stage, or undefined: what decides whether a part exists here. */
  findSubstage(id: string): { stage: Stage; substage: Substage; index: number } | undefined {
    return findSubstage(id, this.trail());
  }

  /** The stage after this one, or undefined after T12. */
  nextStage(id: string): Stage | undefined {
    return nextStage(id, this.trail());
  }
}

/** Every module reads the same catalog. */
@Global()
@Module({ providers: [StageCatalog], exports: [StageCatalog] })
export class StageCatalogModule {}
