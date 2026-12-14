import { useTranslation } from 'react-i18next';
import { TextLink } from '../atoms';

/** Path of the page with the full credits of the sounds. */
export const CREDITS_PATH = '/credits';

/**
 * Link to the credits of the sounds. CC-BY asks for visible credit: a link at the end of each
 * round and on the start screens, to a page with the full text (also in the README).
 */
export function SoundCredits({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={`text-base ${className}`}>
      <TextLink to={CREDITS_PATH}>{t('credits.link')}</TextLink>
    </p>
  );
}
