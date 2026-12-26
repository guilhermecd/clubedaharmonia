import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { ExampleCard, PartCardExample } from '../components/organisms';
import { StudentTemplate } from '../components/templates';
import { cardText, partGoal } from '../game-text/trail-text';
import { stageOf } from './trail-paths';
import { levelFrom, trialLevels, tryLevelPath, tryPlayPath, variantFrom } from './trial-paths';

/** The card before a part, as the student sees it, for the teacher trying the part. */
export function TryCardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { classroomId, substage = '' } = useParams();
  const [search] = useSearchParams();
  const level = levelFrom(search, trialLevels(substage));
  const variant = variantFrom(search, substage, level);
  const card = cardText(t, substage);
  if (!card) return <Navigate to={tryLevelPath(classroomId, substage)} replace />;
  return (
    <StudentTemplate
      back={{ to: tryLevelPath(classroomId, substage), label: t('trial.backToLevel') }}
      crumb={t('trail.crumbStage', { stage: stageOf(substage) })}
    >
      <ExampleCard
        substage={substage}
        title={card.title}
        text={card.text}
        goal={partGoal(t, substage)}
        example={<PartCardExample substage={substage} />}
        onStart={() => void navigate(tryPlayPath(classroomId, substage, level, variant))}
      />
    </StudentTemplate>
  );
}
