import { useTranslation } from 'react-i18next';
import horizontalWhite from '../../../../../identidade-visual/logos/svg/logo-horizontal-branco.svg';
import horizontalColor from '../../../../../identidade-visual/logos/svg/logo-horizontal-cor.svg';
import verticalWhite from '../../../../../identidade-visual/logos/svg/logo-vertical-branco.svg';
import verticalColor from '../../../../../identidade-visual/logos/svg/logo-vertical-cor.svg';

const FILES = {
  vertical: { color: verticalColor, white: verticalWhite },
  // brand manual: horizontal in headers, never narrower than 140 px
  horizontal: { color: horizontalColor, white: horizontalWhite },
};

/** Brand logo, in color on light backgrounds and in white on dark ones. */
export function Logo({
  variant = 'vertical',
  className = 'h-32',
}: {
  variant?: keyof typeof FILES;
  className?: string;
}) {
  const { t } = useTranslation();
  const files = FILES[variant];
  return (
    <>
      <img src={files.color} alt={t('app.name')} className={`w-auto dark:hidden ${className}`} />
      <img src={files.white} alt={t('app.name')} className={`hidden w-auto dark:block ${className}`} />
    </>
  );
}
