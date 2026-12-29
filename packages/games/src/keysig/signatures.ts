/**
 * The key signature of each major scale of the trail: its altered names and its signs on a clef.
 */
import { type Clef, keySignatureOf, type KeySignSymbol, keySymbols, type Note } from '@clube/theory';
import { type ScaleId, tonicOf } from '../scale/scales';

/** The altered names of a key signature, in the order written (Ré: Fá♯, Dó♯). */
export const keyNames = (id: ScaleId): Note[] => keySignatureOf(tonicOf(id));

/** The signs of a key signature drawn on a clef. */
export const signsOf = (id: ScaleId, clef: Clef): KeySignSymbol[] => keySymbols(keyNames(id), clef);
