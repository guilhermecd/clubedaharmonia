import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const SHOWN_MS = 5000;

export interface Notice {
  text: string;
  undo?: () => void;
}

/** What just happened, at the bottom of the screen for 5 seconds, with "Desfazer" when it can be undone. */
export function UndoNotice({ notice, onClose }: { notice: Notice | undefined; onClose: () => void }) {
  const { t } = useTranslation();
  // each notice is a new object, so the same text starts its time again
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onClose, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [notice, onClose]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-4">
      <div
        className={
          notice
            ? 'pointer-events-auto flex min-h-14 items-center gap-2 rounded-2xl bg-primaria py-1 pr-2 pl-5 text-texto-sobre-primaria shadow-lg'
            : ''
        }
      >
        {/* always there: screen readers only announce what changes inside a region they know */}
        <p role="status" className="py-2 pr-3 text-base leading-6 font-semibold">
          {notice?.text}
        </p>
        {notice?.undo && (
          <button
            type="button"
            onClick={notice.undo}
            className="min-h-12 shrink-0 rounded-xl px-4 text-base font-bold underline underline-offset-4 hover:bg-primaria-hover"
          >
            {t('teaching.trail.undo')}
          </button>
        )}
      </div>
    </div>
  );
}
