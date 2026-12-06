import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TrackingField, TrackingValue } from '@/domain';
import { TrackingFieldInput } from './TrackingFieldInput';

const base = {
  id: '6f1c2b6e-8c1d-4c4f-9a8e-2b8f1c7d9e01',
  isCustom: true,
  scope: 'daily' as const,
  createdAt: '2026-12-04T09:00:00.000Z',
  updatedAt: '2026-12-04T09:00:00.000Z',
};

describe('TrackingFieldInput', () => {
  it('renders a number input with its unit', async () => {
    const field: TrackingField = { ...base, name: 'Waist', valueType: 'number', unit: 'cm' };
    const onChange = vi.fn<(value: TrackingValue | undefined) => void>();
    render(<TrackingFieldInput field={field} value={undefined} onChange={onChange} />);
    expect(screen.getByText('cm')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Waist'), '8');
    expect(onChange).toHaveBeenLastCalledWith(8);
  });

  it('renders one choice per scale step', async () => {
    const field: TrackingField = { ...base, name: 'Mood', valueType: 'scale', min: 1, max: 5 };
    const onChange = vi.fn<(value: TrackingValue | undefined) => void>();
    render(<TrackingFieldInput field={field} value={undefined} onChange={onChange} />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    await userEvent.click(screen.getByLabelText('4'));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('renders a checkbox for yes/no fields', async () => {
    const field: TrackingField = { ...base, name: 'Fasted', valueType: 'boolean' };
    const onChange = vi.fn<(value: TrackingValue | undefined) => void>();
    render(<TrackingFieldInput field={field} value={false} onChange={onChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Fasted' }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('clears text fields back to undefined', async () => {
    const field: TrackingField = { ...base, name: 'Note', valueType: 'text' };
    const onChange = vi.fn<(value: TrackingValue | undefined) => void>();
    render(<TrackingFieldInput field={field} value="x" onChange={onChange} />);
    await userEvent.clear(screen.getByLabelText('Note'));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
