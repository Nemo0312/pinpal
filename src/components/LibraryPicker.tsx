// Searchable picker for any library (exercises, foods, items, block types, ...).
// When nothing matches the search, it offers to create a custom entry on the spot.
import { useMemo, useState } from 'react';
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

export interface LibraryOption {
  id: string;
  name: string;
  isCustom: boolean;
  archivedAt?: string | undefined;
}

export interface LibraryPickerProps<T extends LibraryOption> {
  /** Accessible name for the trigger, e.g. "Exercise". */
  label: string;
  options: readonly T[];
  value: string | undefined;
  onChange: (id: string) => void;
  /** Creates and persists a custom entry with the typed name. Leave out when a name alone
   * isn't enough (e.g. foods need macros); the picker then only searches. */
  onCreateCustom?: (name: string) => Promise<T>;
  placeholder?: string;
  id?: string;
}

export function LibraryPicker<T extends LibraryOption>({
  label,
  options,
  value,
  onChange,
  onCreateCustom,
  placeholder = 'Choose…',
  id,
}: LibraryPickerProps<T>): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);

  const selected = options.find((o) => o.id === value);
  const query = search.trim().toLowerCase();

  const visible = useMemo(
    () =>
      options
        .filter((o) => !o.archivedAt || o.id === value)
        .filter((o) => o.name.toLowerCase().includes(query))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    [options, query, value],
  );
  const exactMatch = options.some((o) => !o.archivedAt && o.name.toLowerCase() === query);
  const canCreate = onCreateCustom !== undefined && query.length > 0 && !exactMatch;

  function choose(optionId: string): void {
    onChange(optionId);
    setOpen(false);
    setSearch('');
  }

  async function createCustom(): Promise<void> {
    if (!onCreateCustom) {
      return;
    }
    setCreating(true);
    try {
      const created = await onCreateCustom(search.trim());
      choose(created.id);
      toast.success(`Added “${created.name}”`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setCreating(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={label}
          className="w-full min-w-0 justify-between font-normal"
        >
          <span className={cn('truncate', !selected && 'text-muted-foreground')}>
            {selected?.name ?? placeholder}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={`Search or add ${label.toLowerCase()}…`}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {!canCreate && (
              <CommandEmpty>
                {onCreateCustom ? 'Nothing here yet. Type a name to add one.' : 'No matches.'}
              </CommandEmpty>
            )}
            {visible.length > 0 && (
              <CommandGroup>
                {visible.map((option) => (
                  <CommandItem key={option.id} value={option.id} onSelect={() => choose(option.id)}>
                    <CheckIcon className={cn(option.id === value ? 'opacity-100' : 'opacity-0')} />
                    <span className="truncate">{option.name}</span>
                    {option.isCustom && (
                      <Badge variant="secondary" className="ml-auto">
                        Custom
                      </Badge>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {canCreate && (
              <CommandGroup>
                <CommandItem
                  value="__create__"
                  disabled={creating}
                  onSelect={() => void createCustom()}
                >
                  Add custom “{search.trim()}”
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
