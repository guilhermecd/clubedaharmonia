/** What every tab gets from the screen, which keeps it while another tab is open. */
export interface LabTabProps<State> {
  state: State;
  onState: (next: State) => void;
  /** "Mostrar os nomes nas teclas", the same in every tab. */
  names: boolean;
  onNames: (names: boolean) => void;
}
