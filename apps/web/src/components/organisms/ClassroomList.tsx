import { useTranslation } from 'react-i18next';
import type { ClassroomDto } from '../../api/generated';

/** List of classrooms; teachers also see each invite code. */
export function ClassroomList({ classrooms, showInviteCode = false }: { classrooms: readonly ClassroomDto[]; showInviteCode?: boolean }) {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {classrooms.map((classroom) => (
        <li key={classroom.id} className="rounded-xl border border-borda bg-superficie-elevada p-4">
          <p className="text-lg font-semibold text-texto">{classroom.name}</p>
          {showInviteCode && (
            <p className="mt-1 font-mono text-base tracking-widest text-texto-secundario">
              {t('teacherHome.inviteCode', { code: classroom.inviteCode })}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
