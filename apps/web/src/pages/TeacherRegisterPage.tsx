import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { AuthResponseDto } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { TextLink } from '../components/atoms';
import { TeacherRegisterForm } from '../components/organisms';
import { AuthTemplate } from '../components/templates';

export function TeacherRegisterPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const navigate = useNavigate();

  function enter(response: AuthResponseDto) {
    signIn(response);
    void navigate('/teacher', { replace: true });
  }

  return (
    <AuthTemplate
      title={t('teacherRegister.title')}
      footer={
        <>
          {t('teacherRegister.hasAccount')} <TextLink to="/teacher/login">{t('teacherRegister.login')}</TextLink>
        </>
      }
    >
      <TeacherRegisterForm onSuccess={enter} />
    </AuthTemplate>
  );
}
