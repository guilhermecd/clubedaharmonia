import { useTranslation } from 'react-i18next';
import { Icon } from '../atoms';
import type { QuestionResult } from './RoundBar';

/** The 10 answers of a round as a row of ✓ and ✗, each with its color. */
export function AnswerMarks({ results }: { results: readonly QuestionResult[] }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t('trail.result.marks')} className="grid grid-cols-10 gap-1">
      {results.map((result, i) => (
        <li
          key={i}
          aria-label={`${i + 1}: ${t(result === 'correct' ? 'round.correctMark' : 'round.wrongMark')}`}
          className={`flex aspect-square items-center justify-center rounded-lg ${
            result === 'correct' ? 'bg-acerto text-texto-sobre-acerto' : 'bg-fora text-texto-sobre-fora'
          }`}
        >
          <Icon name={result === 'correct' ? 'check' : 'cross'} size={18} />
        </li>
      ))}
    </ol>
  );
}
