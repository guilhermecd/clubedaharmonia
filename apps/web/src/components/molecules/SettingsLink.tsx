import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Icon } from '../atoms';

const SETTINGS_PATH = '/settings';

/** The gear of the top bar, to the Configurações; from there, "back" returns to this screen. */
export function SettingsLink() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  if (pathname === SETTINGS_PATH) return null;
  return (
    <Link
      to={SETTINGS_PATH}
      state={{ from: pathname + search }}
      aria-label={t('settings.title')}
      className="flex size-toque-min shrink-0 items-center justify-center rounded-xl text-texto hover:bg-superficie"
    >
      <Icon name="settings" />
    </Link>
  );
}
