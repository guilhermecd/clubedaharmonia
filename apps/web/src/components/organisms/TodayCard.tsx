import { useTranslation } from 'react-i18next';
import type { ClassTodayDto } from '../../api/generated';
import { stageTitle, substageTitle } from '../../game-text/trail-text';
import { Card } from '../atoms';

/** "Desafio do dia de hoje": how many of the class finished it, and its part. */
export function TodayCard({ today }: { today: ClassTodayDto }) {
  const { t } = useTranslation();
  const stage = today.challengeSubstage?.split('.')[0];
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-sm leading-5 font-semibold text-texto-secundario">{t('teaching.today.title')}</span>
      <span className="text-3xl leading-9 font-extrabold text-texto">
        {t('teaching.today.played', { count: today.challengePlayed })}
        <span className="ml-1.5 text-lg font-semibold text-texto-secundario">
          {t('teaching.today.of', { total: today.enrolledCount })}
        </span>
      </span>
      <span className="text-sm leading-5 text-texto-secundario">
        {today.challengeSubstage && stage
          ? `${today.challengeSubstage} · ${substageTitle(t, today.challengeSubstage)} (${stageTitle(t, stage)})`
          : t('teaching.today.notYet')}
      </span>
    </Card>
  );
}
