import type { ReactNode } from 'react';

/** Message box: errors are announced to screen readers as soon as they appear. */
export function Alert({ tone = 'error', children }: { tone?: 'error' | 'warning'; children: ReactNode }) {
  const styles = tone === 'error' ? 'bg-erro-fundo text-erro border-erro' : 'bg-aviso-fundo text-aviso border-aviso';
  return (
    <div role="alert" className={`rounded-xl border px-4 py-3 text-base font-medium ${styles}`}>
      {children}
    </div>
  );
}
