import { useTranslation } from 'react-i18next';
import type { Theme } from '../../api/generated';
import { settings } from '../../settings/settings';
import { useSettings } from '../../settings/useSettings';
import { Heading } from '../atoms';
import { SegmentedControl, SwitchField } from '../molecules';

/** Appearance and sound. Each change is valid at once and goes to the account by itself. */
export function SettingsForm() {
  const { t } = useTranslation();
  const { theme, soundOn, unsaved } = useSettings();
  return (
    <>
      {unsaved && (
        <p role="status" className="rounded-xl bg-aviso-fundo p-4 text-lg leading-7 font-semibold text-texto">
          {t('settings.unsaved')}
        </p>
      )}
      <section className="flex flex-col gap-3">
        <Heading level={2} size="section">
          {t('settings.appearance.title')}
        </Heading>
        <SegmentedControl<Theme>
          label={t('settings.appearance.title')}
          value={theme}
          onChange={(value) => settings.change({ theme: value })}
          options={[
            { value: 'auto', label: t('settings.appearance.auto') },
            { value: 'light', label: t('settings.appearance.light') },
            { value: 'dark', label: t('settings.appearance.dark') },
          ]}
        />
        <p className="text-base leading-6 text-texto-secundario">{t('settings.appearance.autoLine')}</p>
      </section>
      <section className="flex flex-col gap-3">
        <Heading level={2} size="section">
          {t('settings.sound.title')}
        </Heading>
        <SwitchField
          label={t('settings.sound.label')}
          line={t('settings.sound.line')}
          checked={soundOn}
          stateText={t(soundOn ? 'settings.sound.on' : 'settings.sound.off')}
          onChange={(value) => settings.change({ soundOn: value })}
        />
      </section>
    </>
  );
}
