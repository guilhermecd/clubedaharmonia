import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import { getListMySchoolsQueryKey, useCreateSchool } from '../../api/generated';
import { Alert, Button, Card, Heading } from '../atoms';
import { FormField } from '../molecules';

/** First step of a new teacher: create the school (or their own name, for private teachers). */
export function CreateSchoolForm() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const create = useCreateSchool<unknown>({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMySchoolsQueryKey() }) },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate({ data: { name } });
  }

  return (
    <Card className="max-w-prose">
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-1">
          <Heading level={2} size="card">
            {t('createSchool.title')}
          </Heading>
          <p className="text-texto-secundario">{t('createSchool.description')}</p>
        </div>
        {create.isError && <Alert>{t(errorMessageKey(create.error))}</Alert>}
        <FormField label={t('createSchool.name')} required value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" loading={create.isPending} className="sm:self-start">
          {t('createSchool.submit')}
        </Button>
      </form>
    </Card>
  );
}
