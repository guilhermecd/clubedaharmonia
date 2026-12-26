import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ExampleCard, PartCardExample } from '../components/organisms';
import { StudentTemplate } from '../components/templates';
import { cardText, partGoal } from '../game-text/trail-text';
import { partPlayPath, stageOf, stagePath } from './trail-paths';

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
          goal={partGoal(t, substage)}
          example={<PartCardExample substage={substage} />}
          onStart={() => void navigate(partPlayPath(substage, true))}
        />
      ) : (
        <p className="text-texto-secundario">{t('trail.noCard')}</p>
      )}
    </StudentTemplate>
  );
}
