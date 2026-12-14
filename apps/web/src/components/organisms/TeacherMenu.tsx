import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { TEACHER_HOME_PATH } from '../../pages/teacher-paths';
import { Icon, Logo } from '../atoms';
import { activeNav, teacherNav } from './teacher-nav';

/** The five links, shared by the side menu and the drawer. `labelClass` hides the names when closed. */
export function TeacherNavLinks({
  classroomId,
  labelClass = '',
  tooltips = false,
  onChoose,
}: {
  classroomId: string | undefined;
  labelClass?: string;
  tooltips?: boolean;
  onChoose?: () => void;
}) {
  const { t } = useTranslation();
  const active = activeNav(useLocation());
  return (
    <ul className="flex flex-col gap-1">
      {teacherNav(classroomId).map(({ key, icon, to }) => {
        const name = t(`teacherMenu.${key}`);
        const current = key === active;
        return (
          <li key={key}>
            <Link
              to={to}
              aria-label={name}
              aria-current={current ? 'page' : undefined}
              title={tooltips ? name : undefined}
              onClick={onChoose}
              className={`flex min-h-toque-min items-center gap-3 rounded-xl px-3 text-base text-texto ${
                current ? 'bg-item-ativo font-extrabold' : 'font-medium hover:bg-superficie'
              }`}
            >
              <Icon name={icon} />
              <span className={`whitespace-nowrap ${labelClass}`}>{name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The teacher's side menu on wide screens: 72px of icons that open to 240px, over the content,
 * with the mouse on it or the keyboard's focus in it. Only CSS: a click with the mouse does not
 * keep it open (`:focus-visible`), the page never moves. The right padding is 11px because of the
 * 1px border: closed, each item still has 48px for the finger.
 */
export function TeacherMenu({ classroomId }: { classroomId: string | undefined }) {
  const { t } = useTranslation();
  const fade = 'transition-opacity duration-150 motion-reduce:transition-none';
  const whenOpen = `opacity-0 group-hover/menu:opacity-100 group-has-focus-visible/menu:opacity-100 ${fade}`;
  return (
    <nav
      aria-label={t('teacherMenu.label')}
      className="group/menu fixed inset-y-0 left-0 z-30 hidden w-18 flex-col gap-4 overflow-x-hidden overflow-y-auto border-r border-borda bg-fundo pr-[11px] pb-4 pl-3 transition-[width,box-shadow] duration-150 hover:w-60 hover:shadow-xl has-focus-visible:w-60 has-focus-visible:shadow-xl motion-reduce:transition-none menu:flex"
    >
      <Link to={TEACHER_HOME_PATH} aria-label={t('teacherMenu.logo')} className="relative h-16 shrink-0 rounded-xl">
        <div className={`absolute inset-y-0 left-0 flex items-center ${whenOpen}`}>
          <Logo variant="horizontal" className="h-11 max-w-none" />
        </div>
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 flex w-12 items-center justify-center group-hover/menu:opacity-0 group-has-focus-visible/menu:opacity-0 ${fade}`}
        >
          <Logo variant="symbol" className="h-11 max-w-none" />
        </div>
      </Link>
      <TeacherNavLinks classroomId={classroomId} labelClass={whenOpen} tooltips />
    </nav>
  );
}
