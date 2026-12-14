import { useState } from 'react';
import { Button } from '../atoms';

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

/** Copies a text to the clipboard and confirms for a moment. */
export function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    // the clipboard API needs https: on the local network (http://192.168...) copy the old way
    if (navigator.clipboard) await navigator.clipboard.writeText(text);
    else copyWithSelection(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button variant="secondary" onClick={copy} aria-live="polite">
      {copied ? copiedLabel : label}
    </Button>
  );
}
