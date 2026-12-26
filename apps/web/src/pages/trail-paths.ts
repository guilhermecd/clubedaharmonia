import { findSubstage, isPlayableLevel, levelSpec, levelsOf } from '@clube/games';

/** Stage of a part: "T2.3" → "T2". */
export const stageOf = (substage: string) => substage.split('.')[0] ?? substage;

export const stagePath = (stage: string) => `/student/trail/${stage}`;
export const partCardPath = (substage: string) => `/student/trail/part/${substage}`;
/** `fromCard`: the student has just seen the card (the API remembers it). */
export const partPlayPath = (substage: string, fromCard = false) =>
  `/student/trail/part/${substage}/play${fromCard ? '?card=1' : ''}`;

/**
 * Where a part starts: its card the first time (when it has one and the student has not seen it),
 * otherwise the round. The stage screen and "Continuar: <parte>" follow the same rule.
 */
export const partStartPath = (part: { substage: string; hasCard: boolean; cardSeen: boolean }) =>
  part.hasCard && !part.cardSeen ? partCardPath(part.substage) : partPlayPath(part.substage);

/** Parts with sounds to listen to: the sound must be on (SoundGate). */
export function needsListening(substage: string): boolean {
  // a level with a family to listen to
  if (isPlayableLevel(substage, 1)) {
    return levelSpec(substage, 1)!.recipe.some((line) => line.family.game === 'listen');
  }
  const part = findSubstage(substage)?.substage;
  return part?.game === 'listen' || part?.game === 'mixed';
}

/**
 * Whether some level of a part has sound to listen to: the Desafio do dia asks the levels the class
 * has passed, not only level 1.
 */
export function mayNeedListening(substage: string): boolean {
  const levels = Array.from({ length: levelsOf(substage) }, (_, i) => i + 1).filter((l) =>
    isPlayableLevel(substage, l),
  );
  if (levels.length === 0) return needsListening(substage);
  return levels.some((l) => levelSpec(substage, l)!.recipe.some((line) => line.family.game === 'listen'));
}
