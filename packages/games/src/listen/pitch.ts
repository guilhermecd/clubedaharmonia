/** Names of the 12 pitches for the sampler, only to play them (never shown). */
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Name for the sampler of a MIDI note ("C4" for 60), only to play it (never shown). */
export const pitchName = (midi: number) => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;

/** Notes of `pitchName` back to MIDI, for tests. */
export function midiOfPitchName(name: string): number {
  const match = /^([A-G]#?)(-?\d)$/.exec(name)!;
  return (Number(match[2]) + 1) * 12 + NAMES.indexOf(match[1]!);
}
