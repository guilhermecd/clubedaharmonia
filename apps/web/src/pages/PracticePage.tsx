import type { PracticeGame } from '@clube/games';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type PracticeStageDto, usePracticeOptions } from '../api/generated';
import { Alert, Button, Heading, Icon, Select } from '../components/atoms';
import { RadioCard, SwitchField } from '../components/molecules';
import { StudentTemplate } from '../components/templates';
import { stageTitle, substageTitle } from '../game-text/trail-text';
import { practicePartPath, practicePlayPath } from './practice-paths';

const chip =
  'flex min-h-toque-min min-w-14 items-center justify-center gap-1 rounded-2xl border-2 px-3 text-lg font-extrabold';

/**
 * Treino livre: a stage the student has opened and one of its games, or one of its parts alone
 * (done or not: a part done stays done on the trail and is trained here). 10 questions from the
 * parts already opened; never counts for the trail.
 */
export function PracticePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const options = usePracticeOptions();
  const stages = options.data?.stages ?? [];
  const lastOpen = [...stages].reverse().find((s) => s.open);
  const [chosen, setChosen] = useState<string>();
  const stage: PracticeStageDto | undefined = stages.find((s) => s.stage === (chosen ?? lastOpen?.stage));
  const [pickedGame, setGame] = useState<string>();
  const available = stage?.games.filter((g) => g.available) ?? [];
  const game = available.find((g) => g.game === pickedGame)?.game ?? available[0]?.game;
  // '' : every open part, by game; a part of another stage chosen before does not count
  const [pickedPart, setPart] = useState('');
  const part = stage?.parts.includes(pickedPart) ? pickedPart : '';

  return (
    <StudentTemplate back={{ to: '/student', label: t('trail.backHome') }} crumb={t('modes.practice.name')}>
      <div className="flex flex-col gap-1">
        <Heading level={1} size="page">
          {t('modes.practice.title')}
        </Heading>
        <p className="text-lg leading-7 text-texto-secundario">{t('modes.practice.intro')}</p>
      </div>
      {options.isError && <Alert>{t('modes.practice.loadError')}</Alert>}
      {options.data && !stage && <p className="text-lg leading-7 text-texto-secundario">{t('modes.practice.none')}</p>}
      {stage && (
        <>
          <section aria-labelledby="subject" className="flex flex-col gap-3">
            <Heading level={2} size="card" id="subject">
              {t('modes.practice.subject')}
            </Heading>
            <div className="flex flex-wrap gap-2">
              {stages.map((s) => (
                <button
                  key={s.stage}
                  type="button"
                  disabled={!s.open}
                  aria-pressed={s.stage === stage.stage}
                  aria-label={s.open ? s.stage : t('modes.practice.stageLocked', { stage: s.stage })}
                  onClick={() => {
                    setChosen(s.stage);
                    setPart('');
                  }}
                  className={[
                    chip,
                    s.stage === stage.stage
                      ? 'border-primaria bg-primaria text-texto-sobre-primaria'
                      : 'border-borda bg-fundo text-texto disabled:border-transparent disabled:bg-superficie disabled:text-texto-secundario',
                  ].join(' ')}
                >
                  {!s.open && <Icon name="lock" size={18} />}
                  {s.stage}
                </button>
              ))}
            </div>
            <p className="text-base leading-6 text-texto-secundario">
              {t('modes.practice.partsLine', { stage: stage.stage, title: stageTitle(t, stage.stage) })}
            </p>
          </section>

          <section aria-labelledby="part" className="flex flex-col gap-3">
            <Heading level={2} size="card" id="part">
              {t('modes.practice.part')}
            </Heading>
            <Select aria-labelledby="part" value={part} onChange={(e) => setPart(e.target.value)}>
              <option value="">{t('modes.practice.allParts')}</option>
              {stage.parts.map((p) => (
                <option key={p} value={p}>
                  {t('modes.practice.partOption', { part: p, title: substageTitle(t, p) })}
                </option>
              ))}
            </Select>
            {part && <p className="text-base leading-6 text-texto-secundario">{t('modes.practice.partLine')}</p>}
          </section>

          {/* a part plays its own games: the game is chosen only for the whole stage */}
          {!part && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-xl leading-7 font-bold">{t('modes.practice.game')}</legend>
              {stage.games.map((g) => (
                <RadioCard
                  key={g.game}
                  group="game"
                  title={t(`modes.practice.games.${g.game as PracticeGame}`)}
                  line={
                    g.available
                      ? t(`modes.practice.examples.${g.game as PracticeGame}`)
                      : g.blocked === 'notOpenYet'
                        ? t('modes.practice.notOpenYet')
                        : t('modes.practice.notInStage', { stage: stage.stage })
                  }
                  checked={g.game === game}
                  disabled={!g.available}
                  onChoose={() => setGame(g.game)}
                />
              ))}
            </fieldset>
          )}
          {/* not a game but a way to play one; off until the student passes the stage */}
          <SwitchField
            label={t('modes.practice.clock')}
            line={t('modes.practice.clockLine')}
            checked={false}
            disabled
          />

          <Button
            variant="accent"
            fullWidth
            disabled={!part && !game}
            onClick={() => {
              if (part) void navigate(practicePartPath(stage.stage, part));
              else if (game) void navigate(practicePlayPath(stage.stage, game));
            }}
          >
            {t('modes.practice.play')}
          </Button>
        </>
      )}
    </StudentTemplate>
  );
}
