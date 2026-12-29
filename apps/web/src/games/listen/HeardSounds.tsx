import type { ListenQuestion } from '@clube/games';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { soundLength } from '../../audio/sounds';
import { HeardLengths, SoundButtons } from '../../components/molecules';
import { LENGTH_PROMPTS } from '../../game-text/sound-quality-text';

/**
 * The sounds of an Ouça e responda question: a button for each one, the line under them (heard,
 * sound off, failed) and, in T1.4 after the answer, how long each one lasted.
 */
export function HeardSounds({
  question,
  playing,
  onPlay,
  soundLine,
  answered,
}: {
  question: Pick<ListenQuestion, 'sounds' | 'prompt' | 'reference'>;
  playing: number | undefined;
  onPlay: (index: number) => void;
  soundLine: ReactNode;
  answered: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <SoundButtons count={question.sounds.length} playing={playing} onPlay={onPlay} reference={question.reference} />
      {soundLine}
      {answered && LENGTH_PROMPTS.has(question.prompt) && (
        // T1.4: only after the answer, how long each sound lasted ("veja os comprimentos")
        <HeardLengths
          lengths={question.sounds.map(soundLength)}
          names={question.sounds.map((_, i) => t('soundSequence.card', { number: i + 1 }))}
          label={t('listen.bars.heard')}
        />
      )}
    </>
  );
}
