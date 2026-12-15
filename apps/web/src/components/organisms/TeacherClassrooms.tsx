import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import { type ClassroomListItemDto, type SchoolDto, useListMyClassrooms, useListMySchools } from '../../api/generated';
import { NEW_CLASSROOM_PATH } from '../../pages/teacher-paths';
import { Alert, CreateButton } from '../atoms';
import { CreateSchoolForm } from './CreateSchoolForm';

/**
 * Loads the teacher's classrooms and shows them as each screen wants (`children`). A new teacher
 * first creates the school; a school with no classes says what to do.
 */
export function TeacherClassrooms({
  children,
}: {
  children: (classrooms: readonly ClassroomListItemDto[]) => ReactNode;
}) {
  const { t } = useTranslation();
  const schools = useListMySchools<SchoolDto[], unknown>();
  const classrooms = useListMyClassrooms<ClassroomListItemDto[], unknown>();

  if (!schools.data || !classrooms.data) {
    const error = schools.error ?? classrooms.error;
    if (error) return <Alert>{t(errorMessageKey(error))}</Alert>;
    return <p className="text-texto-secundario">{t('common.loading')}</p>;
  }
  if (schools.data.length === 0) {
    return (
      <>
        <CreateSchoolForm />
        <p className="max-w-prose text-texto-secundario">{t('trial.withoutClass')}</p>
      </>
    );
  }
  if (classrooms.data.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="max-w-prose text-texto-secundario">{t('teacherHome.noClassrooms')}</p>
        <p className="max-w-prose text-texto-secundario">{t('trial.withoutClass')}</p>
      </div>
    );
  }
  return children(classrooms.data);
}

/** "Nova turma", once there is a school to open it in. */
export function NewClassroomButton() {
  const { t } = useTranslation();
  const schools = useListMySchools();
  if (!schools.data?.length) return null;
  return <CreateButton to={NEW_CLASSROOM_PATH}>{t('teacherHome.newClassroom')}</CreateButton>;
}
