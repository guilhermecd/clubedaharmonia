import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { Heading } from '../components/atoms';
import { ClassroomList, NewClassroomButton, TeacherClassrooms } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';

/** Início of the teacher: for now the classrooms as cards; the teacher's dashboard comes here later. */
export function TeacherHomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <TeacherTemplate title={t('teacherHome.greeting', { name: user?.name ?? '' })} action={<NewClassroomButton />}>
      <TeacherClassrooms>
        {(classrooms) => (
          <section className="flex flex-col gap-3">
            <Heading level={2} size="section">
              {t('teacherHome.classrooms')}
            </Heading>
            <ClassroomList classrooms={classrooms} teacherView />
          </section>
        )}
      </TeacherClassrooms>
    </TeacherTemplate>
  );
}
