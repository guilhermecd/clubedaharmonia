import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Heading } from '../components/atoms';
import { SettingsForm } from '../components/organisms';
import { SignedInTemplate, StudentTemplate } from '../components/templates';

/** Configurações, for the student and the teacher. "Back" goes to the screen the gear was on. */
export function SettingsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const teacher = user?.kind === 'teacher';
  const back = { to: from ?? (teacher ? '/teacher' : '/student'), label: t('common.back') };
  if (teacher) {
    return (
      <SignedInTemplate title={t('settings.title')} back={back}>
        <div className="flex max-w-xl flex-col gap-8">
          <SettingsForm />
        </div>
      </SignedInTemplate>
    );
  }
  return (
    <StudentTemplate back={back}>
      <Heading level={1} size="page">
        {t('settings.title')}
      </Heading>
      <div className="flex flex-col gap-8">
        <SettingsForm />
      </div>
    </StudentTemplate>
  );
}
