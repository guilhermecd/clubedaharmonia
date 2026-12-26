/** Path of a Treino livre round of one game of a stage. */
export const practicePlayPath = (stage: string, game: string) => `/student/practice/play?stage=${stage}&game=${game}`;

/**
 * Path of a Treino livre round of one part. `fromTrail`: opened from the stage screen ("Treinar" on
 * a part done), so the round goes back there.
 */
export const practicePartPath = (stage: string, substage: string, fromTrail = false) =>
  `/student/practice/play?stage=${stage}&part=${substage}${fromTrail ? '&from=trail' : ''}`;
