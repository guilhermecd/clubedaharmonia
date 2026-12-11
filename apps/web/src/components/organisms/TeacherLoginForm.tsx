import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import type { AuthResponseDto } from '../../api/generated';
import { useLoginTeacher } from '../../api/generated';
import { Alert, Button } from '../atoms';
import { FormField } from '../molecules';

/** Teacher login: email and password. */
export function TeacherLoginForm({ onSuccess }: { onSuccess: (response: AuthResponseDto) => void }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useLoginTeacher<unknown>({ mutation: { onSuccess } });

  function submit(event: FormEvent) {
    event.preventDefault();
    login.mutate({ data: { email, password } });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      {login.isError && <Alert>{t(errorMessageKey(login.error, { 401: 'errors.teacherCredentials' }))}</Alert>}
      <FormField
        label={t('fields.email')}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <FormField
        label={t('fields.password')}
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button type="submit" fullWidth loading={login.isPending}>
        {t('teacherLogin.submit')}
      </Button>
    </form>
  );
}
