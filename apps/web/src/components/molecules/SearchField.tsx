import { type KeyboardEvent, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, IconButton, Label, TextInput } from '../atoms';

/**
 * Search of a list, filtered as the person types (see `matchesSearch`). The X and Esc clear it.
 * `count` ("6 turmas") appears beside the field and is read aloud when it changes.
 */
export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  count,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Read by screen readers; not shown. */
  label: string;
  placeholder?: string;
  count?: string;
}) {
  const { t } = useTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  function clearWithEsc(event: KeyboardEvent) {
    if (event.key !== 'Escape' || value === '') return;
    event.preventDefault();
    onChange('');
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="relative w-full max-w-[50ch] min-w-0 sm:flex-1">
        <Label htmlFor={id} className="sr-only">
          {label}
        </Label>
        <Icon
          name="search"
          size={20}
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-texto-secundario"
        />
        <TextInput
          ref={input}
          id={id}
          type="search"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={clearWithEsc}
          className="h-12 py-0! pr-13! pl-11! text-base! placeholder:text-texto-secundario! [&::-webkit-search-cancel-button]:hidden"
        />
        {value !== '' && (
          <IconButton
            icon="close"
            label={t('search.clear')}
            onClick={() => {
              onChange('');
              input.current?.focus();
            }}
            className="absolute top-0 right-0"
          />
        )}
      </div>
      {count !== undefined && (
        <span role="status" className="text-base font-semibold text-texto-secundario">
          {count}
        </span>
      )}
    </div>
  );
}

/** What a list shows when the search finds nothing. The texts come from the screen ("Nenhuma turma encontrada"). */
export function SearchEmpty({ title, help }: { title: string; help: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <p className="text-lg font-bold text-texto">{title}</p>
      <p className="text-base text-texto-secundario">{help}</p>
    </div>
  );
}
