import { type ReactNode, useId } from 'react';
import { Label, Select, type SelectProps } from '../atoms';

export interface SelectFieldProps extends Omit<SelectProps, 'id'> {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}

/** Label + select + hint, linked for screen readers. */
export function SelectField({ label, hint, children, ...select }: SelectFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select id={id} aria-describedby={hintId} {...select}>
        {children}
      </Select>
      {hint && (
        <p id={hintId} className="text-sm text-texto-secundario">
          {hint}
        </p>
      )}
    </div>
  );
}
