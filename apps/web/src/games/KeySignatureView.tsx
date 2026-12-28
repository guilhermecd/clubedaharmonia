import type { KeySign, KeySignSymbol } from '@clube/theory';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Icon, type IconName } from '../components/atoms';
import { KeyStaffView, type StaffKeySign } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefWord, keySignatureFeedback, keySignatureText, keyWords, placeWord } from '../game-text/keysig-text';
import { type QuestionViewProps, resultOf } from './question-view';

/** The places a sign may go: from the space below the staff to the space above it. */
const LOWEST = -1;
const HIGHEST = 9;
/** A new sign starts on the middle line: the same place for every key signature, so it tells nothing. */
const START = 4;
const SIGN_GLYPH: Readonly<Record<KeySign, string>> = { sharp: '♯', flat: '♭' };

/** What the student has written, and what was written before each change (for "Desfazer"). */
interface Writing {
  signs: KeySignSymbol[];
  selected: number | undefined;
}

/**
 * T9 · Ponha na pauta of a key signature (AC31–AC36): the student writes it sign by sign on an
 * empty staff. Nothing tells how many signs or in which order: no slots; a sign is put with its
 * button (♯ or ♭), then moved up and down, to the left and to the right, taken out, and every change
 * can be undone before "Pronto". An empty key signature is sent with its own button, only when no
 * sign is written. A given first sign (AC32, AC34) is drawn, fixed, and never counts. Every action
 * has a button of 48 px or more (no dragging); on computers the arrow keys move the chosen sign.
 */
export function KeySignatureView(props: QuestionViewProps<'keySignature'>) {
  // the signs written start again at every question
  return <KeySignatureQuestionView key={props.game.current} {...props} />;
}

function KeySignatureQuestionView({ question, game, paused, frame }: QuestionViewProps<'keySignature'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const given = question.given ?? [];
  const [writing, setWriting] = useState<Writing>({ signs: [], selected: undefined });
  const [history, setHistory] = useState<Writing[]>([]);
  const { signs, selected } = writing;
  const open = !grade && game.pending === undefined && !paused;
  const chosen = selected === undefined ? undefined : signs[selected];

  const change = (next: Writing) => {
    if (!open) return;
    setHistory((h) => [...h, writing]);
    setWriting(next);
  };
  const add = (sign: KeySign) => change({ signs: [...signs, { sign, step: START }], selected: signs.length });
  const move = (by: 1 | -1) => {
    if (selected === undefined || !chosen) return;
    const step = Math.min(HIGHEST, Math.max(LOWEST, chosen.step + by));
    if (step === chosen.step) return;
    change({ signs: signs.map((s, i) => (i === selected ? { ...s, step } : s)), selected });
  };
  const shift = (by: 1 | -1) => {
    if (selected === undefined) return;
    const to = selected + by;
    if (to < 0 || to >= signs.length) return;
    const next = [...signs];
    [next[selected], next[to]] = [next[to]!, next[selected]!];
    change({ signs: next, selected: to });
  };
  const remove = () => {
    if (selected === undefined) return;
    const next = signs.filter((_, i) => i !== selected);
    change({ signs: next, selected: next.length === 0 ? undefined : Math.min(selected, next.length - 1) });
  };
  const undo = () => {
    if (!open || history.length === 0) return;
    setWriting(history.at(-1)!);
    setHistory((h) => h.slice(0, -1));
  };
  const send = (written: readonly KeySignSymbol[]) => {
    if (open) game.answer({ keySigns: written.map(({ sign, step }) => ({ sign, step })) });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const moves: Record<string, () => void> = {
        ArrowUp: () => move(1),
        ArrowDown: () => move(-1),
        ArrowLeft: () => shift(-1),
        ArrowRight: () => shift(1),
      };
      const action = moves[event.key];
      if (action && selected !== undefined) {
        event.preventDefault();
        action();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const written = grade && 'keySigns' in grade.answer ? grade.answer.keySigns : undefined;
  const right = grade?.result.correctSigns;
  const result = grade ? resultOf(grade.result) : undefined;
  const drawnSigns: StaffKeySign[] = [
    ...given.map((s) => ({ ...s, tone: 'plain' as const })),
    ...(written ?? signs).map((s, i) => ({
      ...s,
      tone: written
        ? result === 'correct'
          ? ('correct' as const)
          : ('tapped' as const)
        : i === selected
          ? ('moving' as const)
          : ('plain' as const),
    })),
  ];
  const signsWords = (list: readonly KeySignSymbol[]) =>
    list.length === 0 ? t('keysig.write.nothing') : keyWords(t, list);
  const staff = (
    <>
      <KeyStaffView
        staff={{ clef: question.clef, signs: [], notes: [] }}
        keySigns={drawnSigns}
        // a sign can be moved to the spaces above and below: the staff keeps their room from the start;
        // converting (two staves), it only grows when a sign goes there, so 360x800 still fits
        tall={!question.source}
        label={t('keysig.write.staffLabel', {
          clef: clefWord(t, question.clef),
          signs: signsWords([...given, ...(written ?? signs)]),
        })}
      />
      {right && result !== 'correct' && (
        <KeyStaffView
          staff={{ clef: question.clef, signs: [], notes: [] }}
          keySigns={right.map((s) => ({ ...s, tone: 'correct' as const }))}
          label={`${t('keysig.write.theRight')}: ${signsWords(right)}`}
        />
      )}
      <p aria-live="polite" className="sr-only">
        {open && chosen && selected !== undefined
          ? t('keysig.write.selected', {
              number: given.length + selected + 1,
              sign: t(`keysig.signName.${chosen.sign}`),
              place: placeWord(t, chosen.step),
            })
          : ''}
      </p>
    </>
  );
  const source = question.source && (
    <div className="mx-auto w-full max-w-[280px]">
      <KeyStaffView
        staff={{ clef: question.source.clef, signs: question.source.signs, notes: [] }}
        label={`${t('keysig.write.source', { clef: clefWord(t, question.source.clef) })}: ${keyWords(t, question.source.signs)}`}
      />
    </div>
  );

  const tool = (icon: IconName, label: string, onClick: () => void, disabled: boolean) => (
    <button
      type="button"
      aria-label={label}
      disabled={!open || disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="flex min-h-14 min-w-12 flex-1 items-center justify-center rounded-xl border-2 border-primaria bg-fundo text-primaria transition-transform enabled:active:scale-[0.97] disabled:opacity-40"
    >
      <Icon name={icon} size={28} />
    </button>
  );
  const controls: ReactNode = !grade && (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        {(['sharp', 'flat'] as const).map((sign) => (
          <button
            key={sign}
            type="button"
            disabled={!open || signs.length + given.length >= 7}
            onClick={() => add(sign)}
            className="flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-primaria bg-fundo px-2 text-lg leading-6 font-extrabold text-primaria transition-transform enabled:active:scale-[0.97] disabled:opacity-40"
          >
            <Icon name="plus" size={20} />
            {t(`keysig.write.${sign}`)}
          </button>
        ))}
      </div>
      {signs.length > 0 && (
        <div role="group" aria-label={t('keysig.write.written')} className="flex flex-wrap gap-2">
          {given.map((s, i) => (
            <span
              key={`g${i}`}
              className="flex min-h-12 items-center rounded-xl border-2 border-borda px-3 text-base leading-6 font-bold text-texto-secundario"
            >
              {`${t('keysig.write.chip', { number: i + 1, sign: SIGN_GLYPH[s.sign], place: placeWord(t, s.step) })} (${t('keysig.write.given')})`}
            </span>
          ))}
          {signs.map((s, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === selected}
              disabled={!open}
              onClick={() => setWriting({ signs, selected: i })}
              className={`flex min-h-12 items-center rounded-xl border-2 px-3 text-base leading-6 font-bold ${
                i === selected
                  ? 'border-primaria bg-item-ativo ring-4 ring-primaria ring-inset'
                  : 'border-borda bg-fundo'
              }`}
            >
              {t('keysig.write.chip', {
                number: given.length + i + 1,
                sign: SIGN_GLYPH[s.sign],
                place: placeWord(t, s.step),
              })}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {tool('arrow-up', t('keysig.write.up'), () => move(1), !chosen || chosen.step >= HIGHEST)}
        {tool('arrow-down', t('keysig.write.down'), () => move(-1), !chosen || chosen.step <= LOWEST)}
        {tool('back', t('keysig.write.left'), () => shift(-1), selected === undefined || selected === 0)}
        {tool(
          'forward',
          t('keysig.write.right'),
          () => shift(1),
          selected === undefined || selected >= signs.length - 1,
        )}
        {tool('close', t('keysig.write.remove'), remove, selected === undefined)}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={undo} disabled={!open || history.length === 0} className="min-h-14 flex-1">
          <span className="flex items-center justify-center gap-2">
            <Icon name="review" size={22} />
            {t('keysig.write.undo')}
          </span>
        </Button>
        {given.length === 0 && (
          <Button
            variant="secondary"
            onClick={() => send([])}
            disabled={!open || signs.length > 0}
            className="min-h-14 flex-1"
          >
            {t('keysig.write.empty')}
          </Button>
        )}
        <Button onClick={() => send(signs)} disabled={!open || signs.length === 0} className="min-h-14 flex-[2]">
          {t('keysig.write.ready')}
        </Button>
      </div>
    </div>
  );

  const text = keySignatureText(t, question);
  const feedback = grade && result && right && keySignatureFeedback(t, question, result, written ?? [], right);
  return (
    <RoundTemplate
      {...frame}
      question={text.title}
      questionHint={grade ? undefined : text.hint}
      stimulus={source ?? staff}
      // converting: the key signature to copy and the staff to write on are both on the screen
      tight={Boolean(grade || question.source)}
      answers={
        <>
          {source && staff}
          {controls}
        </>
      }
      feedback={
        feedback &&
        result && (
          <Feedback key={current} result={result} title={feedback.title} line={feedback.line} onContinue={game.next} />
        )
      }
    />
  );
}
