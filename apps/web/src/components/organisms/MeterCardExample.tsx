import {
  type MeterScore,
  type PulseDiagram,
  type Sound,
  levelSpec,
  levelsOf,
  loudestOfFour,
  measuresSound,
  metricSound,
} from '@clube/games';
import { type MeterNote, timeSignature } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../../audio/sounds';
import { pulsesLabel, scoreLabel } from '../../game-text/meter-text';
import { useListen } from '../../settings/sound-notice';
import { Button, Icon } from '../atoms';
import { MeterScoreView, PulseDiagramView } from '../molecules';

const n = (figure: MeterNote['figure'], more: Partial<MeterNote> = {}): MeterNote => ({ figure, rest: false, ...more });
const r = (figure: MeterNote['figure']): MeterNote => ({ figure, rest: true });
const q = n('quarter');
const e = n('eighth');
const T24 = timeSignature(2);
const T34 = timeSignature(3);
const T44 = timeSignature(4);

/** A card's drawing: a written stretch or marks of the pulse, and what it plays. */
interface CardDrawing {
  score?: MeterScore;
  pulses?: PulseDiagram;
  sound?: () => Sound;
}

/**
 * What each card of T6 (CARTOES-PEDAGOGICOS.md) shows: one solved example, written with the same
 * drawing as the questions; the cards about listening also play it (2 clicks, then the bar).
 */
const DRAWN: Readonly<Record<string, CardDrawing>> = {
  identificar_barras_e_contar_compassos: {
    score: { time: T34, notes: [q, q, q, n('half'), q, n('half', { dotted: true })], bars: [3, 5], end: 'final' },
  },
  localizar_acento: {
    pulses: { marks: ['strong', 'plain', 'plain', 'plain'] },
    sound: () => loudestOfFour(0, 'tick'),
  },
  interpretar_agrupamento: {
    pulses: { marks: ['strong', 'weak', 'medium', 'weak', 'strong', 'weak', 'medium', 'weak'], group: 4, bars: true },
    sound: () => metricSound(4, 'tick'),
  },
  interpretar_formula: { score: { time: T34, notes: [q, q, q], bars: [], end: 'final' } },
  relacionar_compasso_e_subdivisao: { score: { time: T24, notes: [q, e, e], bars: [], end: 'final' } },
  generalizar_unidades_compasso_simples: {
    score: { time: timeSignature(3, 8), notes: [e, e, e], bars: [], end: 'final' },
  },
  completar_inteiros: { score: { time: T34, notes: [q, n('half')], bars: [], end: 'final' } },
  completar_meios_tempos: { score: { time: T24, notes: [q, e, e], bars: [], end: 'final' } },
  completar_com_pausas: {
    score: { time: T34, notes: [q, r('quarter'), q], bars: [], end: 'final' },
    sound: () => measuresSound([q, r('quarter'), q], T34),
  },
  identificar_e_quantificar_erro_de_duracao: { score: { time: T24, notes: [n('half'), q], bars: [], end: 'none' } },
  organizar_grafia_metrica: {
    score: { time: T44, notes: [e, e, e, e, q, q], bars: [], end: 'final' },
  },
  somar_e_ouvir_ligadura: {
    score: { time: T44, notes: [n('quarter', { tie: true }), q, n('half')], bars: [], end: 'final' },
    sound: () => measuresSound([n('quarter', { tie: true }), q, n('half')], T44),
  },
  interpretar_ligadura_entre_compassos: {
    score: { time: T34, notes: [q, q, n('quarter', { tie: true }), q, q, q], bars: [3], end: 'final' },
    sound: () => measuresSound([q, q, n('quarter', { tie: true }), q, q, q], T34),
  },
  determinar_valor_pontuado: {
    score: { time: T34, notes: [n('half', { dotted: true })], bars: [], end: 'final' },
  },
  aplicar_ponto_no_compasso: {
    score: { time: T34, notes: [n('quarter', { dotted: true }), e, q], bars: [], end: 'final' },
    sound: () => measuresSound([n('quarter', { dotted: true }), e, q], T34),
  },
  distinguir_binario_ternario: {
    pulses: { marks: ['strong', 'weak', 'weak', 'strong', 'weak', 'weak'], group: 3, bars: true },
    sound: () => metricSound(3, 'tick'),
  },
  distinguir_binario_ternario_quaternario: {
    pulses: { marks: ['strong', 'weak', 'medium', 'weak'], group: 4, numbers: true },
    sound: () => metricSound(4, 'tick'),
  },
  reconstruir_ritmo_em_metrica: {
    score: { time: T34, notes: [q, r('quarter'), e, e], bars: [], end: 'final' },
    sound: () => measuresSound([q, r('quarter'), e, e], T34),
  },
  integrar_compasso: {
    score: { time: T24, notes: [q, e, e, n('quarter', { tie: true }), q], bars: [3], end: 'final' },
  },
  transferir_conhecimentos_da_etapa: {
    score: { time: T44, notes: [n('half', { dotted: true }), q, q, r('quarter'), n('half')], bars: [2], end: 'final' },
  },
};

/** The objectives of a part, one per level. */
const objectivesOf = (substage: string) =>
  Array.from({ length: levelsOf(substage) }, (_, i) => levelSpec(substage, i + 1)?.objective ?? '');

/**
 * T6 · the cards of a part: one per level, each with a short text, a solved example and its
 * drawing (and its sound when the card is about listening). Nothing to answer, nothing scored.
 */
export function MeterCardExample({ substage }: { substage: string }) {
  return (
    <div className="flex flex-col gap-4">
      {objectivesOf(substage).map((objective) => (
        <ObjectiveCard key={objective} objective={objective} />
      ))}
    </div>
  );
}

function ObjectiveCard({ objective }: { objective: string }) {
  const { t } = useTranslation();
  const text = (part: 'title' | 'text' | 'example') =>
    (t as unknown as (key: string) => string)(`meter.cards.${objective}.${part}`);
  const askToListen = useListen();
  const drawn = DRAWN[objective];
  const play = async () => {
    if (!drawn?.sound) return;
    await stopSounds().catch(() => undefined);
    await playSound(drawn.sound()).catch(() => undefined);
  };
  return (
    <section className="flex flex-col gap-2 rounded-2xl border-2 border-borda p-4" aria-label={text('title')}>
      <h2 className="text-xl leading-7 font-extrabold">{text('title')}</h2>
      <p className="text-lg leading-7">{text('text')}</p>
      {drawn?.score && <MeterScoreView score={drawn.score} label={scoreLabel(t, drawn.score)} />}
      {drawn?.pulses && (
        <div className="flex justify-center rounded-2xl bg-superficie px-3 py-3 text-pauta md:rounded-3xl">
          <PulseDiagramView diagram={drawn.pulses} label={pulsesLabel(t, drawn.pulses)} />
        </div>
      )}
      <p className="text-lg leading-7">
        <strong>{t('rhythm.cards.exampleLabel')}:</strong> {text('example')}
      </p>
      {drawn?.sound && (
        <Button variant="secondary" fullWidth onClick={() => askToListen(() => void play())}>
          <span className="flex items-center justify-center gap-2">
            <Icon name="speaker" size={24} />
            {t('rhythm.cards.listen')}
          </span>
        </Button>
      )}
    </section>
  );
}
