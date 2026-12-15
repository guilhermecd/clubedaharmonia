import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { ClassroomDto } from '../../api/generated';
import { cardSurface } from '../atoms';

/** Classrooms as cards. Teachers see the invite code and open each classroom. */
export function ClassroomList({
  classrooms,
  teacherView = false,
}: {
  classrooms: readonly ClassroomDto[];
  teacherView?: boolean;
}) {
  const { t } = useTranslation();
  const cardClass = `block ${cardSurface} p-4 sm:p-5`;
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-3">
      {classrooms.map((classroom) => {
        const content = (
          <>
            <p className="text-lg font-semibold text-texto">{classroom.name}</p>
            {teacherView && (
              <p className="mt-1 font-mono text-base tracking-widest text-texto-secundario">
                {t('teacherHome.inviteCode', { code: classroom.inviteCode })}
              </p>
            )}
          </>
        );
        return (
          <li key={classroom.id}>
            {teacherView ? (
              <Link
                to={`/teacher/classrooms/${classroom.id}`}
                className={`${cardClass} transition-colors hover:border-destaque`}
              >
                {content}
              </Link>
            ) : (
              <div className={cardClass}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
