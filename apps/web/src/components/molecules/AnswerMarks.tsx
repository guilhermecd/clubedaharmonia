import { useTranslation } from 'react-i18next';
import { Icon } from '../atoms';
import type { QuestionResult } from './RoundBar';

const MARKS = {
  correct: { icon: 'check', label: 'round.correctMark', className: 'bg-acerto text-texto-sobre-acerto' },
  partial: { icon: 'partial', label: 'round.partialMark', className: 'bg-parcial text-texto-sobre-parcial' },
  wrong: { icon: 'cross', label: 'round.wrongMark', className: 'bg-fora text-texto-sobre-fora' },
} as const;

/** The 10 answers of a round as a row of ✓, ~ and ✗, each with its color. */
export function AnswerMarks({ results }: { results: readonly QuestionResult[] }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t('trail.result.marks')} className="grid grid-cols-10 gap-1">
      {results.map((result, i) => (
        <li
          key={i}
          aria-label={`${i + 1}: ${t(MARKS[result].label)}`}
          className={`flex aspect-square items-center justify-center rounded-lg ${MARKS[result].className}`}
        >
          <Icon name={MARKS[result].icon} size={18} />
        </li>
      ))}
    </ol>
  );
}
