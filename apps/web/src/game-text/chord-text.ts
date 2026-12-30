/**
 * Triads and their symbols: the words of the questions, options, drawings and feedback (sheet
 * `docs/trilha/T12-triades-e-cifras/FICHA.md`). Notes are said in Dó-Ré-Mi and symbols written in letters;
 * "Sol (G)" only where the letters are taught. The root is said by the spelling or told by the question:
 * never read from the lowest note, nor from a sound alone.
 */
import type {
  ChordClaim,
  ChordOption,
  ChordQuestion,
  ChordSymbol,
  ChordVisual,
  FindPrompt,
  HeardChord,
  ListenOption,
  ListenPrompt,
  ListenQuestion,
  NamedTriad,
  NoteName,
  PublicChordQuestion,
  PublicKeyPairsQuestion,
  PublicScaleSequenceQuestion,
  SymbolContext,
} from '@clube/games';
import {
  type Inversion,
  type Note,
  type PitchedNote,
  type Triad,
  type TriadQuality,
  TRIAD_PARTS,
  type TriadPart,
  formatNoteDual,
  formatTriadSymbol,
  isAmbiguousMark,
  qualityOfMark,
  triadNotes,
  triadOf,
  triadSemitones,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName, pitchName, spelledName } from './note-name';
import { noteOfName, scaleName } from './scale-name';

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;
type Result = 'correct' | 'partial' | 'wrong';
type Notes = readonly PitchedNote[];

// ---- names and symbols

/** "C♯m", "C/E": a symbol as the question writes it, in any of the marks. */
export const symbolText = ({ root, mark, bass }: ChordSymbol): string =>
  formatTriadSymbol({ root: noteOfName(root), mark, ...(bass ? { bass: noteOfName(bass) } : {}) });

/** "Ré maior", "Sol aumentado". */
export const triadName = (t: TFunction, { root, quality }: Triad): string =>
  tr(t)(`chord.triad.${quality}`, { root: noteName(root) });
const namedTriad = (t: TFunction, { root, quality }: NamedTriad): string =>
  triadName(t, { root: noteOfName(root), quality });

/** The triad a symbol stands for (`°` and `dim`: when the material says three notes). */
const triadOfSymbol = ({ root, mark }: ChordSymbol): Triad => ({
  root: noteOfName(root),
  quality: qualityOfMark(mark),
});

/** "Dó – Mi – Sol". */
export const chordNames = (notes: Notes): string => notes.map(pitchName).join(' – ');
/** "Dó, Mi e Sol". */
function listNames(t: TFunction, notes: readonly Note[]): string {
  const names = notes.map((n) => noteName(n));
  return [names.slice(0, -1).join(', '), names.at(-1)].join(tr(t)('chord.and'));
}
const triadList = (t: TFunction, triad: Triad) => listNames(t, triadNotes(triad));

const partWord = (t: TFunction, part: TriadPart) => tr(t)(`chord.parts.${part}`);
export const stateWord = (t: TFunction, inversion: Inversion) => tr(t)(`chord.states.${inversion}`);

/** "4 + 3". */
export const thirdsText = (semitones: readonly number[]): string => semitones.join(' + ');

/** What the material says of the symbols on the screen. */
export const contextText = (t: TFunction, context: SymbolContext): string => tr(t)(`chord.context.${context}`);

/** "Da fundamental: 3ª menor (3 semitons) e 5ª justa (7)." */
function sizes(t: TFunction, quality: TriadQuality): string {
  const [third, fifth] = triadSemitones(quality);
  return tr(t)(`chord.feedback.sizes.${quality}`, { third, fifth });
}
/** "Ré maior: Ré, Fá♯ e Lá." and its two distances. */
const whole = (t: TFunction, triad: Triad): string =>
  `${tr(t)('chord.feedback.notes', { triad: triadName(t, triad), names: triadList(t, triad) })} ${sizes(t, triad.quality)}`;

// ---- the questions (Relâmpago and Ache o erro)

const HINTS: Partial<Record<ChordQuestion['ask'], string>> = {
  presentation: 'time',
  markedPart: 'marked',
  intervals: 'fromRoot',
  quality: 'fromRoot',
  thirdsOfSymbol: 'thirds',
  rootOfNotes: 'reorder',
  bassOfNotes: 'lowFirst',
  state: 'lowFirst',
  sameState: 'lowFirst',
  symbolOfNotes: 'lowFirst',
  qualityInScale: 'scale',
  symbolInScale: 'scale',
};

/** Title and help line. */
export function chordQuestionText(t: TFunction, q: PublicChordQuestion): { title: string; hint?: string } {
  const f = tr(t);
  const v = q.visual;
  const title = f(`chord.asks.${q.ask}`, {
    part: q.part ? partWord(t, q.part) : '',
    triad: q.triad ? namedTriad(t, q.triad) : '',
    symbol: v?.type === 'symbol' ? symbolText(v.symbol) : '',
    state: q.inversion === undefined ? '' : stateWord(t, q.inversion),
    count: q.beats,
    marked: v?.type === 'excerpt' ? symbolText(v.symbols[v.marked]!) : '',
  });
  const hint = q.spot && q.ask !== 'wrongReading' ? 'cards' : HINTS[q.ask];
  return hint ? { title, hint: f(`chord.hints.${hint}`) } : { title };
}

/** An option drawn inside its button, with its number: a staff, a bar or a card of Ache o erro. */
export const isDrawnChord = (o: ChordOption): boolean => o.kind === 'staff' || o.kind === 'score' || o.kind === 'card';

/** The words of an option; a drawn one says what it shows, for screen readers. */
export function chordOptionText(t: TFunction, option: ChordOption, index: number): string {
  const f = tr(t);
  const numbered = (words: string) => `${f('chord.labels.card', { number: index + 1 })}: ${words}`;
  switch (option.kind) {
    case 'word':
      return f(`chord.words.${option.value}`);
    case 'name':
      return spelledName(option.name);
    case 'letter':
      return letterText(option.name);
    case 'symbol':
      return symbolText(option.symbol);
    case 'names':
      return chordNames(option.notes);
    case 'intervals':
      return f('chord.intervals', {
        third: f(`chord.third.${option.third.quality}`),
        fifth: f(`chord.fifth.${option.fifth.quality}`),
      });
    case 'thirds':
      return thirdsText(option.semitones);
    case 'fact':
      return f(`chord.facts.${option.fact}`, {
        name: option.name ? spelledName(option.name) : '',
        quality: option.quality ? f(`chord.qualityWord.${option.quality}`) : '',
      });
    case 'staff':
      return numbered(chordVisualLabel(t, { type: 'staff', clef: option.clef, notes: option.notes }));
    case 'score': {
      const attacks = option.score.notes.map((n) =>
        n.rest || !n.pitch
          ? f(`rhythm.rests.${n.figure}`)
          : `${chordNames([n.pitch, ...(n.above ?? [])])}, ${f(`rhythm.figures.${n.figure}`)}`,
      );
      return numbered(attacks.join('; '));
    }
    case 'card':
      return numbered(`${chordVisualLabel(t, option.visual)}, ${chordClaimText(t, option.claim)}`);
  }
}

/** "E♭": the letter of a note, with its sign. */
export const letterText = (name: NoteName): string => symbolText({ root: name, mark: 'major' });

/** What a card says of what it shows. */
export function chordClaimText(t: TFunction, claim: ChordClaim): string {
  const f = tr(t);
  switch (claim.type) {
    case 'symbol':
      return symbolText(claim.symbol);
    case 'rootIs':
      return f('chord.claims.rootIs', { name: spelledName(claim.name) });
    case 'triad':
      return namedTriad(t, claim.triad);
    case 'sameAs':
      return f('chord.claims.sameAs', { symbol: symbolText(claim.symbol) });
  }
}

/** Points in time, by their instant and height: what is drawn, not what it means. */
export function attacksLabel(t: TFunction, heights: readonly number[], together: boolean): string {
  const f = tr(t);
  const points = heights.map((h, i) => f('chord.labels.point', { instant: together ? 1 : i + 1, height: h + 1 }));
  return f('chord.labels.attacks', { points: points.join('; ') });
}

/** What a drawing shows, for screen readers (never the answer). */
export function chordVisualLabel(t: TFunction, v: ChordVisual): string {
  const f = tr(t);
  const names = (notes: Notes, marked: readonly number[]) =>
    notes
      .map((n, i) => (marked.includes(i) ? f('chord.labels.marked', { name: pitchName(n) }) : pitchName(n)))
      .join(', ');
  switch (v.type) {
    case 'names':
      return names(v.notes, v.marked === undefined ? [] : [v.marked]);
    case 'staff':
      return f('chord.labels.staff', {
        clef: f(`keysig.clefs.${v.clef}`),
        names: names(v.notes, v.marked === undefined ? [] : [v.marked]),
      });
    case 'attacks':
      return attacksLabel(t, v.heights, v.together);
    case 'symbol':
      return f('chord.labels.symbol', { symbol: symbolText(v.symbol) });
    case 'letter':
      return letterText(v.name);
    case 'note':
      return spelledName(v.name);
    case 'change':
      return f('chord.labels.change', { from: symbolText(v.from), to: symbolText(v.to) });
    case 'scale':
      return `${scaleName(t, v.tonic, v.mode)}: ${names(v.notes, v.marked)}`;
    case 'excerpt':
      return `${scaleName(t, v.tonic, v.mode)}: ${v.symbols
        .map((s, i) => (i === v.marked ? f('chord.labels.marked', { name: symbolText(s) }) : symbolText(s)))
        .join(', ')}`;
  }
}

/** The notes a drawing has as one chord, when it has them. */
export function notesOfChord(v: ChordVisual | undefined): Notes | undefined {
  if (v?.type === 'names' || v?.type === 'staff') return v.notes;
  if (v?.type === 'scale') return v.marked.length === 3 ? v.marked.map((i) => v.notes[i]!) : undefined;
  return undefined;
}

const triadShown = (notes: Notes | undefined) => (notes ? triadOf(notes.map((n) => n.note)) : undefined);
const part = (triad: Triad, name: TriadPart) => triadNotes(triad)[TRIAD_PARTS.indexOf(name)]!;

/** "Mi está no baixo: é a terça de Dó." */
function bassLine(t: TFunction, triad: Triad, inversion: Inversion): string {
  return tr(t)(inversion === 0 ? 'chord.feedback.bassRoot' : 'chord.feedback.bass', {
    note: noteName(triadNotes(triad)[inversion]),
    part: partWord(t, TRIAD_PARTS[inversion]!),
    root: noteName(triad.root),
  });
}

/** What a symbol of any material means, once the material said it. */
function symbolLine(t: TFunction, symbol: ChordSymbol): string {
  const triad = triadOfSymbol(symbol);
  return tr(t)(`chord.feedback.mark.${triad.quality}`, {
    symbol: symbolText(symbol),
    triad: triadName(t, triad),
  });
}

/** The line of the feedback: what is right, and why. */
export function chordFeedbackLine(t: TFunction, q: PublicChordQuestion, rightIndex: number): string {
  const f = tr(t);
  const fb = (key: string, values?: Record<string, unknown>) => f(`chord.feedback.${key}`, values);
  const right = q.options[rightIndex]!;
  const v = q.visual;
  const shown = triadShown(notesOfChord(v));
  const symbol = v?.type === 'symbol' ? v.symbol : undefined;
  const answer = isDrawnChord(right) ? '' : chordOptionText(t, right, rightIndex);
  const onCard = (line: string) => `${fb('card', { number: rightIndex + 1 })} ${line}`;
  switch (q.ask) {
    case 'stacksInThirds':
      return fb('stacks', {
        names:
          right.kind === 'names'
            ? listNames(
                t,
                right.notes.map((n) => n.note),
              )
            : '',
      });
    case 'presentation':
      return right.kind === 'word' ? fb(`time.${right.value}`) : '';
    case 'markedPart':
    case 'noteOfPart': {
      if (!shown) return '';
      const asked = q.part ?? (right.kind === 'word' ? (right.value as TriadPart) : 'root');
      return asked === 'root'
        ? fb('isRoot', { note: noteName(shown.root) })
        : fb('isPart', { note: noteName(part(shown, asked)), part: partWord(t, asked), root: noteName(shown.root) });
    }
    case 'letterOfNote':
    case 'noteOfLetter': {
      const name = right.kind === 'letter' || right.kind === 'name' ? right.name : undefined;
      if (!name) return '';
      return fb(name.sign === 'none' ? 'letter' : 'letterSigned', { note: formatNoteDual(noteOfName(name)) });
    }
    case 'intervals':
    case 'quality':
      return shown ? whole(t, shown) : '';
    case 'notesOfTriad':
      return q.triad ? whole(t, { root: noteOfName(q.triad.root), quality: q.triad.quality }) : '';
    case 'notesOfSymbol':
    case 'staffOfSymbol': {
      if (!symbol) return '';
      const triad = triadOfSymbol(symbol);
      if (!symbol.bass) return whole(t, triad);
      return fb('withBass', {
        symbol: symbolText(symbol),
        triad: triadName(t, triad),
        bass: spelledName(symbol.bass),
      });
    }
    case 'symbolOfNotes':
      if (!shown || right.kind !== 'symbol') return '';
      return right.symbol.bass
        ? fb('withBass', { symbol: answer, triad: triadName(t, shown), bass: spelledName(right.symbol.bass) })
        : fb('symbol', { names: triadList(t, shown), triad: triadName(t, shown), symbol: answer });
    case 'newThird':
      return shown ? fb('newThird', { from: noteName(part(shown, 'third')), to: answer }) : '';
    case 'wrongLabel':
    case 'wrongStaff': {
      if (right.kind !== 'card' || right.claim.type !== 'symbol') return '';
      const triad = triadOfSymbol(right.claim.symbol);
      return onCard(fb('written', { symbol: symbolText(right.claim.symbol), names: triadList(t, triad) }));
    }
    case 'thirdsOfSymbol':
      return symbol ? fb(`stacked.${qualityOfMark(symbol.mark)}`, { triad: triadName(t, triadOfSymbol(symbol)) }) : '';
    case 'operation': {
      if (v?.type !== 'change') return '';
      const [from, to] = [triadOfSymbol(v.from), triadOfSymbol(v.to)];
      const moved = (['third', 'fifth'] as const).find((p) => noteName(part(from, p)) !== noteName(part(to, p)));
      return moved
        ? fb('moved', {
            part: partWord(t, moved),
            from: noteName(part(from, moved)),
            to: noteName(part(to, moved)),
          })
        : '';
    }
    case 'spellPart':
      return symbol && q.part
        ? fb('spelled', {
            part: partWord(t, q.part),
            symbol: symbolText(symbol),
            note: answer,
            letter: right.kind === 'name' ? noteName({ letter: right.name.letter, accidental: 0 }) : '',
          })
        : '';
    case 'whatItTells':
      if (!symbol) return '';
      return isAmbiguousMark(symbol.mark) && q.context !== 'threeNotes'
        ? fb('ambiguous', { mark: symbolText(symbol).replace(letterText(symbol.root), '') })
        : symbolLine(t, symbol);
    case 'wrongReading': {
      if (right.kind !== 'card' || right.visual.type !== 'symbol') return '';
      const read = right.visual.symbol;
      return onCard(
        right.claim.type === 'rootIs'
          ? fb('signOfRoot', { symbol: symbolText(read), name: spelledName(read.root) })
          : symbolLine(t, read),
      );
    }
    case 'rootOfNotes':
      return shown ? fb('reordered', { names: triadList(t, shown), root: noteName(shown.root) }) : '';
    case 'bassOfNotes':
      if (!shown) return '';
      return fb(shown.inversion === 0 ? 'lowestRoot' : 'lowest', { note: answer, root: noteName(shown.root) });
    case 'state':
      return shown ? bassLine(t, shown, shown.inversion) : '';
    case 'sameState':
      return shown ? fb('sameState', { bass: noteName(triadNotes(shown)[shown.inversion]) }) : '';
    case 'bassOfInversion':
      return q.inversion === undefined
        ? ''
        : fb('bassOf', { part: partWord(t, TRIAD_PARTS[q.inversion]!), note: answer });
    case 'qualityInScale':
    case 'symbolInScale': {
      if (v?.type !== 'scale') return '';
      const triad = shown ?? (right.kind === 'symbol' ? triadOfSymbol(right.symbol) : undefined);
      if (!triad) return '';
      const same = noteName(triad.root) === spelledName(v.tonic);
      return `${fb('fromScale', { names: triadList(t, triad), triad: triadName(t, triad) })}${
        same ? '' : ` ${fb('notTonic', { root: noteName(triad.root), tonic: spelledName(v.tonic) })}`
      }`;
    }
    case 'realization': {
      if (!symbol) return '';
      const bass = symbol.bass ?? symbol.root;
      return fb('realized', { bass: spelledName(bass), count: q.beats });
    }
    case 'factOfExcerpt':
      return v?.type === 'excerpt'
        ? fb('fact', {
            symbol: symbolText(v.symbols[v.marked]!),
            root: spelledName(v.symbols[v.marked]!.root),
            tonic: spelledName(v.tonic),
          })
        : '';
  }
}

/** The title of the feedback of any question about chords. */
export const chordFeedbackTitle = (t: TFunction, result: Result): string => tr(t)(`interval.feedback.${result}`);

// ---- Ache no instrumento

export type ChordFindPrompt = Extract<FindPrompt, { type: 'chord' | 'heardChord' }>;
export const isChordFind = (p: FindPrompt): p is ChordFindPrompt => p.type === 'chord' || p.type === 'heardChord';

export function chordFindText(t: TFunction, p: ChordFindPrompt): { title: string; hint: string } {
  const f = tr(t);
  const note = pitchName(p.from);
  if (p.type === 'heardChord') return { title: f('chord.find.heard'), hint: f('chord.find.heardHint', { note }) };
  return {
    title: f('chord.find.build', { symbol: symbolText(p.symbol) }),
    hint: f(p.anyOctave ? 'chord.find.anyOctaveHint' : 'chord.find.closedHint', { note }),
  };
}

export function chordFindFeedback(
  t: TFunction,
  p: ChordFindPrompt,
  result: Result,
  tapped: readonly number[],
  start: number | undefined,
  correctKeys: readonly number[],
): { title: string; line: string } {
  const f = tr(t);
  const title = chordFeedbackTitle(t, result);
  const some = result === 'partial' ? `${f('chord.find.oneRight')} ` : '';
  const extra = result === 'wrong' && tapped.length > correctKeys.length ? `${f('chord.find.tooMany')} ` : '';
  if (p.type === 'heardChord') {
    const [third, fifth] = [...correctKeys].sort((a, b) => a - b).map((k) => k - (start ?? k));
    return { title, line: `${some}${extra}${f('chord.find.distances', { third, fifth })}` };
  }
  const triad = triadOfSymbol(p.symbol);
  const line = p.symbol.bass
    ? f('chord.find.bass', { bass: spelledName(p.symbol.bass), triad: triadName(t, triad), names: triadList(t, triad) })
    : whole(t, triad);
  return { title, line: `${some}${extra}${line}` };
}

/** A drawn keyboard among others, for who does not see it: how far its lit keys are from its root. */
export function chordKeysLabel(t: TFunction, lit: readonly number[], number: number): string {
  const [root, third, fifth] = lit as [number, number, number];
  return tr(t)('chord.find.litKeys', { number, third: third - root, fifth: fifth - root });
}

// ---- Ponha na pauta

export const chordPlaceTitle = (t: TFunction, symbol: ChordSymbol): string =>
  tr(t)('chord.write.title', { symbol: symbolText(symbol) });

export function chordPlaceFeedback(t: TFunction, symbol: ChordSymbol, result: Result): { title: string; line: string } {
  const f = tr(t);
  const triad = triadOfSymbol(symbol);
  const line = f('chord.write.right', {
    third: noteName(part(triad, 'third')),
    fifth: noteName(part(triad, 'fifth')),
  });
  return {
    title: chordFeedbackTitle(t, result),
    line: result === 'partial' ? `${f('chord.write.partial')} ${line}` : line,
  };
}

// ---- Pares and Monte a sequência

export const isChordPairs = (q: Pick<PublicKeyPairsQuestion, 'ask'>): boolean =>
  q.ask === 'noteLetters' || q.ask === 'sameChord';
export const chordPairsTitle = (t: TFunction, q: Pick<PublicKeyPairsQuestion, 'ask'>): string =>
  tr(t)(`chord.pairs.${q.ask}`);

/** "Lá = A; Dó = C": every link, and what it shows. */
export function chordPairsFeedback(
  t: TFunction,
  q: PublicKeyPairsQuestion,
  matches: readonly number[],
  words: (card: PublicKeyPairsQuestion['left'][number]) => string,
  result: Result,
): { title: string; line: string } {
  const f = tr(t);
  const list = q.left
    .map((card, i) => f('interval.pairs.equals', { left: words(card), right: words(q.right[matches[i]!]!) }))
    .join('; ');
  const signed = q.left.some((c) => c.kind === 'name' && c.name.sign !== 'none');
  const rule = q.ask === 'sameChord' ? 'sameChordRule' : signed ? 'signedRule' : undefined;
  return {
    title: chordFeedbackTitle(t, result),
    line: `${list}.${rule ? ` ${f(`chord.pairs.${rule}`)}` : ''}`,
  };
}

const CHORD_SEQUENCES = ['triadLetters', 'spellTriad', 'changeTriad', 'orderInversion', 'triadOfScale'] as const;
export const isChordSequence = (q: Pick<PublicScaleSequenceQuestion, 'ask'>): boolean =>
  (CHORD_SEQUENCES as readonly string[]).includes(q.ask);

export function chordSequenceText(t: TFunction, q: PublicScaleSequenceQuestion): { title: string; hint: string } {
  const f = tr(t);
  const first = q.slots[0];
  return {
    title: f(`chord.sequence.${q.ask}`, {
      symbol: q.chord ? symbolText(q.chord) : '',
      state: q.inversion === undefined ? '' : stateWord(t, q.inversion),
      note: first?.kind === 'name' ? pitchName(first.note) : '',
      scale: q.scale ? scaleName(t, q.scale, q.mode) : '',
    }),
    hint: f(`chord.sequence.${q.ask}Hint`),
  };
}

/** `row`: the whole right row, by its names. */
export function chordSequenceFeedback(
  t: TFunction,
  q: PublicScaleSequenceQuestion,
  result: Result,
  row: Notes,
): { title: string; line: string } {
  const f = tr(t);
  const title = chordFeedbackTitle(t, result);
  const names = listNames(
    t,
    row.map((n) => n.note),
  );
  if (q.ask === 'triadLetters')
    return { title, line: f('chord.sequence.lettersLine', { first: pitchName(row[0]!), names }) };
  if (q.ask === 'triadOfScale') return { title, line: f('chord.sequence.scaleLine', { names }) };
  if (!q.chord) return { title, line: names };
  const triad = triadOfSymbol(q.chord);
  return {
    title,
    line:
      q.inversion === undefined
        ? whole(t, triad)
        : `${f('chord.sequence.orderLine', { names })} ${bassLine(t, triad, q.inversion)}`,
  };
}

// ---- Ouça e responda

const CHORD_PROMPTS = [
  'soundsAndTime',
  'sameQuality',
  'whichMinorTriad',
  'whichLowerFifth',
  'whichHigherFifth',
  'triadQuality',
  'triadThirds',
  'triadKeys',
  'whatMoved',
  'bassPart',
  'whichInversion',
  'triadState',
  'chordOfBar',
] as const satisfies readonly ListenPrompt[];
export type ChordByEarPrompt = (typeof CHORD_PROMPTS)[number];
export const isChordByEar = (prompt: ListenPrompt): prompt is ChordByEarPrompt =>
  (CHORD_PROMPTS as readonly ListenPrompt[]).includes(prompt);

type HeardQuestion = Omit<ListenQuestion, 'correctIndex'>;

const chordTold = (t: TFunction, { root, quality }: HeardChord): string =>
  quality ? namedTriad(t, { root, quality }) : spelledName(root);

export function chordListenText(t: TFunction, q: HeardQuestion): { title: string; hint: string } {
  const f = tr(t);
  const { chord } = q;
  const told = chord ? { chord: chordTold(t, chord), root: spelledName(chord.root) } : {};
  const title = f(`listen.questions.${q.prompt}`, {
    ...told,
    state: chord?.inversion === undefined ? '' : stateWord(t, chord.inversion),
    bar: chord?.bar,
  });
  const hint =
    q.prompt === 'chordOfBar'
      ? 'bar'
      : chord
        ? 'root'
        : q.reference
          ? 'model'
          : q.prompt === 'triadKeys'
            ? 'keys'
            : 'listen';
  return { title, hint: f(`chord.hints.${hint}`, told) };
}

/** The line of the feedback by ear. */
export function chordListenLine(t: TFunction, q: HeardQuestion, right: ListenOption): string {
  const f = tr(t);
  const heard = (key: string, values?: Record<string, unknown>) => f(`chord.heard.${key}`, values);
  const number = q.options.indexOf(right) + 1;
  const told = q.chord?.quality ? { root: noteOfName(q.chord.root), quality: q.chord.quality } : undefined;
  switch (q.prompt) {
    case 'soundsAndTime':
      return right.kind === 'attacks'
        ? heard(right.together ? 'together' : 'inARow', { count: right.value.length })
        : '';
    case 'sameQuality':
    case 'whichMinorTriad':
    case 'whichLowerFifth':
    case 'whichHigherFifth':
      return heard(q.prompt, { number });
    case 'triadQuality':
    case 'whatMoved':
      return heard(String(right.value));
    case 'triadThirds': {
      const [low, high] = right.kind === 'thirds' ? right.value : [];
      return heard('thirds', { low: heard(`third_${low}`), high: heard(`third_${high}`) });
    }
    case 'triadKeys': {
      const lit = right.kind === 'keys' ? right.value.lit : [];
      return f('chord.find.distances', { third: lit[1]! - lit[0]!, fifth: lit[2]! - lit[0]! });
    }
    case 'bassPart':
      return told ? bassLine(t, told, inversionOf(right.value, ['partRoot', 'partThird', 'partFifth'])) : '';
    case 'triadState':
      return told ? bassLine(t, told, inversionOf(right.value, ['stateRoot', 'stateFirst', 'stateSecond'])) : '';
    case 'whichInversion':
      return told && q.chord?.inversion !== undefined
        ? `${heard('sound', { number })} ${bassLine(t, told, q.chord.inversion)}`
        : '';
    case 'chordOfBar':
      return right.kind === 'symbol'
        ? heard('bar', {
            bar: q.chord?.bar,
            triad: triadName(t, triadOfSymbol(right.value)),
            symbol: symbolText(right.value),
          })
        : '';
    default:
      return '';
  }
}

const inversionOf = (value: unknown, order: readonly string[]): Inversion => order.indexOf(String(value)) as Inversion;

/** The words of an option by ear: points in time, two thirds or a symbol. */
export function chordListenOption(
  t: TFunction,
  option: Extract<ListenOption, { kind: 'attacks' | 'thirds' | 'symbol' }>,
): string {
  if (option.kind === 'attacks') return attacksLabel(t, option.value, option.together);
  return option.kind === 'thirds' ? thirdsText(option.value) : symbolText(option.value);
}
