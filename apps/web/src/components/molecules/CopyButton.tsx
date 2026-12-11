import { useState } from 'react';
import { Button } from '../atoms';

/** Copies a text to the clipboard and confirms for a moment. */
export function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button variant="accent" onClick={copy} aria-live="polite">
      {copied ? copiedLabel : label}
    </Button>
  );
}
