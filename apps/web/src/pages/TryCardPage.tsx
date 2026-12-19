import { findSubstage } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { ExampleCard, PartCardExample } from '../components/organisms';
import { StudentTemplate } from '../components/templates';
import { cardText } from '../game-text/trail-text';
import { stageOf } from './trail-paths';
import { levelFrom, tryLevelPath, tryPlayPath } from './trial-paths';

/** The card before a part, as the student sees it, for the teacher trying the part. */
export function TryCardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { classroomId, substage = '' } = useParams();
  const [search] = useSearchParams();
  const level = levelFrom(search, findSubstage(substage)?.substage.levels ?? 1);
  // ?version=2.0: the card of content 2.0, before it is switched on, and its round after it
  const version = search.get('version') ?? undefined;
  const card = cardText(t, substage, version);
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
        example={<PartCardExample substage={substage} version={version} />}
        onStart={() => void navigate(tryPlayPath(classroomId, substage, level, version))}
      />
    </StudentTemplate>
  );
}
