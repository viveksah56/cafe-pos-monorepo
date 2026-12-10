import { createSortedRowModel, rowSortingFeature, sortFns, tableFeatures, useTable, type ColumnDef, type RowData } from "@tanstack/react-table";
import { ArrowDown, ArrowDownUp, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns });
export type RecordsColumn<T extends RowData> = ColumnDef<typeof features, T>;

export function RecordsTable<T extends RowData>({ title, rows, columns, rowKey, empty }: {
  title: string; rows: T[]; columns: RecordsColumn<T>[]; rowKey: (row: T) => string; empty: string;
}) {
  const table = useTable({ features, data: rows, columns, getRowId: rowKey });
  return <div role="region" aria-label={title} tabIndex={0}
    className="records-surface">
    <Table aria-label={title}>
      <TableHeader>{table.getHeaderGroups().map((group) => <TableRow key={group.id}>
        {group.headers.map((header) => {
          const { id, column } = header;
          const sort = column.getIsSorted();
          const Icon = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ArrowDownUp;
          const name = <table.FlexRender header={header} />;
          return <TableHead key={id} aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}>
            {column.getCanSort() ? <Button type="button" variant="ghost" size="sm" onClick={column.getToggleSortingHandler()}>
              {name}<Icon data-icon="inline-end" aria-hidden />
            </Button> : name}
          </TableHead>;
        })}
      </TableRow>)}</TableHeader>
      <TableBody>{rows.length ? table.getRowModel().rows.map((row) => <TableRow key={row.id}>
        {row.getAllCells().map((cell) => <TableCell key={cell.id}>{<table.FlexRender cell={cell} />}</TableCell>)}
      </TableRow>) : <TableRow><TableCell colSpan={columns.length} className="p-6 text-center text-muted-foreground">{empty}</TableCell></TableRow>}</TableBody>
    </Table>
  </div>;
}
