import { type ReactNode, useCallback, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigationType } from 'react-router';
import { useCurrentClassroom } from '../../hooks';
import { classroomPath } from '../../pages/teacher-paths';
import { IconButton, TextLink } from '../atoms';
import { AccountMenu, TeacherDrawer, TeacherMenu } from '../organisms';

/**
 * Layout of the teacher's screens: the menu at the left (above 768px) or in a drawer (phones),
 * and a bar at the top with the current classroom and the account.
 */
export function TeacherTemplate({
  title,
  children,
  back,
  action,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  /** Link above the title, for a screen inside another (a student's report). The classroom is in the bar. */
  back?: { to: string; label: string };
  /** Main action of the screen, next to the title. */
  action?: ReactNode;
  /** Wider content, for reports with tables. */
  wide?: boolean;
}) {
  const { t } = useTranslation();
  const classroom = useCurrentClassroom();
  const [drawer, setDrawer] = useState(false);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const { pathname, hash } = useLocation();
  const navigation = useNavigationType();

  // the menu is always at hand, also at the end of a long page: the next screen starts at the top
  useLayoutEffect(() => {
    if (navigation !== 'POP' && !hash) window.scrollTo(0, 0);
  }, [pathname, hash, navigation]);

  return (
    <div className="min-h-full menu:pl-18">
      <TeacherMenu classroomId={classroom.id} />
      <header className="sticky top-0 z-20 flex h-16 items-center gap-1 border-b border-borda bg-fundo px-2 menu:px-6">
        <IconButton
          icon="menu"
          label={t('teacherMenu.open')}
          aria-haspopup="dialog"
          aria-expanded={drawer}
          onClick={() => setDrawer(true)}
          className="menu:hidden"
        />
        <div className="flex min-w-0 flex-1">
          {/* on the classroom's own page, its name is already the title */}
          {classroom.id && classroom.name && pathname !== classroomPath(classroom.id) && (
            <Link
              to={classroomPath(classroom.id)}
              className="flex min-h-toque-min min-w-0 items-center rounded-xl px-2 text-lg font-bold text-texto hover:bg-superficie menu:-ml-2"
            >
              <span className="truncate">{classroom.name}</span>
            </Link>
          )}
        </div>
        <AccountMenu />
      </header>
      {drawer && <TeacherDrawer classroomId={classroom.id} onClose={closeDrawer} />}
      <main className={`mx-auto flex ${wide ? 'max-w-6xl' : 'max-w-4xl'} flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10`}>
        {back && (
          <TextLink to={back.to} className="self-start text-base">
            {back.label}
          </TextLink>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-texto sm:text-3xl">{title}</h1>
          {action}
        </div>
        {children}
      </main>
    </div>
  );
}
