const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'] as const;

/**
 * A degree of a scale, from 1 to 8, as each place writes it: Roman under the staff, a plain number on a
 * key. It tells only the place in the scale, never a sign: the 3rd note of a minor scale is III, not ♭III
 * (César and Renan, 02/01/2027).
 */
export const degreeText = (position: number, where: 'staff' | 'key'): string =>
  where === 'staff' ? ROMAN[position - 1]! : String(position);
