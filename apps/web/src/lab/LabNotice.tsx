import { Button } from '../components/atoms';

/** An explanation next to the button that asked for it, with the way on. */
export function LabNotice({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-3 rounded-xl border-2 border-destaque bg-fundo px-4 py-3"
    >
      <p className="text-base leading-6 font-semibold text-texto">{text}</p>
      <Button onClick={onAction} className="px-4">
        <span className="text-base">{action}</span>
      </Button>
    </div>
  );
}
