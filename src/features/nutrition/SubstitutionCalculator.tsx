import { useState } from 'react';
import { LibraryPicker } from '@/components/LibraryPicker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatNumber, substitute, type MatchOn } from '@/domain';
import { useCollection } from '@/store/hooks';
import { formatMacros, useFoodMap } from './macros';

const MATCH_LABELS: Record<MatchOn, string> = {
  protein: 'protein',
  carbs: 'carbs',
  fat: 'fat',
  kcal: 'calories',
};

function signed(value: number, unit: string): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) {
    return `same ${unit === 'kcal' ? 'calories' : unit}`;
  }
  return `${rounded > 0 ? '+' : '−'}${formatNumber(Math.abs(rounded), unit === 'kcal' ? 0 : 1)} ${unit}`;
}

export function SubstitutionCalculator(): React.JSX.Element {
  const foods = useCollection('foods');
  const foodMap = useFoodMap();
  const [fromId, setFromId] = useState<string>();
  const [toId, setToId] = useState<string>();
  const [grams, setGrams] = useState('');
  const [matchOn, setMatchOn] = useState<MatchOn>('protein');
  const from = fromId ? foodMap.get(fromId) : undefined;
  const to = toId ? foodMap.get(toId) : undefined;
  const amount = Number(grams);
  const result = from && to && amount > 0 ? substitute(from, amount, to, matchOn) : undefined;

  return (
    <section aria-labelledby="swap-heading" className="grid gap-3 rounded-xl border p-4">
      <div>
        <h2 id="swap-heading" className="font-medium">
          Swap a food
        </h2>
        <p className="text-sm text-muted-foreground">
          Grams needed = amount wanted ÷ amount per 100 g of the new food × 100.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_6rem]">
        <div className="grid gap-2">
          <Label>Instead of</Label>
          <LibraryPicker
            label="Food to replace"
            options={foods}
            value={fromId}
            onChange={setFromId}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="swap-grams">Grams</Label>
          <Input
            id="swap-grams"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={grams}
            onChange={(e) => setGrams(e.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <div className="grid gap-2">
          <Label>Use</Label>
          <LibraryPicker label="Replacement food" options={foods} value={toId} onChange={setToId} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="swap-match">Keeping the same</Label>
          <Select value={matchOn} onValueChange={(v) => setMatchOn(v as MatchOn)}>
            <SelectTrigger id="swap-match" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MATCH_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {from && to && amount > 0 && (
        <div role="status" className="rounded-lg bg-muted/50 px-3 py-2 text-sm">
          {result ? (
            <>
              <p className="font-medium">
                {formatNumber(result.grams, 0)} g {to.name}
              </p>
              <p className="text-muted-foreground tabular-nums">
                {formatNumber(amount, 0)} g {from.name}: {formatMacros(result.from)}
              </p>
              <p className="text-muted-foreground tabular-nums">
                {formatNumber(result.grams, 0)} g {to.name}: {formatMacros(result.to)}
              </p>
              <p className="mt-1 tabular-nums">
                Difference:{' '}
                {(['protein', 'carbs', 'fat'] as const)
                  .filter((k) => k !== matchOn)
                  .map((k) => `${k} ${signed(result.difference[k], 'g')}`)
                  .join(', ')}
                {matchOn !== 'kcal' && `, ${signed(result.difference.kcal, 'kcal')}`}
              </p>
            </>
          ) : (
            <p>
              {to.name} has no {MATCH_LABELS[matchOn]}, so it can’t replace it on that basis.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
