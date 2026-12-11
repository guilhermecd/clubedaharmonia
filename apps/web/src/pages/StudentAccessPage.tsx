import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { AuthResponseDto } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { StudentAccessForm } from '../components/organisms';
import { AuthTemplate } from '../components/templates';

export function StudentAccessPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const navigate = useNavigate();

  function enter(response: AuthResponseDto) {
    signIn(response);
    void navigate('/student', { replace: true });
  }

  return (
    <AuthTemplate title={t('studentAccess.title')}>
      <StudentAccessForm onSuccess={enter} />
    </AuthTemplate>
  );
}
