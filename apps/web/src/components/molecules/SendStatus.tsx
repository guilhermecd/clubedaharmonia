import { useTranslation } from 'react-i18next';
import type { SendProblem, SendWait } from '../../hooks/useRound';
import { Button, Icon } from '../atoms';

const MESSAGE = {
  offline: 'round.offline',
  server: 'round.sendFailed',
  timeout: 'round.noConfirmation',
} as const satisfies Record<SendProblem, string>;

/**
 * How the answer on its way to the API is doing, the same in every game: nothing while it is
 * quick; "Conferindo sua resposta…" after `CHECKING_AFTER_MS` and "Ainda conferindo…" after
 * `STILL_CHECKING_AFTER_MS`; and, when it did not arrive, why and "Tentar novamente". It says how
 * the sending goes, never whether the answer is right: that comes only with the API's grade, in
 * the feedback, which takes this band's place (`RoundTemplate`). No sound, no animation: a band
 * at the foot, like the feedback, so the answers do not move under the finger.
 */
export function SendStatus({
  wait,
  problem,
  refused,
  sending,
  onRetry,
}: {
  wait: SendWait | undefined;
  /** The answer did not arrive (or was not confirmed): it goes again. */
  problem: SendProblem | undefined;
  /** The API could not take the answer (not the connection): the answers open again. */
  refused: boolean;
  /** An answer is on its way: "Tentar novamente" waits for it. */
  sending: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  if (!wait && !problem && !refused) return null;
  return (
    <div
      data-send-status={problem ? 'unsent' : refused ? 'refused' : wait}
      className="rounded-t-3xl bg-superficie px-4 pt-4 pb-6 md:rounded-none md:border-t md:border-borda md:px-6 md:py-4"
    >
      <div className="mx-auto flex max-w-[1040px] flex-col items-center gap-3 text-center md:flex-row md:justify-center md:text-left">
        {problem ? (
          <div role="alert" className="flex flex-col items-center gap-3 md:flex-row md:gap-6">
            <p className="text-base leading-6 font-semibold text-texto">{t(MESSAGE[problem])}</p>
            <Button variant="primary" onClick={onRetry} disabled={sending}>
              {t('round.sendAgain')}
            </Button>
          </div>
        ) : refused ? (
          <p role="alert" className="text-base leading-6 font-semibold text-texto">
            {t('round.gradeError')}
          </p>
        ) : (
          <p className="flex items-center gap-2 text-base leading-6 font-semibold text-texto-secundario">
            <Icon name="clock" size={20} />
            {t(wait === 'stillChecking' ? 'round.stillChecking' : 'round.checking')}
          </p>
        )}
      </div>
    </div>
  );
}
