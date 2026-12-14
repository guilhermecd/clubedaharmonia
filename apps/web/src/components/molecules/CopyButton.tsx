import { useEffect, useRef, useState } from 'react';
import { Button, Icon } from '../atoms';

const CONFIRM_MS = 2000;

function copyWithSelection(text: string) {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  document.execCommand('copy');
  field.remove();
}

/** Copies a text to the clipboard; `copied` stays true for a moment, to confirm. */
function useCopy(text: string) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    // the clipboard API needs https: on the local network (http://192.168...) copy the old way
    if (navigator.clipboard) await navigator.clipboard.writeText(text);
    else copyWithSelection(text);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), CONFIRM_MS);
  }
  return { copied, copy };
}

/** Copies a text to the clipboard and confirms for a moment. */
export function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const { copied, copy } = useCopy(text);
  return (
    <Button variant="secondary" onClick={copy} aria-live="polite" className="shrink-0 whitespace-nowrap">
      {copied ? copiedLabel : label}
    </Button>
  );
}

/**
 * The same with only an icon, to go right after a code in a table. Once copied, it becomes a
 * green ✓ and `copiedLabel` shows above it, over the page: no column changes its width.
 */
export function CopyIconButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const { copied, copy } = useCopy(text);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={copy}
        aria-label={label}
        title={label}
        className={`flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
          copied
            ? 'border-acerto bg-acerto-fundo text-acerto'
            : 'border-borda bg-superficie-elevada text-texto hover:bg-superficie'
        }`}
      >
        <Icon name={copied ? 'check' : 'copy'} size={20} />
      </button>
      {/* always there, so that screen readers announce the text when it arrives */}
      <span role="status" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2">
        {copied && (
          <span className="block rounded-lg border border-acerto bg-acerto-fundo px-2 py-0.5 text-base font-bold text-texto">
            {copiedLabel}
          </span>
        )}
      </span>
    </span>
  );
}
