import { useTranslation } from 'react-i18next';

/**
 * "Carregando…" while a screen waits for the API. A live region (`role="status"`): a screen reader
 * says it once, without moving the focus.
 */
export function LoadingText({ text, className = '' }: { text?: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <p role="status" className={`text-texto-secundario ${className}`.trim()}>
      {text ?? t('common.loading')}
    </p>
  );
}
