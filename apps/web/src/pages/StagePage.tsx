import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useGetTrailStage } from '../api/generated';
import { Alert, LoadingText, ProgressBar } from '../components/atoms';
import { GoalList, SoundCredits } from '../components/molecules';
import { SubstageList } from '../components/organisms';
import { StudentTemplate } from '../components/templates';
import { practicePartPath } from './practice-paths';
import { partStartPath } from './trail-paths';
import { stageGoals, stageTitle } from '../game-text/trail-text';

/**
 * One stage of the trail ("Etapa-T2"): its parts, where the student is and what the stage trains
 * (above the parts until one is done, then under them, so "Continuar" stays in view on the phone).
 */
export function StagePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { stage = '' } = useParams();
  const detail = useGetTrailStage(stage);
  const substages = detail.data?.substages ?? [];
  const done = substages.filter((s) => s.state === 'done').length;
  const started = done > 0;
  // a stage not open here has no part: "em breve", reached only by its address
  const built = substages.length > 0;
  const goals = <GoalList boxed title={t('trail.goals.stageTitle')} items={stageGoals(t, stage)} />;

  return (
    <StudentTemplate
      back={{ to: '/student/trail', label: t('trail.backTrail') }}
      crumb={t('trail.crumbStage', { stage })}
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{stageTitle(t, stage)}</h1>
        {built && (
          <>
            <p className="text-base leading-6 text-texto-secundario">
              {t('trail.partsDone', { done, total: substages.length })}
            </p>
            <ProgressBar value={done / substages.length} label={t('trail.stageBar')} />
          </>
        )}
      </div>
      {/* before the first part is done, the goals open the stage; after that "Continuar" comes first */}
      {built && !started && goals}
      {detail.data && !built && <p className="text-lg leading-7 text-texto-secundario">{t('trail.stageComingSoon')}</p>}
      {detail.isPending && <LoadingText />}
      {detail.isError && <Alert>{t('trail.loadError')}</Alert>}
      {built && (
        <SubstageList
          substages={substages}
          onContinue={(s) => void navigate(partStartPath(s))}
          trainPath={(s) => practicePartPath(stage, s.substage, true)}
        />
      )}
      {detail.data && started && goals}
      {/* once, at the end of the stage screen, never on each round's result */}
      {built && <SoundCredits />}
    </StudentTemplate>
  );
}
