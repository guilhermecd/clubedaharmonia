import { useTranslation } from 'react-i18next';
import { Card } from '../atoms';
import { CopyButton } from '../molecules';

/** The classroom invite code, big enough to read aloud or show on the classroom screen. */
export function InviteCodePanel({ code }: { code: string }) {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-texto-secundario">{t('classroom.inviteTitle')}</h2>
        <p className="font-mono text-4xl font-bold tracking-[0.3em] text-texto sm:text-5xl" data-testid="invite-code">
          {code}
        </p>
        <p className="max-w-prose text-sm text-texto-secundario">{t('classroom.inviteHelp')}</p>
      </div>
      <CopyButton text={code} label={t('classroom.copy')} copiedLabel={t('classroom.copied')} />
    </Card>
  );
}
