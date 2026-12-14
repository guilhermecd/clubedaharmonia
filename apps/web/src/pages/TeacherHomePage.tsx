import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { ClassroomsPage } from './ClassroomsPage';

/** Início of the teacher: for now the classrooms; the teacher's dashboard comes here later. */
export function TeacherHomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <ClassroomsPage
      title={t('teacherHome.greeting', { name: user?.name ?? '' })}
      heading={t('teacherHome.classrooms')}
    />
  );
}
