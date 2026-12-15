import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SearchEmpty, SearchField, matchesSearch } from '../molecules';
import { DataTable, type DataTableProps } from './DataTable';

/** A `DataTable` with its search above: what the teacher's lists use. Each screen brings the texts. */
export function SearchableTable<T>({
  rows,
  searchIn,
  search,
  ...table
}: Omit<DataTableProps<T>, 'empty'> & {
  /** The texts of a row where the search looks. */
  searchIn: (row: T) => readonly string[];
  search: {
    label: string;
    placeholder: string;
    /** "6 turmas", for the rows found. */
    count: (rows: number) => string;
    /** "Nenhuma turma encontrada" */
    notFound: string;
  };
}) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const found = rows.filter((row) => searchIn(row).some((s) => matchesSearch(s, text)));
  return (
    <div className="flex flex-col gap-4">
      <SearchField
        value={text}
        onChange={setText}
        label={search.label}
        placeholder={search.placeholder}
        count={search.count(found.length)}
      />
      <DataTable
        {...table}
        rows={found}
        empty={<SearchEmpty title={search.notFound} help={t('search.notFoundHelp')} />}
      />
    </div>
  );
}
