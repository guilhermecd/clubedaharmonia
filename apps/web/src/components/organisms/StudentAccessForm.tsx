import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import type { AuthResponseDto } from '../../api/generated';
import { useJoinClassroom, useLoginStudent } from '../../api/generated';
import { Alert, Button } from '../atoms';
import { FormField, SegmentedControl } from '../molecules';

type Mode = 'join' | 'login';

/**
 * Student access: first time in the class (choose nickname and PIN) or coming back
 * (same invite code, nickname and PIN, on any device).
 */
export function StudentAccessForm({ onSuccess }: { onSuccess: (response: AuthResponseDto) => void }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('join');
  const [inviteCode, setInviteCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [pin, setPin] = useState('');
  const join = useJoinClassroom<unknown>({ mutation: { onSuccess } });
  const login = useLoginStudent<unknown>({ mutation: { onSuccess } });
  const current = mode === 'join' ? join : login;

  function changeMode(next: Mode) {
    setMode(next);
    join.reset();
    login.reset();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    current.mutate({ data: { inviteCode, nickname, pin } });
  }

  const errorKey =
    mode === 'join'
      ? errorMessageKey(join.error, {
          404: 'errors.inviteCodeNotFound',
          409: 'errors.nicknameTaken',
          429: 'errors.tooManyTries',
        })
      : errorMessageKey(login.error, { 401: 'errors.studentCredentials' });

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <SegmentedControl
        label={t('studentAccess.title')}
        value={mode}
        onChange={changeMode}
        options={[
          { value: 'join', label: t('studentAccess.firstTime') },
          { value: 'login', label: t('studentAccess.returning') },
        ]}
      />
      {current.isError && <Alert>{t(errorKey)}</Alert>}
      <FormField
        label={t('fields.inviteCode')}
        hint={t('fields.inviteCodeHint')}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        value={inviteCode}
        onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
        className="tracking-widest uppercase"
      />
      <FormField
        label={t('fields.nickname')}
        hint={mode === 'join' ? t('fields.nicknameHint') : undefined}
        autoComplete="nickname"
        maxLength={30}
        required
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
      />
      <FormField
        label={t('fields.pin')}
        hint={mode === 'join' ? t('fields.pinNewHint') : t('fields.pinHint')}
        type="password"
        inputMode="numeric"
        autoComplete={mode === 'join' ? 'new-password' : 'current-password'}
        pattern="\d{4}"
        maxLength={4}
        required
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
        className="tracking-[0.5em]"
      />
      <Button type="submit" variant="accent" fullWidth loading={current.isPending}>
        {mode === 'join' ? t('studentAccess.submitJoin') : t('studentAccess.submitLogin')}
      </Button>
      {mode === 'login' && (
        <p className="text-center text-base text-texto-secundario">{t('studentAccess.forgotPin')}</p>
      )}
    </form>
  );
}
