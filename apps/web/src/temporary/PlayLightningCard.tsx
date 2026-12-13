/**
 * TEMPORARY (decided 13/12/2026): entry to the first round until the start screen exists.
 * Used in StudentHomePage and TeacherHomePage. To remove it: delete this folder
 * (src/temporary), its two uses and the `temporaryPlay` texts in packages/i18n.
 */
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button, Card } from '../components/atoms';

export const LIGHTNING_T3_PATH = '/play/lightning/t3';

/** `primary` where the screen already has an orange button (one orange button per screen). */
export function PlayLightningCard({ variant = 'accent' }: { variant?: 'accent' | 'primary' }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold text-texto">{t('temporaryPlay.title')}</h2>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-texto-secundario">{t('temporaryPlay.lightningHint')}</p>
        <Button variant={variant} onClick={() => void navigate(LIGHTNING_T3_PATH)}>
          {t('temporaryPlay.lightning')}
        </Button>
      </Card>
    </section>
  );
}
