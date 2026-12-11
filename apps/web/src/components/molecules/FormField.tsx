import { useId } from 'react';
import { Label, TextInput, type TextInputProps } from '../atoms';

export interface FormFieldProps extends Omit<TextInputProps, 'id'> {
  label: string;
  /** Short help below the field. */
  hint?: string | undefined;
}

/** Label + field + hint, linked for screen readers. */
export function FormField({ label, hint, ...input }: FormFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <TextInput id={id} aria-describedby={hintId} {...input} />
      {hint && (
        <p id={hintId} className="text-sm text-texto-secundario">
          {hint}
        </p>
      )}
    </div>
  );
}
