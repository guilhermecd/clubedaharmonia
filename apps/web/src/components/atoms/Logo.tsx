import { useTranslation } from 'react-i18next';
import logoWhite from '../../../../../identidade-visual/logos/svg/logo-vertical-branco.svg';
import logoColor from '../../../../../identidade-visual/logos/svg/logo-vertical-cor.svg';

/** Brand logo, in color on light backgrounds and in white on dark ones. */
export function Logo({ className = 'h-32' }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <>
      <img src={logoColor} alt={t('app.name')} className={`w-auto dark:hidden ${className}`} />
      <img src={logoWhite} alt={t('app.name')} className={`hidden w-auto dark:block ${className}`} />
    </>
  );
}
