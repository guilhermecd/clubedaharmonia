import { activeVersionOf, findSubstage, isPlayableV2, levelSpecV2 } from '@clube/games';

/** Stage of a part: "T2.3" → "T2". */
export const stageOf = (substage: string) => substage.split('.')[0] ?? substage;

export const stagePath = (stage: string) => `/student/trail/${stage}`;
export const partCardPath = (substage: string) => `/student/trail/part/${substage}`;
/** `fromCard`: the student has just seen the card (the API remembers it). */
export const partPlayPath = (substage: string, fromCard = false) =>
  `/student/trail/part/${substage}/play${fromCard ? '?card=1' : ''}`;

/** Parts with sounds to listen to: the sound must be on (SoundGate). */
export function needsListening(substage: string, version: string = activeVersionOf(stageOf(substage))): boolean {
  // content 2.0: a level with a family to listen to (T4.8 is by ear in 2.0, stems in 1.0); the
  // version the stage plays now, unless said
  if (version === '2.0' && isPlayableV2(substage, 1)) {
    return levelSpecV2(substage, 1)!.recipe.some((line) => line.family.game === 'listen');
  }
  const part = findSubstage(substage)?.substage;
  return part?.game === 'listen' || part?.game === 'mixed';
}
