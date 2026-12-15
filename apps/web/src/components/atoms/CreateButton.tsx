import type { ReactNode } from 'react';
import { Button } from './Button';
import { ButtonLink } from './ButtonLink';
import { Icon } from './Icon';

/** The orange button that starts something new ("+ Nova turma"): a link (`to`) or an action (`onClick`). */
export function CreateButton({
  children,
  ...action
}: { children: ReactNode } & ({ to: string; onClick?: never } | { to?: never; onClick: () => void })) {
  const content = (
    <>
      <Icon name="plus" size={20} />
      {children}
    </>
  );
  if (action.to !== undefined) {
    return (
      <ButtonLink variant="accent" to={action.to}>
        {content}
      </ButtonLink>
    );
  }
  return (
    <Button
      variant="accent"
      onClick={action.onClick}
      className="inline-flex items-center justify-center gap-2 px-5! text-base!"
    >
      {content}
    </Button>
  );
}
