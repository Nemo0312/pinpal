import type { ExportTable } from '@/export/tables';

/** A read-only table from a review file. */
export function ReviewTable({ table }: { table: ExportTable }): React.JSX.Element {
  return (
    <div className="grid gap-1">
      <h4 className="text-sm font-medium">{table.title}</h4>
      {table.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">None in this range.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 text-left">
              <tr>
                {table.columns.map((c) => (
                  <th key={c} scope="col" className="px-2 py-1.5 font-medium whitespace-nowrap">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i} className="border-t">
                  {row.map((cell, j) => (
                    <td key={j} className="px-2 py-1.5 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
