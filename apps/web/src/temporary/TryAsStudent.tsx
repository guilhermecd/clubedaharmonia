/**
 * TEMPORARY (decided 13/12/2026, moved to the class screen on 14/12/2026): the teacher plays a
 * round as a student would, until any part of the trail can be tried. The API marks these
 * rounds as `is_teacher_trial`, out of every report. To remove it: delete this folder
 * (src/temporary), its uses (ClassroomPage, LightningRoundPage, router) and the
 * `temporaryPlay` texts in packages/i18n.
 */
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button, Card } from '../components/atoms';
import { LIGHTNING_T3_PATH } from './trial-paths';

export function TryAsStudent({ classroomId }: { classroomId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-base text-texto-secundario">{t('temporaryPlay.lightningHint')}</p>
      <Button
        variant="secondary"
        onClick={() => void navigate(`${LIGHTNING_T3_PATH}?classroom=${encodeURIComponent(classroomId)}`)}
      >
        {t('temporaryPlay.tryAsStudent')}
      </Button>
    </Card>
  );
}
