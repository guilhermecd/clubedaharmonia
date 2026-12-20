import { findSubstage, isPlayableLevel, levelSpec } from '@clube/games';

/** Stage of a part: "T2.3" → "T2". */
export const stageOf = (substage: string) => substage.split('.')[0] ?? substage;

export const stagePath = (stage: string) => `/student/trail/${stage}`;
export const partCardPath = (substage: string) => `/student/trail/part/${substage}`;
/** `fromCard`: the student has just seen the card (the API remembers it). */
export const partPlayPath = (substage: string, fromCard = false) =>
  `/student/trail/part/${substage}/play${fromCard ? '?card=1' : ''}`;

/** Parts with sounds to listen to: the sound must be on (SoundGate). */
export function needsListening(substage: string): boolean {
  // a level with a family to listen to
  if (isPlayableLevel(substage, 1)) {
    return levelSpec(substage, 1)!.recipe.some((line) => line.family.game === 'listen');
  }
  const part = findSubstage(substage)?.substage;
  return part?.game === 'listen' || part?.game === 'mixed';
}
