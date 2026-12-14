import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { ClassTrailStudentDto } from '../../api/generated';
import { Button, Card, Icon } from '../atoms';
import { TrailCell, type TrailCellState } from '../molecules';
import { TASK_STAGES } from './AssignmentForm';

const STAGES = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

const CELL_LABEL: Record<TrailCellState, string> = {
  done: 'teaching.trail.cellDone',
  current: 'teaching.trail.cellCurrent',
  openedByTeacher: 'teaching.trail.cellOpenedByTeacher',
  open: 'teaching.trail.cellOpen',
  locked: 'teaching.trail.cellLocked',
  comingSoon: 'teaching.trail.cellComingSoon',
};

/** The legend above the table: every state in words, next to its look. */
export function ClassTrailLegend() {
  const { t } = useTranslation();
  const items: { state: TrailCellState; part?: string; label: string }[] = [
    { state: 'done', label: t('teaching.trail.done') },
    { state: 'current', part: 'T2.3', label: t('teaching.trail.current') },
    { state: 'openedByTeacher', label: t('teaching.trail.openedByTeacher') },
    { state: 'open', label: t('teaching.trail.open') },
    { state: 'locked', label: t('teaching.trail.locked') },
  ];
  return (
    <ul aria-label={t('teaching.trail.legend')} className="flex flex-wrap gap-x-5 gap-y-2">
      {items.map((i) => (
        <li key={i.state} className="flex items-center gap-2 text-sm leading-5 text-texto">
          <TrailCell state={i.state} part={i.part ?? null} label={i.label} />
          <span aria-hidden="true">{i.label}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Students × T1…T12. The table scrolls sideways inside its box on a phone, with the
 * nickname fixed; each nickname opens the student's report. The stages that exist are buttons
 * that show their parts; they are there even before the first student joins.
 */
export function ClassTrailTable({
  classroomId,
  students,
  onOpenNext,
  opening,
  shownStage,
  onShowStage,
}: {
  classroomId: string;
  students: ClassTrailStudentDto[];
  onOpenNext: (student: ClassTrailStudentDto) => void;
  /** Student whose next part is being opened. */
  opening?: string | undefined;
  /** Stage whose parts are listed under the table. */
  shownStage?: string | undefined;
  onShowStage: (stage: string) => void;
}) {
  const { t } = useTranslation();
  const tr = t as unknown as (key: string, o?: Record<string, unknown>) => string;
  const ready = (stage: string) => (TASK_STAGES as readonly string[]).includes(stage);
  const head = 'px-2 py-3 text-center text-sm leading-5 font-semibold text-texto-secundario';
  return (
    <Card padding="none">
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('teaching.trail.title')}>
        <table className="w-full min-w-[980px] border-collapse">
          <thead>
            <tr>
              <th scope="col" className={`${head} sticky left-0 bg-superficie-elevada pl-6 text-left`}>
                {t('teaching.trail.columnNickname')}
              </th>
              {STAGES.map((s) => (
                <th key={s} scope="col" className={ready(s) ? 'px-1' : head}>
                  {ready(s) ? (
                    <button
                      type="button"
                      aria-expanded={s === shownStage}
                      aria-label={t('trial.showParts', { stage: s })}
                      onClick={() => onShowStage(s)}
                      className={`my-1 inline-flex min-h-12 min-w-14 items-center justify-center gap-0.5 rounded-xl text-base font-bold ${
                        s === shownStage ? 'bg-primaria text-texto-sobre-primaria' : 'text-link hover:bg-superficie'
                      }`}
                    >
                      {s}
                      <span aria-hidden="true" className={s === shownStage ? '-rotate-90' : 'rotate-90'}>
                        <Icon name="forward" size={16} />
                      </span>
                    </button>
                  ) : (
                    s
                  )}
                </th>
              ))}
              <th scope="col" className={`${head} pr-6 text-right`}>
                {t('teaching.trail.columnAction')}
              </th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 && (
              <tr className="border-t border-borda">
                <td colSpan={STAGES.length + 2} className="px-6 py-5 text-left text-base leading-6 text-texto">
                  {t('teaching.trail.noStudents')}
                </td>
              </tr>
            )}
            {students.map((st) => (
              <tr key={st.studentId} className="border-t border-borda">
                <th
                  scope="row"
                  className="sticky left-0 h-14 bg-superficie-elevada pr-2 pl-6 text-left text-base leading-6 font-bold"
                >
                  <Link
                    to={`/teacher/classrooms/${classroomId}/students/${st.studentId}`}
                    className="text-link underline-offset-2 hover:underline"
                  >
                    {st.nickname}
                  </Link>
                </th>
                {st.stages.map((c) => (
                  <td key={c.stage} className="px-1 text-center">
                    <TrailCell
                      state={c.state as TrailCellState}
                      part={c.substage}
                      byTeacher={c.openedByTeacher}
                      label={tr(
                        c.state === 'current' && c.openedByTeacher
                          ? 'teaching.trail.cellCurrentByTeacher'
                          : CELL_LABEL[c.state as TrailCellState],
                        {
                          stage: c.stage,
                          part: c.substage ?? '',
                        },
                      )}
                    />
                  </td>
                ))}
                <td className="pr-6 pl-2 text-right">
                  {st.nextSubstage ? (
                    <Button
                      variant="secondary"
                      className="min-h-10 px-3 text-sm whitespace-nowrap"
                      aria-label={t('teaching.trail.openNextLabel', { part: st.nextSubstage, nickname: st.nickname })}
                      disabled={opening === st.studentId}
                      onClick={() => onOpenNext(st)}
                    >
                      {t('teaching.trail.openNext')}
                    </Button>
                  ) : (
                    <span className="text-sm text-texto-secundario">{t('teaching.trail.nothingToOpen')}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
