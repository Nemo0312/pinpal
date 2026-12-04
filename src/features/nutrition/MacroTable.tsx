import { formatNumber, type MacroTotals } from '@/domain';

const MACRO_ROWS = [
  ['protein', 'Protein', 'g'],
  ['carbs', 'Carbs', 'g'],
  ['fat', 'Fat', 'g'],
  ['kcal', 'Calories', 'kcal'],
] as const;

/** Target, planned and eaten amounts side by side. Plain numbers, no colour judgement. */
export function MacroTable({
  target,
  planned,
  eaten,
}: {
  target: MacroTotals | undefined;
  planned: MacroTotals;
  eaten: MacroTotals;
}): React.JSX.Element {
  return (
    <table className="w-full text-sm tabular-nums">
      <thead className="text-xs text-muted-foreground">
        <tr>
          <th className="py-1 text-left font-normal" scope="col">
            <span className="sr-only">Macro</span>
          </th>
          <th className="py-1 text-right font-normal" scope="col">
            Target
          </th>
          <th className="py-1 text-right font-normal" scope="col">
            Planned
          </th>
          <th className="py-1 text-right font-normal" scope="col">
            Eaten
          </th>
        </tr>
      </thead>
      <tbody>
        {MACRO_ROWS.map(([key, label, unit]) => (
          <tr key={key} className="border-t">
            <th scope="row" className="py-1.5 text-left font-normal">
              {label}
            </th>
            <td className="py-1.5 text-right text-muted-foreground">
              {target ? `${formatNumber(target[key], 0)} ${unit}` : '–'}
            </td>
            <td className="py-1.5 text-right">
              {formatNumber(planned[key], 0)} {unit}
            </td>
            <td className="py-1.5 text-right font-medium">
              {formatNumber(eaten[key], 0)} {unit}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
