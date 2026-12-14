import type { Sound } from '@clube/games';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { playSound } from '../audio/sounds';
import { Icon } from '../components/atoms';
import { ExampleCard, StaffCardExample } from '../components/organisms';
import { StudentTemplate } from '../components/templates';
import { cardText } from '../game-text/trail-text';
import { useListen } from '../settings/sound-notice';
import { partPlayPath, stageOf, stagePath } from './trail-paths';

const note = (pitch: string): Sound => ({ events: [{ at: 0, duration: 1.5, gain: 0.8, pitch, instrument: 'piano' }] });

/** Sounds to hear on a card: T1.2 a low and a high note (Sol3 and Dó6, the ends of the range). */
const CARD_SOUNDS: Readonly<Record<string, readonly { answer: 'low' | 'high'; sound: Sound }[]>> = {
  'T1.2': [
    { answer: 'low', sound: note('G3') },
    { answer: 'high', sound: note('C6') },
  ],
};

/** Buttons that play the sounds of a card. */
function CardSounds({ substage }: { substage: string }) {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState<number | undefined>();
  const listen = useListen();
  const sounds = CARD_SOUNDS[substage];
  if (!sounds) return null;
  return (
    <div className="flex gap-3">
      {sounds.map((s, i) => (
        <button
          key={s.answer}
          type="button"
          aria-pressed={playing === i}
          onClick={() =>
            listen(() => {
              setPlaying(i);
              void playSound(s.sound)
                .catch(() => undefined)
                .finally(() => setPlaying(undefined));
            })
          }
          className={[
            'flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl text-lg font-extrabold',
            playing === i ? 'bg-primaria text-texto-sobre-primaria' : 'border-2 border-primaria bg-fundo text-primaria',
          ].join(' ')}
        >
          <Icon name="speaker" size={24} />
          {t(`listen.answers.${s.answer}`)}
        </button>
      ))}
    </div>
  );
}

/**
 * The example card of a part ("Cartao-T2-3"), before its first round or when the student
 * asks to see it again. The texts come from the stage sheet (packages/i18n, trail.card).
 */
export function PartCardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { substage = '' } = useParams();
  const stage = stageOf(substage);
  const card = cardText(t, substage);

  return (
    <StudentTemplate
      back={{ to: stagePath(stage), label: t('trail.backStage') }}
      crumb={t('trail.crumbStage', { stage })}
    >
      {card ? (
        <ExampleCard
          substage={substage}
          title={card.title}
          text={card.text}
          example={stage === 'T3' ? <StaffCardExample substage={substage} /> : <CardSounds substage={substage} />}
          onStart={() => void navigate(partPlayPath(substage, true))}
        />
      ) : (
        <p className="text-texto-secundario">{t('trail.noCard')}</p>
      )}
    </StudentTemplate>
  );
}
