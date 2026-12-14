import { useTranslation } from 'react-i18next';

/** Credits of the sounds (CC-BY asks for them on screen, not only in the README). */
export function SoundCredits({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={`flex flex-col gap-1 text-base text-texto-secundario ${className}`}>
      <p>{t('credits.piano')}</p>
      <p>{t('credits.sounds')}</p>
    </div>
  );
}
