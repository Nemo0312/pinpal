import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatNumber, kcalOf, type Food } from '@/domain';
import { useCollection } from '@/store/hooks';
import { FoodDialog } from './FoodDialog';
import { BASIS_LABELS } from './macros';

export function FoodsScreen(): React.JSX.Element {
  const foods = useCollection('foods');
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, Food[]>();
    for (const f of foods
      .filter((f) => !f.archivedAt && f.name.toLowerCase().includes(q))
      .toSorted((a, b) => a.name.localeCompare(b.name))) {
      const key = f.category ?? 'Other';
      map.set(key, [...(map.get(key) ?? []), f]);
    }
    return [...map.entries()].toSorted(([a], [b]) => a.localeCompare(b));
  }, [foods, query]);

  return (
    <>
      <PageHeader
        title="Foods"
        description="Values per 100 g. Built-in foods come from USDA FoodData Central."
        backTo="/nutrition"
        actions={
          <div className="flex flex-wrap justify-end gap-2">
            <Button asChild variant="outline">
              <Link to="/more/bulk">Bulk add & edit</Link>
            </Button>
            <FoodDialog trigger={<Button>New food</Button>} />
          </div>
        }
      />
      <Input
        aria-label="Search foods"
        placeholder="Search"
        className="mb-4"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="grid gap-5">
        {groups.map(([group, list]) => (
          <section key={group} aria-label={group} className="grid gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">{group}</h2>
            <ul className="divide-y rounded-xl border text-sm">
              {list.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block">
                      {f.name}{' '}
                      <span className="text-muted-foreground">({BASIS_LABELS[f.basis]})</span>
                    </span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {formatNumber(f.per100g.protein, 1)} P · {formatNumber(f.per100g.carbs, 1)} C
                      · {formatNumber(f.per100g.fat, 1)} F · {formatNumber(kcalOf(f.per100g), 0)}{' '}
                      kcal
                    </span>
                  </span>
                  {f.isEstimate && <Badge variant="outline">Estimate</Badge>}
                  {f.isCustom && <Badge variant="secondary">Custom</Badge>}
                  <FoodDialog
                    food={f}
                    trigger={
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {groups.length === 0 && <p className="text-sm text-muted-foreground">No matches.</p>}
      </div>
    </>
  );
}
