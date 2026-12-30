import type { PublicQuestion } from '@clube/games';
import type { ComponentType } from 'react';
import { ChangesView } from './ChangesView';
import { ChordView } from './ChordView';
import { FillView } from './FillView';
import { FindView } from './FindView';
import { IntervalView } from './IntervalView';
import { KeyPairsView } from './KeyPairsView';
import { KeySequenceView } from './KeySequenceView';
import { KeySignatureView } from './KeySignatureView';
import { LightningView } from './LightningView';
import { ListenView } from './ListenView';
import { MeterView } from './MeterView';
import { NotePairsView } from './NotePairsView';
import { PathSequenceView } from './PathSequenceView';
import { PitchView } from './PitchView';
import { PairsView } from './PairsView';
import { PlaceView } from './PlaceView';
import type { QuestionViewProps } from './question-view';
import { RhythmPairsView } from './RhythmPairsView';
import { RhythmSequenceView } from './RhythmSequenceView';
import { RhythmSpotView } from './RhythmSpotView';
import { RhythmView } from './RhythmView';
import { SameNoteView } from './SameNoteView';
import { ScaleSequenceView } from './ScaleSequenceView';
import { SequenceView } from './SequenceView';
import { SoundSequenceView } from './SoundSequenceView';
import { SpotView } from './SpotView';
import { StatementView } from './StatementView';

type Kind = PublicQuestion['kind'];

/** How a kind of question is shown: its screen, and whether it starts afresh on every question. */
interface QuestionScreen<K extends Kind> {
  view: ComponentType<QuestionViewProps<K>>;
  /** Mounted again on every question (its own state starts empty). */
  fresh?: boolean;
}

/** Ouça e responda; T1 v2.0 (X2): two options chosen together have their own screen. */
function ListenScreen(props: QuestionViewProps<'listen'>) {
  return props.question.choose ? <ChangesView key={props.game.current} {...props} /> : <ListenView {...props} />;
}

/** Relâmpago: one screen for its four kinds (the same component from one question to the next). */
function LightningScreen<K extends 'staff' | 'staffText' | 'keyChoice' | 'name'>(props: QuestionViewProps<K>) {
  return <LightningView {...(props as unknown as QuestionViewProps<'staff' | 'staffText' | 'keyChoice' | 'name'>)} />;
}

/**
 * The screen of each kind of question. Every kind of `PublicQuestion` must be here (TypeScript
 * says which is missing): a new mechanic of T5–T12 adds its kind to `packages/games`, its view
 * in this folder and one line below.
 */
const SCREENS: { [K in Kind]: QuestionScreen<K> } = {
  find: { view: FindView },
  listen: { view: ListenScreen },
  spot: { view: SpotView },
  sameNote: { view: SameNoteView },
  place: { view: PlaceView },
  pairs: { view: PairsView },
  sequence: { view: SequenceView },
  keySequence: { view: KeySequenceView },
  statement: { view: StatementView },
  soundSequence: { view: SoundSequenceView, fresh: true },
  // Relâmpago: up to 4 answers under a staff, a lit key or a text
  staff: { view: LightningScreen },
  staffText: { view: LightningScreen },
  keyChoice: { view: LightningScreen },
  name: { view: LightningScreen },
  // T5 · Figuras e pausas
  rhythm: { view: RhythmView },
  rhythmSpot: { view: RhythmSpotView },
  rhythmPairs: { view: RhythmPairsView },
  fill: { view: FillView, fresh: true },
  rhythmSequence: { view: RhythmSequenceView, fresh: true },
  // T6 · Compasso simples (Relâmpago and Ache o erro about the bar)
  meter: { view: MeterView },
  // T7 · Tom e semitom (Relâmpago and Ache o erro; Pares of names; Monte o caminho)
  pitch: { view: PitchView },
  notePairs: { view: NotePairsView },
  pathSequence: { view: PathSequenceView, fresh: true },
  // T8 · Escala maior (Monte a sequência of names, steps and melodies)
  scaleSequence: { view: ScaleSequenceView, fresh: true },
  // T9 · Armaduras de clave (a key signature written; Pares of key signatures)
  keySignature: { view: KeySignatureView },
  keyPairs: { view: KeyPairsView },
  // T10 · Intervalos (Relâmpago and Ache o erro)
  noteInterval: { view: IntervalView },
  // Tríades e cifras (Relâmpago and Ache o erro)
  chord: { view: ChordView },
};

/** The screen of the question being asked. */
export function QuestionScreen(props: QuestionViewProps<Kind>) {
  const screen = SCREENS[props.question.kind] as QuestionScreen<Kind>;
  const View = screen.view;
  return screen.fresh ? <View key={props.game.current} {...props} /> : <View {...props} />;
}
