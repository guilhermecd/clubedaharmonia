import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useGetTrailStage } from '../api/generated';
import { Alert, LoadingText, ProgressBar } from '../components/atoms';
import { SoundCredits } from '../components/molecules';
import { SubstageList } from '../components/organisms';
import { StudentTemplate } from '../components/templates';
import { partCardPath, partPlayPath } from './trail-paths';
import { stageTitle } from '../game-text/trail-text';

/** One stage of the trail ("Etapa-T2"): its parts and where the student is. */
export function StagePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { stage = '' } = useParams();
  const detail = useGetTrailStage(stage);
  const substages = detail.data?.substages ?? [];
  const done = substages.filter((s) => s.state === 'done').length;

  return (
    <StudentTemplate
      back={{ to: '/student/trail', label: t('trail.backTrail') }}
      crumb={t('trail.crumbStage', { stage })}
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{stageTitle(t, stage)}</h1>
        {detail.data && (
          <>
            <p className="text-base leading-6 text-texto-secundario">
              {t('trail.partsDone', { done, total: substages.length })}
            </p>
            <ProgressBar value={done / substages.length} label={t('trail.stageBar')} />
          </>
        )}
      </div>
      {detail.isPending && <LoadingText />}
      {detail.isError && <Alert>{t('trail.loadError')}</Alert>}
      {detail.data && (
        <SubstageList
          substages={substages}
          onContinue={(s) =>
            void navigate(s.hasCard && !s.cardSeen ? partCardPath(s.substage) : partPlayPath(s.substage))
          }
        />
      )}
      {/* once, under the last part of the stage, never on each round's result */}
      {detail.data && <SoundCredits />}
    </StudentTemplate>
  );
}
