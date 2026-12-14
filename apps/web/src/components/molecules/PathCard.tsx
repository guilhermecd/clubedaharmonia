import { Link } from 'react-router';
import { Icon, type IconName } from '../atoms';

/** A way to study on the start screen ("Treino livre", "Revisão"): icon, name, one line. */
export function PathCard({ to, icon, title, line }: { to: string; icon: IconName; title: string; line: string }) {
  return (
    <Link
      to={to}
      className="flex min-h-toque-min items-center gap-3 rounded-3xl border border-borda bg-superficie px-5 py-4 text-texto transition-colors hover:border-destaque"
    >
      <Icon name={icon} size={28} />
      <span className="flex flex-1 flex-col">
        <span className="text-xl leading-7 font-bold">{title}</span>
        <span className="text-base leading-6 text-texto-secundario">{line}</span>
      </span>
      <Icon name="forward" className="text-texto-secundario" />
    </Link>
  );
}
