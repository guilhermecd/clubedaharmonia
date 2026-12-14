import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '../atoms';

/**
 * The example card shown before a part: a title, one sentence and, when the part has
 * one, an example to look at or listen to. "Começar" opens the round.
 */
export function ExampleCard({
  substage,
  title,
  text,
  example,
  onStart,
  starting = false,
}: {
  substage: string;
  title: string;
  text: string;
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
        <p className="text-xl leading-8 text-texto">{text}</p>
        {example}
      </Card>
      <Button variant="accent" fullWidth className="mt-auto" onClick={onStart} loading={starting}>
        {t('trail.card.start')}
      </Button>
    </div>
  );
}
