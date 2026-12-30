import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';
import {
  type ClassTrailDto,
  type ClassTrailStudentDto,
  getGetClassTrailQueryKey,
  useGetClassTrail,
  useReleaseTrail,
  useUnlockTrail,
} from '../api/generated';
import { Alert, Icon, LoadingText } from '../components/atoms';
import { type Notice, UndoNotice } from '../components/molecules';
import { ClassTrailLegend, ClassTrailTable, ReleaseTable, type ReleaseTarget } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';
import { taskStages, useOpenTrail } from '../api/open-trail';
import { trailsOf } from '../game-text/trails';

/** The trail with these parts released or closed, before the API answers. */
function withReleased(trail: ClassTrailDto, substages: readonly string[], released: boolean): ClassTrailDto {
  return {
    ...trail,
    stages: trail.stages.map((s) => ({
      ...s,
      parts: s.parts.map((p) => (substages.includes(p.substage) ? { ...p, released } : p)),
    })),
  };
}

/**
 * "Trilha da turma": checking a part, a stage or a trail releases it to the whole class at once.
 * The last stage opened is in the address, so leaving a trial comes back to the same parts.
 */
export function ClassTrailPage() {
  const { t } = useTranslation();
  const { classroomId = '' } = useParams();
  const queryClient = useQueryClient();
  const queryKey = getGetClassTrailQueryKey(classroomId);
  const trail = useGetClassTrail(classroomId);
  // the stages open here, as the API says (the class's trail comes with them)
  const openTrail = useOpenTrail();
  const [search, setSearch] = useSearchParams();
  const [openStages, setOpenStages] = useState<ReadonlySet<string>>(() => new Set(search.getAll('stage')));
  const [showStudents, setShowStudents] = useState(false);
  const [openingFor, setOpeningFor] = useState<string>();
  const [notice, setNotice] = useState<Notice>();
  const closeNotice = useCallback(() => setNotice(undefined), []);
  const say = (text: string, undo?: () => void) => setNotice(undo ? { text, undo } : { text });
  const pending = useRef(0);

  // one at a time, in the order of the clicks
  const release = useReleaseTrail<unknown>({ mutation: { scope: { id: `release ${classroomId}` } } });
  const unlock = useUnlockTrail<unknown>({
    mutation: {
      onSettled: () => {
        setOpeningFor(undefined);
        return queryClient.invalidateQueries({ queryKey });
      },
    },
  });

  /** Changes the screen now and the API next; `changed` are the parts that were not like that yet. */
  async function send(substages: string[], changed: string[], released: boolean) {
    const show = (value: boolean) =>
      queryClient.setQueryData<ClassTrailDto>(queryKey, (data) => data && withReleased(data, changed, value));
    // an answer on its way would bring the old boxes back
    void queryClient.cancelQueries({ queryKey });
    show(released);
    pending.current++;
    try {
      await release.mutateAsync({ classroomId, data: { substages, released } });
    } catch {
      show(!released);
      say(t('teaching.trail.releaseError'));
    } finally {
      pending.current--;
      // after the last click: what the students have open changed too
      if (pending.current === 0) void queryClient.invalidateQueries({ queryKey });
    }
  }

  function toggle({ name, parts }: ReleaseTarget) {
    const released = !parts.every((p) => p.released);
    const changed = parts.filter((p) => p.released !== released).map((p) => p.substage);
    const all = parts.map((p) => p.substage);
    say(t(released ? 'teaching.trail.releasedNotice' : 'teaching.trail.closedNotice', { name }), () => {
      say(t('teaching.trail.undone'));
      void send(changed, changed, !released);
    });
    void send(all, changed, released);
  }

  function toggleStage(stage: string) {
    const next = new Set(openStages);
    if (!next.delete(stage)) next.add(stage);
    setOpenStages(next);
    const last = [...next].at(-1);
    setSearch(last ? { stage: last } : {}, { replace: true });
  }

  // coming back from a trial: its stage in view
  const returnedTo = useRef(search.get('stage'));
  const loaded = trail.data !== undefined;
  useEffect(() => {
    if (!loaded || !returnedTo.current) return;
    // jsdom has no scrollIntoView
    document.getElementById(`row-${returnedTo.current}`)?.scrollIntoView?.({ block: 'start' });
    returnedTo.current = null;
  }, [loaded]);

  const openNext = ({ studentId, nickname, nextSubstage }: ClassTrailStudentDto) => {
    if (!nextSubstage) return;
    setOpeningFor(studentId);
    unlock.mutate(
      { classroomId, data: { substage: nextSubstage, studentIds: [studentId] } },
      {
        onSuccess: () => say(t('teaching.student.openedNext', { part: nextSubstage, nickname })),
        onError: () => say(t('teaching.trail.releaseError')),
      },
    );
  };

  return (
    <TeacherTemplate title={t('teaching.trail.title')} subtitle={t('teaching.trail.subtitle')}>
      {trail.isError && !trail.data && <Alert>{t('teaching.trail.loadError')}</Alert>}
      {(trail.isPending || !openTrail) && <LoadingText />}
      {trail.data && openTrail && (
        <>
          {taskStages(openTrail).length === 0 && (
            <p className="max-w-prose text-base leading-6">{t('trails.noneOpen')}</p>
          )}
          {trailsOf(openTrail).map((tr) => (
            <ReleaseTable
              key={tr.number}
              classroomId={classroomId}
              trail={tr}
              stages={trail.data.stages}
              openStages={openStages}
              onToggleStage={toggleStage}
              onToggle={toggle}
            />
          ))}
          <section className="flex flex-col gap-4">
            <h2>
              <button
                type="button"
                aria-expanded={showStudents}
                onClick={() => setShowStudents((v) => !v)}
                className="-ml-2 flex min-h-12 items-center gap-2 rounded-xl px-2 text-lg font-bold text-texto hover:bg-superficie"
              >
                <Icon name="down" className={showStudents ? '' : '-rotate-90'} />
                {t('teaching.trail.showStudents')}
              </button>
            </h2>
            {showStudents && (
              <>
                <ClassTrailLegend />
                <ClassTrailTable
                  classroomId={classroomId}
                  students={trail.data.students}
                  onOpenNext={openNext}
                  opening={openingFor}
                />
                <p className="max-w-prose text-base leading-6 text-texto-secundario">{t('teaching.trail.note')}</p>
              </>
            )}
          </section>
        </>
      )}
      {/* room for the notice, so it never covers the last row */}
      <div aria-hidden="true" className="h-16" />
      <UndoNotice notice={notice} onClose={closeNotice} />
    </TeacherTemplate>
  );
}
