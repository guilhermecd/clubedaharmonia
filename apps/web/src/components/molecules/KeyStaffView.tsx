import type { KeyStaff } from '@clube/games';
import { pitchedNote } from '@clube/theory';
import { Staff, type StaffKeySign, type StaffNote } from './Staff';

/**
 * T9 · A staff with its header (clef, key signature, the time signature when told) and isolated
 * notes, each with the sign printed before it: the drawing of `KeyStaff`. The marked note is lit;
 * numbered notes have their number under them (AC05); the numbers of `regions` go under the parts
 * of the header (AC01, AC03). As an answer, it is drawn inside its button (`option`).
 */
export function KeyStaffView({
  staff,
  label,
  option = false,
  keySigns,
  tall = false,
}: {
  staff: KeyStaff;
  label: string;
  option?: boolean;
  /** The signs to draw in place of the staff's (the one being written, with its tones). */
  keySigns?: readonly StaffKeySign[];
  /** Room above and below for a sign moved to the outer spaces, so the staff does not jump (the builder). */
  tall?: boolean;
}) {
  const notes: StaffNote[] = staff.notes.map((n, i) => ({
    note: pitchedNote(n.letter, n.octave),
    sign: n.sign,
    ...(i === staff.marked ? { tone: 'lit' as const } : {}),
    ...(staff.numbered ? { label: String(i + 1) } : {}),
  }));
  return (
    <Staff
      notes={notes}
      clef={staff.clef}
      label={label}
      option={option}
      keySigns={keySigns ?? staff.signs}
      time={staff.time}
      regions={staff.regions}
      tall={tall}
      // only the header: a key signature to read takes less room than a staff of notes
      compact={!option && !keySigns && staff.notes.length === 0 && !staff.regions}
    />
  );
}
