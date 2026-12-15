import { type MouseEvent, type ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMediaQuery } from '../../hooks';
import { Card, Icon } from '../atoms';

export interface Column<T> {
  id: string;
  /** Already translated: never the name of a database field. */
  header: string;
  /** The header is only for screen readers (a column of buttons). */
  hideHeader?: boolean;
  cell: (row: T) => ReactNode;
  /** With it, the header sorts the table by this column. */
  sortValue?: (row: T) => string | number | Date;
  /** Numbers go to the right. */
  align?: 'left' | 'right';
  hideOnMobile?: boolean;
  /** Leaves the table while it is narrow (701 to 1100px: a tablet). */
  hideOnMedium?: boolean;
  /** Names the row: in bold, and the title of the card on phones. With `rowHref`, its text is the link. */
  primary?: boolean;
}

export interface Sort {
  by: string;
  dir: 'asc' | 'desc';
}

type SortValue = string | number | Date;

/** "Teoria 2" before "Teoria 10", and "Árvore" next to "arvore". */
function compare(a: SortValue, b: SortValue): number {
  if (typeof a === 'string' || typeof b === 'string') {
    return String(a).localeCompare(String(b), 'pt-BR', { numeric: true, sensitivity: 'base' });
  }
  return Number(a) - Number(b);
}

function sortRows<T>(rows: readonly T[], column: Column<T> | undefined, dir: Sort['dir']): readonly T[] {
  const value = column?.sortValue;
  if (!value) return rows;
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => sign * compare(value(a), value(b)));
}

export interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly Column<T>[];
  getRowId: (row: T) => string;
  defaultSort: Sort;
  /** A click anywhere on the row goes there (the buttons and links of the row keep their own job). */
  rowHref?: (row: T) => string;
  /** Shown in place of the rows when there are none. */
  empty: ReactNode;
  /** Accessible name of the table. */
  caption: string;
}

/**
 * A table for the teacher's lists. Each screen says its columns, and one of them is a date: the
 * list starts by it, newest first (`defaultSort`). A click on a header sorts by that column, and
 * another one inverts it. Up to 700px wide, each row is a card.
 *
 * Sorting and searching happen in the browser, with no pages: enough for the classes and students
 * of a teacher. A list that can pass about 200 rows must sort, search and page in the API.
 */
export function DataTable<T>({ rows, columns, getRowId, defaultSort, rowHref, empty, caption }: DataTableProps<T>) {
  const [sort, setSort] = useState(defaultSort);
  const asCards = useMediaQuery('(max-width: 700px)');
  const navigate = useNavigate();

  if (rows.length === 0) return <Card padding="none">{empty}</Card>;

  const sorted = sortRows(
    rows,
    columns.find((c) => c.id === sort.by),
    sort.dir,
  );
  const primary = columns.find((c) => c.primary) ?? columns[0]!;

  /** Names start from A; dates and numbers, from the newest and the largest. */
  function sortBy(column: Column<T>) {
    if (column.id === sort.by) setSort({ by: sort.by, dir: sort.dir === 'asc' ? 'desc' : 'asc' });
    else setSort({ by: column.id, dir: typeof column.sortValue!(rows[0]!) === 'string' ? 'asc' : 'desc' });
  }

  /** The link in the primary column is the way for the keyboard and for screen readers. */
  const openRow = (row: T) =>
    rowHref &&
    ((event: MouseEvent) => {
      if ((event.target as Element).closest('a, button, input, select, label')) return;
      // selecting a text to copy it is not a click
      if (window.getSelection()?.toString()) return;
      void navigate(rowHref(row));
    });
  const rowStyle = `transition-colors hover:bg-superficie ${rowHref ? 'cursor-pointer' : ''}`;
  const title = (row: T) =>
    rowHref ? (
      <Link to={rowHref(row)} className="flex min-h-11 items-center underline-offset-4 hover:underline">
        {primary.cell(row)}
        {asCards && <Icon name="forward" size={20} className="ml-auto text-texto-secundario" />}
      </Link>
    ) : (
      primary.cell(row)
    );

  if (asCards) {
    return (
      <Card as="ul" padding="none" aria-label={caption} className="divide-y divide-borda">
        {sorted.map((row) => (
          // the click on the row only widens the target of its link
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
          <li key={getRowId(row)} onClick={openRow(row)} className={`flex flex-col gap-1 p-4 ${rowStyle}`}>
            <div className="text-lg font-bold text-texto">{title(row)}</div>
            <dl className="flex flex-col gap-1">
              {columns
                .filter((c) => c !== primary && !c.hideOnMobile)
                .map((c) => (
                  <div key={c.id} className="flex min-h-8 flex-wrap items-center gap-x-2 text-base">
                    <dt className={c.hideHeader ? 'sr-only' : 'text-texto-secundario'}>{c.header}:</dt>
                    <dd className={`text-texto ${c.hideHeader ? 'mt-2' : ''}`}>{c.cell(row)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </Card>
    );
  }

  const cellStyle = (c: Column<T>) =>
    `px-3 min-[1101px]:px-4 ${c.align === 'right' ? 'text-right' : 'text-left'} ${c.hideOnMedium ? 'max-[1100px]:hidden' : ''}`;
  return (
    <Card padding="none">
      <div className="overflow-x-auto">
        <table aria-label={caption} className="w-full border-collapse text-base text-texto">
          <thead>
            <tr className="bg-superficie">
              {columns.map((c) => {
                const active = c.id === sort.by;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={`h-13 ${cellStyle(c)} text-sm font-bold tracking-wide text-texto-secundario uppercase min-[1101px]:whitespace-nowrap`}
                  >
                    {c.sortValue ? (
                      <button
                        type="button"
                        onClick={() => sortBy(c)}
                        className={`inline-flex min-h-12 items-center gap-1.5 font-bold tracking-wide uppercase hover:text-texto ${active ? 'text-texto' : ''}`}
                      >
                        {c.header}
                        <Icon
                          name="arrow-down"
                          size={16}
                          className={`transition-transform motion-reduce:transition-none ${active ? '' : 'opacity-35'} ${active && sort.dir === 'asc' ? 'rotate-180' : ''}`}
                        />
                      </button>
                    ) : (
                      <span className={c.hideHeader ? 'sr-only' : ''}>{c.header}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              // the click on the row only widens the target of its link
              <tr key={getRowId(row)} onClick={openRow(row)} className={`border-t border-borda ${rowStyle}`}>
                {columns.map((c) =>
                  c === primary ? (
                    <th key={c.id} scope="row" className={`h-16 ${cellStyle(c)} font-bold`}>
                      {title(row)}
                    </th>
                  ) : (
                    <td key={c.id} className={`h-16 ${cellStyle(c)} ${c.align === 'right' ? 'tabular-nums' : ''}`}>
                      {c.cell(row)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
