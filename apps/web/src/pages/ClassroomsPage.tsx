import { useTranslation } from 'react-i18next';
import { ClassroomsTable, NewClassroomButton, TeacherClassrooms } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';

/** "Turmas": every class of the teacher in a table, with search. */
export function ClassroomsPage() {
  const { t } = useTranslation();
  return (
    <TeacherTemplate title={t('classrooms.title')} subtitle={t('classrooms.subtitle')} action={<NewClassroomButton />}>
      <TeacherClassrooms>{(classrooms) => <ClassroomsTable classrooms={classrooms} />}</TeacherClassrooms>
    </TeacherTemplate>
  );
}
