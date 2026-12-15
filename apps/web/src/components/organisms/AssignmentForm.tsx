import { type StageId, TRAIL, readySubstages, saoPauloDate } from '@clube/games';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AssignmentDraftDto, CreateAssignmentDto } from '../../api/generated';
import { stageTitle, substageTitle } from '../../game-text/trail-text';
import { Alert, Button } from '../atoms';
import { CheckboxField, FormField, SegmentedControl, SelectField } from '../molecules';

/** Stages a teacher can give as a task now (those with parts in the app). */
export const TASK_STAGES: readonly StageId[] = TRAIL.filter((s) => readySubstages(s).length > 0).map((s) => s.id);
export type TaskStage = StageId;

/** A week from today (São Paulo), the default due day. */
export function defaultDueDate(now: Date = new Date()): string {
  const today = saoPauloDate(now);
  return new Date(Date.parse(`${today}T12:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
}

type Who = 'all' | 'some';

/**
 * "Passar tarefa": a stage, its parts (those the whole class finished come unchecked), the
 * due day, for whom, and whether to open the stage for who has not reached it.
 */
export function AssignmentForm({
  draft,
  stage,
  onStageChange,
  onChange,
  onSubmit,
  onCancel,
  saving,
  failed,
}: {
  draft: AssignmentDraftDto;
  stage: TaskStage;
  onStageChange: (stage: TaskStage) => void;
  /** Every change, for the preview next to the form. */
  onChange: (value: { substages: string[]; dueDate: string }) => void;
  onSubmit: (value: CreateAssignmentDto) => void;
  onCancel: () => void;
  saving: boolean;
  failed: boolean;
}) {
  const { t } = useTranslation();
  const [parts, setParts] = useState<string[]>(() =>
    draft.parts.filter((p) => p.ready && !p.doneByAll).map((p) => p.substage),
  );
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [who, setWho] = useState<Who>('all');
  const [chosen, setChosen] = useState<string[]>([]);
  const [openStage, setOpenStage] = useState(true);
  const [tried, setTried] = useState(false);

  const change = (next: { substages?: string[]; dueDate?: string }) =>
    onChange({ substages: next.substages ?? parts, dueDate: next.dueDate ?? dueDate });
  const togglePart = (id: string) => {
    const next = parts.includes(id) ? parts.filter((p) => p !== id) : [...parts, id];
    setParts(next);
    change({ substages: next });
  };
  const toggleStudent = (id: string) =>
    setChosen((list) => (list.includes(id) ? list.filter((s) => s !== id) : [...list, id]));

  const noParts = parts.length === 0;
  const noStudents = who === 'some' && chosen.length === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (noParts || noStudents || !dueDate) return;
    onSubmit({
      stage,
      substages: parts,
      dueDate,
      openStage,
      ...(who === 'some' ? { studentIds: chosen } : {}),
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      {failed && <Alert>{t('teaching.task.saveError')}</Alert>}
      <SelectField
        label={t('teaching.task.stage')}
        value={stage}
        onChange={(e) => onStageChange(e.target.value as TaskStage)}
      >
        {TASK_STAGES.map((s) => (
          <option key={s} value={s}>
            {t('teaching.task.stageOption', { stage: s, title: stageTitle(t, s) })}
          </option>
        ))}
      </SelectField>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-base font-semibold text-texto">{t('teaching.task.parts')}</legend>
        <p className="text-sm text-texto-secundario">{t('teaching.task.partsHint')}</p>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          {draft.parts.map((p) => {
            const note = !p.ready
              ? ` (${t('teaching.task.partNotReady')})`
              : p.doneByAll
                ? ` (${t('teaching.task.partDoneByAll')})`
                : '';
            return (
              <CheckboxField
                key={p.substage}
                label={`${p.substage} · ${substageTitle(t, p.substage)}${note}`}
                checked={parts.includes(p.substage)}
                disabled={!p.ready}
                onChange={() => togglePart(p.substage)}
              />
            );
          })}
        </div>
        {tried && noParts && <Alert>{t('teaching.task.noParts')}</Alert>}
      </fieldset>

      <FormField
        label={t('teaching.task.due')}
        type="date"
        min={saoPauloDate(new Date())}
        value={dueDate}
        required
        onChange={(e) => {
          setDueDate(e.target.value);
          change({ dueDate: e.target.value });
        }}
      />

      {tried && !dueDate && <Alert>{t('teaching.task.noDue')}</Alert>}

      <div className="flex flex-col gap-2">
        <span className="text-base font-semibold text-texto">{t('teaching.task.who')}</span>
        <SegmentedControl<Who>
          label={t('teaching.task.who')}
          value={who}
          onChange={setWho}
          options={[
            { value: 'all', label: t('teaching.task.wholeClass', { count: draft.students.length }) },
            { value: 'some', label: t('teaching.task.chooseStudents') },
          ]}
        />
        {who === 'some' && (
          <fieldset className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
            <legend className="sr-only">{t('teaching.task.students')}</legend>
            {draft.students.map((s) => (
              <CheckboxField
                key={s.studentId}
                label={s.nickname}
                checked={chosen.includes(s.studentId)}
                onChange={() => toggleStudent(s.studentId)}
              />
            ))}
          </fieldset>
        )}
        {tried && noStudents && <Alert>{t('teaching.task.noStudents')}</Alert>}
      </div>

      <CheckboxField
        label={t('teaching.task.openStage', { stage })}
        hint={openStage ? undefined : t('teaching.task.openStageHint', { stage })}
        checked={openStage}
        onChange={(e) => setOpenStage(e.target.checked)}
      />

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="accent" loading={saving}>
          {t('teaching.task.submit')}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t('teaching.task.cancel')}
        </Button>
      </div>
    </form>
  );
}
