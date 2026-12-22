import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useDailyChallenge } from '../api/generated';
import { Alert, Button, Heading, Icon } from '../components/atoms';
import { StudentTemplate } from '../components/templates';
import { weekdayDayMonth } from '../game-text/date-text';
import { gameName, substageTitle } from '../game-text/trail-text';

/** A big number with its line ("10 perguntas, iguais para a turma toda."). */
function Fact({ value, line }: { value: number; line: string }) {
  return (
    <p className="flex items-baseline gap-3 text-lg leading-7">
      <span className="min-w-10 text-[32px] leading-9 font-extrabold">{value}</span>
      <span>{line}</span>
    </p>
  );
}

/**
 * Before the Desafio do dia: the subject of the day, the rules (10 questions, 1 try) and how
 * many classmates played. No ranking: each student sees only their own result.
 */
export function ChallengePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const challenge = useDailyChallenge();
  const c = challenge.data;

  return (
    <StudentTemplate back={{ to: '/student', label: t('trail.backHome') }} crumb={t('modes.challenge.name')}>
      {challenge.isError && <Alert>{t('modes.challenge.loadError')}</Alert>}
      {c && !c.substage && <p className="text-lg text-texto-secundario">{t('modes.challenge.none')}</p>}
      {c?.substage && (
        <>
          <div className="flex flex-col gap-2">
            <span className="text-base leading-6 font-bold tracking-wide text-texto-secundario uppercase">
              {weekdayDayMonth(c.date)}
            </span>
            <Heading level={1} size="page">
              {substageTitle(t, c.substage)}
            </Heading>
            <p className="text-lg leading-7 text-texto-secundario">
              {t('modes.challenge.about', { stage: c.substage.split('.')[0] ?? '', game: gameName(t, c.game ?? '') })}
            </p>
          </div>
          <div className="flex flex-col gap-4 rounded-3xl border border-borda bg-superficie px-5 py-5">
            <Fact value={c.questionCount} line={t('modes.challenge.questionsLine')} />
            <Fact value={1} line={t('modes.challenge.triesLine')} />
            <p className="flex items-start gap-3 text-base leading-6 text-texto-secundario">
              <Icon name="info" size={22} />
              {t('modes.challenge.commonStage')}
            </p>
            <Fact
              value={c.classmatesPlayed}
              line={t('modes.challenge.classmatesToday', { count: c.classmatesPlayed })}
            />
          </div>
          {c.played?.canResume ? (
            <>
              <p role="status" className="text-lg leading-7 font-semibold">
                {t('modes.challenge.inProgress')}
              </p>
              <Button variant="accent" fullWidth onClick={() => void navigate('/student/challenge/play')}>
                {t('modes.challenge.resume')}
              </Button>
            </>
          ) : c.played ? (
            <p role="status" className="text-lg leading-7 font-semibold">
              {c.played.finished
                ? t('modes.challenge.played', { correct: c.played.correctCount, total: c.played.total })
                : t('modes.challenge.left')}{' '}
              {t('modes.challenge.tomorrow')}
            </p>
          ) : (
            <Button variant="accent" fullWidth onClick={() => void navigate('/student/challenge/play')}>
              {t('modes.challenge.start')}
            </Button>
          )}
        </>
      )}
    </StudentTemplate>
  );
}
