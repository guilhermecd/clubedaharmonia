import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useListMyClassrooms, useListMySchools } from '../api/generated';
import { Button, Heading } from '../components/atoms';
import { ClassroomList, CreateSchoolForm } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';

/** The teacher's classrooms and "Nova turma"; a new teacher first creates the school. */
export function ClassroomsPage({ title, heading }: { title?: string; heading?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const schools = useListMySchools();
  const classrooms = useListMyClassrooms();
  const hasSchool = (schools.data?.length ?? 0) > 0;

  return (
    <TeacherTemplate
      title={title ?? t('teacherHome.classrooms')}
      action={
        hasSchool && (
          <Button variant="accent" onClick={() => void navigate('/teacher/classrooms/new')}>
            {t('teacherHome.newClassroom')}
          </Button>
        )
      }
    >
      {(schools.isPending || classrooms.isPending) && <p className="text-texto-secundario">{t('common.loading')}</p>}
      {schools.data && !hasSchool && (
        <>
          <CreateSchoolForm />
          <p className="text-texto-secundario">{t('trial.needsClass')}</p>
        </>
      )}
      {hasSchool && classrooms.data && (
        <section className="flex flex-col gap-3">
          {heading && (
            <Heading level={2} size="section">
              {heading}
            </Heading>
          )}
          {classrooms.data.length === 0 ? (
            <>
              <p className="text-texto-secundario">{t('teacherHome.noClassrooms')}</p>
              <p className="text-texto-secundario">{t('trial.needsClass')}</p>
            </>
          ) : (
            <ClassroomList classrooms={classrooms.data} teacherView />
          )}
        </section>
      )}
    </TeacherTemplate>
  );
}
