import { useTranslation } from 'react-i18next';

/**
 * T8: the steps of a run in a row, a tone (T) twice as wide as a semitone (ST), so the pattern is
 * seen as well as read; `null` is an empty place. Still: nothing moves or lights up, and every
 * diagram of a question is drawn the same way (the size of a step is the only difference).
 */
export function StepsDiagram({ steps, label }: { steps: readonly (number | null)[]; label?: string | undefined }) {
  const { t } = useTranslation();
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="flex w-full max-w-[340px] items-stretch gap-1"
    >
      {steps.map((step, i) => (
        <span
          key={i}
          style={{ flexGrow: step ?? 2, flexBasis: 0 }}
          className={`flex min-h-10 items-center justify-center rounded-lg border-2 text-base leading-6 font-extrabold ${
            step === null ? 'border-dashed border-vazio-borda' : 'border-current'
          }`}
        >
          {step === null ? '' : t(step === 1 ? 'scale.step.semitone' : 'scale.step.tone')}
        </span>
      ))}
    </span>
  );
}
