// Renders the right input for a user-defined tracking field.
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { TrackingField, TrackingValue } from '@/domain';

export interface TrackingFieldInputProps {
  field: TrackingField;
  value: TrackingValue | undefined;
  onChange: (value: TrackingValue | undefined) => void;
}

export function TrackingFieldInput({
  field,
  value,
  onChange,
}: TrackingFieldInputProps): React.JSX.Element {
  const inputId = `tracking-${field.id}`;

  switch (field.valueType) {
    case 'number':
      return (
        <div className="grid gap-2">
          <Label htmlFor={inputId}>{field.name}</Label>
          <div className="flex items-center gap-2">
            <Input
              id={inputId}
              type="number"
              inputMode="decimal"
              step="any"
              value={typeof value === 'number' ? value : ''}
              onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
            />
            {field.unit && <span className="text-sm text-muted-foreground">{field.unit}</span>}
          </div>
        </div>
      );
    case 'scale': {
      const steps = Array.from({ length: field.max - field.min + 1 }, (_, i) => field.min + i);
      return (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">{field.name}</legend>
          <RadioGroup
            className="flex flex-wrap gap-3"
            value={typeof value === 'number' ? String(value) : ''}
            onValueChange={(v) => onChange(Number(v))}
          >
            {steps.map((step) => (
              <div key={step} className="flex items-center gap-1.5">
                <RadioGroupItem value={String(step)} id={`${inputId}-${step}`} />
                <Label htmlFor={`${inputId}-${step}`}>{step}</Label>
              </div>
            ))}
          </RadioGroup>
        </fieldset>
      );
    }
    case 'boolean':
      return (
        <div className="flex items-center gap-2">
          <Checkbox
            id={inputId}
            checked={value === true}
            onCheckedChange={(checked) => onChange(checked === true)}
          />
          <Label htmlFor={inputId}>{field.name}</Label>
        </div>
      );
    case 'text':
      return (
        <div className="grid gap-2">
          <Label htmlFor={inputId}>{field.name}</Label>
          <Input
            id={inputId}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value === '' ? undefined : e.target.value)}
          />
        </div>
      );
  }
}
