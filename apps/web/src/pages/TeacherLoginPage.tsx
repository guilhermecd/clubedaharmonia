import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { AuthResponseDto } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { TextLink } from '../components/atoms';
import { TeacherLoginForm } from '../components/organisms';
import { AuthTemplate } from '../components/templates';

export function TeacherLoginPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const navigate = useNavigate();

  function enter(response: AuthResponseDto) {
    signIn(response);
    void navigate('/teacher', { replace: true });
  }

  return (
    <AuthTemplate
      title={t('teacherLogin.title')}
      footer={
        <>
          {t('teacherLogin.noAccount')} <TextLink to="/teacher/register">{t('teacherLogin.register')}</TextLink>
        </>
      }
    >
      <TeacherLoginForm onSuccess={enter} />
    </AuthTemplate>
  );
}
