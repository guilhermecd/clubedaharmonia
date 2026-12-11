import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import {
  type ClassroomDto,
  getListMyClassroomsQueryKey,
  type SchoolDto,
  useCreateClassroom,
} from '../../api/generated';
import { Alert, Button } from '../atoms';
import { FormField, SelectField } from '../molecules';

const ACCIDENTAL_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/** New classroom: name, school (when the teacher works at more than one) and allowed keys. */
export function CreateClassroomForm({
  schools,
  onCreated,
}: {
  schools: readonly SchoolDto[];
  onCreated: (classroom: ClassroomDto) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [schoolId, setSchoolId] = useState(schools[0]?.id ?? '');
  const [name, setName] = useState('');
  const [maxAccidentals, setMaxAccidentals] = useState(7);
  const create = useCreateClassroom<unknown>({
    mutation: {
      onSuccess: async (classroom) => {
        await queryClient.invalidateQueries({ queryKey: getListMyClassroomsQueryKey() });
        onCreated(classroom);
      },
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate({ data: { schoolId, name, maxAccidentals } });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      {create.isError && <Alert>{t(errorMessageKey(create.error))}</Alert>}
      {schools.length > 1 && (
        <SelectField label={t('createClassroom.school')} value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name}
            </option>
          ))}
        </SelectField>
      )}
      <FormField
        label={t('createClassroom.name')}
        hint={t('createClassroom.nameHint')}
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <SelectField
        label={t('createClassroom.maxAccidentals')}
        hint={t('createClassroom.maxAccidentalsHint')}
        value={maxAccidentals}
        onChange={(e) => setMaxAccidentals(Number(e.target.value))}
      >
        {ACCIDENTAL_OPTIONS.map((count) => (
          <option key={count} value={count}>
            {t('createClassroom.maxAccidentalsOption', { count })}
          </option>
        ))}
      </SelectField>
      <Button type="submit" loading={create.isPending} className="sm:self-start">
        {t('createClassroom.submit')}
      </Button>
    </form>
  );
}
