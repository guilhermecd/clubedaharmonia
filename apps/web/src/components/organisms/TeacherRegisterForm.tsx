import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import type { AuthResponseDto } from '../../api/generated';
import { useRegisterTeacher } from '../../api/generated';
import { Alert, Button } from '../atoms';
import { FormField } from '../molecules';

/** Teacher sign-up: name, email and password. */
export function TeacherRegisterForm({ onSuccess }: { onSuccess: (response: AuthResponseDto) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const register = useRegisterTeacher<unknown>({ mutation: { onSuccess } });

  function submit(event: FormEvent) {
    event.preventDefault();
    register.mutate({ data: { name, email, password } });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      {register.isError && (
        <Alert>{t(errorMessageKey(register.error, { 409: 'errors.emailTaken', 429: 'errors.tooManyTries' }))}</Alert>
      )}
      <FormField
        label={t('fields.name')}
        autoComplete="name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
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
        hint={t('fields.passwordHint')}
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button type="submit" fullWidth loading={register.isPending}>
        {t('teacherRegister.submit')}
      </Button>
    </form>
  );
}
