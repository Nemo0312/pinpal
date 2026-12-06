import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LibraryPicker, type LibraryOption } from './LibraryPicker';

const BUILT_IN: LibraryOption[] = [
  { id: 'a', name: 'Bench press', isCustom: false },
  { id: 'b', name: 'Squat', isCustom: false },
  { id: 'c', name: 'Old curl', isCustom: false, archivedAt: '2026-01-01T00:00:00Z' },
];

function Harness({
  onCreate,
}: {
  onCreate: (name: string) => Promise<LibraryOption>;
}): React.JSX.Element {
  const [options, setOptions] = useState(BUILT_IN);
  const [value, setValue] = useState<string>();
  return (
    <LibraryPicker
      label="Exercise"
      options={options}
      value={value}
      onChange={setValue}
      onCreateCustom={async (name) => {
        const created = await onCreate(name);
        setOptions((o) => [...o, created]);
        return created;
      }}
    />
  );
}

describe('LibraryPicker', () => {
  it('lists active options and selects one', async () => {
    const user = userEvent.setup();
    render(<Harness onCreate={vi.fn<(name: string) => Promise<LibraryOption>>()} />);
    await user.click(screen.getByRole('combobox', { name: 'Exercise' }));
    expect(screen.getByRole('option', { name: /Bench press/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Old curl/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /Squat/ }));
    expect(screen.getByRole('combobox', { name: 'Exercise' })).toHaveTextContent('Squat');
  });

  it('filters by search and offers to add a custom entry', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn<(name: string) => Promise<LibraryOption>>(async (name) => ({
      id: 'new',
      name,
      isCustom: true,
    }));
    render(<Harness onCreate={onCreate} />);
    await user.click(screen.getByRole('combobox', { name: 'Exercise' }));
    await user.type(screen.getByPlaceholderText(/search or add/i), 'Cable fly');
    expect(screen.queryByRole('option', { name: /Bench press/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /Add custom “Cable fly”/ }));
    expect(onCreate).toHaveBeenCalledWith('Cable fly');
    expect(screen.getByRole('combobox', { name: 'Exercise' })).toHaveTextContent('Cable fly');
  });

  it('does not offer to add a name that already exists', async () => {
    const user = userEvent.setup();
    render(<Harness onCreate={vi.fn<(name: string) => Promise<LibraryOption>>()} />);
    await user.click(screen.getByRole('combobox', { name: 'Exercise' }));
    await user.type(screen.getByPlaceholderText(/search or add/i), 'squat');
    expect(screen.getByRole('option', { name: /Squat/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Add custom/ })).not.toBeInTheDocument();
  });
});
