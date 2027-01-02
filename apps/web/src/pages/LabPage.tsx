import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Heading } from '../components/atoms';
import { StudentTemplate, TeacherTemplate } from '../components/templates';
import { KeyboardTab } from '../lab/KeyboardTab';
import { LAB_PATH } from '../lab/enabled';

/**
 * Laboratório musical, for the student and the teacher: a place to explore, with no grade and nothing
 * saved. `/lab` and an unknown tab open the Teclado, the only tab so far (docs/laboratorio).
 */
export function LabPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { tab } = useParams();
  if (tab !== 'keyboard') return <Navigate to={LAB_PATH} replace />;
  if (user?.kind === 'teacher') {
    return (
      <TeacherTemplate title={t('lab.title')}>
        <KeyboardTab />
      </TeacherTemplate>
    );
  }
  return (
    <StudentTemplate wide back={{ to: '/student', label: t('common.back') }}>
      <Heading level={1} size="page">
        {t('lab.title')}
      </Heading>
      <KeyboardTab />
    </StudentTemplate>
  );
}
