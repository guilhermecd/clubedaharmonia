import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '../atoms';

/**
 * The example card shown before a part: a title, what the part trains, one sentence and, when the
 * part has one, an example to look at or listen to. "Começar" opens the round.
 */
export function ExampleCard({
  substage,
  title,
  text,
  goal,
  example,
  onStart,
  starting = false,
}: {
  substage: string;
  title: string;
  text: string;
  /** What the part trains ("Ler e escrever notas a partir do Dó central."), right under the title. */
  goal?: string | undefined;
  example?: ReactNode;
  onStart: () => void;
  starting?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-1 flex-col gap-5">
      <span className="text-base leading-6 font-bold text-texto-secundario">
        {t('trail.card.before', { substage })}
      </span>
      <Card className="flex flex-col gap-4">
        <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight">{title}</h1>
        {goal && (
          <p className="rounded-2xl bg-superficie px-4 py-3 text-lg leading-7 text-texto">
            <strong className="font-bold">{t('trail.goals.partTitle')}</strong> {goal}
          </p>
        )}
        <p className="text-xl leading-8 text-texto">{text}</p>
        {example}
      </Card>
      <Button variant="accent" fullWidth className="mt-auto" onClick={onStart} loading={starting}>
        {t('trail.card.start')}
      </Button>
    </div>
  );
}
