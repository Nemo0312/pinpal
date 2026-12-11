// A customisable dashboard: widgets in a grid that the user can reorder (drag, or the Earlier
// and Later buttons), resize, add and remove. Changes are a draft until Done saves them to the
// encrypted settings.
import { useState } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  addWidget,
  defaultDashboard,
  MAX_WIDGET_HEIGHT,
  MAX_WIDGET_WIDTH,
  moveWidget,
  newWidget,
  removeWidget,
  resizeWidget,
  shiftWidget,
  WIDGET_INFO,
  WIDGET_KINDS,
  type DashboardLayout,
  type DashboardWidget,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { saveDashboardLayout, useDashboardLayout } from './useDashboardLayout';
import { useTodayPlan, type TodayPlan } from './useTodayPlan';
import { WidgetBody } from './widgets';

// Two columns until the grid itself is 48rem wide (anything wider than one column spans both),
// then four. Sized by the grid's own width, so the sidebar doesn't squeeze four columns in.
const WIDTH_CLASS: Record<number, string> = {
  1: 'col-span-1',
  2: 'col-span-2',
  3: 'col-span-2 @3xl:col-span-3',
  4: 'col-span-2 @3xl:col-span-4',
};
const HEIGHT_CLASS: Record<number, string> = {
  1: 'row-span-1',
  2: 'row-span-2',
  3: 'row-span-3',
  4: 'row-span-4',
};

function Tile({
  widget,
  plan,
  editing,
  selected,
  onSelect,
}: {
  widget: DashboardWidget;
  plan: TodayPlan;
  editing: boolean;
  selected: boolean;
  onSelect: () => void;
}): React.JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.id,
    disabled: !editing,
  });
  const label = WIDGET_INFO[widget.kind].label;
  return (
    <section
      ref={setNodeRef}
      aria-label={label}
      data-widget={widget.kind}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-card',
        WIDTH_CLASS[widget.w],
        HEIGHT_CLASS[widget.h],
        editing && 'cursor-grab touch-manipulation select-none',
        editing && selected && 'ring-2 ring-primary',
        isDragging && 'z-10 cursor-grabbing shadow-lg',
      )}
      {...(editing
        ? { ...attributes, ...listeners, 'aria-pressed': selected, onClick: onSelect }
        : {})}
    >
      <h2 className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 text-sm font-medium text-muted-foreground">
        {label}
        {editing && (
          <span className="text-xs font-normal tabular-nums">
            {widget.w} × {widget.h}
          </span>
        )}
      </h2>
      {/* While editing, taps go to the tile (select, drag), not to the widget inside. */}
      <div inert={editing} className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <WidgetBody kind={widget.kind} plan={plan} />
      </div>
    </section>
  );
}

function AddWidgetDialog({
  layout,
  open,
  onOpenChange,
  onAdd,
}: {
  layout: DashboardLayout;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (widget: DashboardWidget) => void;
}): React.JSX.Element {
  const available = WIDGET_KINDS.filter((kind) => !layout.some((w) => w.kind === kind));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a widget</DialogTitle>
          <DialogDescription>
            {available.length > 0
              ? 'It goes at the end; drag it where you want it.'
              : 'Every widget is already on the dashboard.'}
          </DialogDescription>
        </DialogHeader>
        <ul className="divide-y rounded-xl border">
          {available.map((kind) => (
            <li key={kind}>
              <button
                type="button"
                className="w-full px-4 py-3 text-left hover:bg-accent"
                onClick={() => onAdd(newWidget(kind, crypto.randomUUID()))}
              >
                <span className="block font-medium">{WIDGET_INFO[kind].label}</span>
                <span className="block text-sm text-muted-foreground">
                  {WIDGET_INFO[kind].description}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function EditToolbar({
  layout,
  selected,
  onChange,
  onAdd,
  onReset,
  onCancel,
  onDone,
}: {
  layout: DashboardLayout;
  selected: DashboardWidget | undefined;
  onChange: (layout: DashboardLayout) => void;
  onAdd: () => void;
  onReset: () => void;
  onCancel: () => void;
  onDone: () => void;
}): React.JSX.Element {
  const info = selected && WIDGET_INFO[selected.kind];
  const index = selected ? layout.findIndex((w) => w.id === selected.id) : -1;
  return (
    <div className="sticky top-0 z-20 -mx-4 mb-4 grid gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onAdd}>
          Add widget
        </Button>
        <Button size="sm" variant="outline" onClick={onReset}>
          Reset
        </Button>
        <span className="flex-1" />
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
      {selected && info ? (
        <div className="flex flex-wrap items-center gap-2" aria-label={`${info.label} widget`}>
          <span className="mr-1 text-sm font-medium">{info.label}</span>
          <Button
            size="sm"
            variant="outline"
            disabled={index <= 0}
            onClick={() => onChange(shiftWidget(layout, selected.id, -1))}
          >
            Earlier
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={index >= layout.length - 1}
            onClick={() => onChange(shiftWidget(layout, selected.id, 1))}
          >
            Later
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={selected.w <= info.minW}
            onClick={() => onChange(resizeWidget(layout, selected.id, { w: -1 }))}
          >
            Narrower
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={selected.w >= MAX_WIDGET_WIDTH}
            onClick={() => onChange(resizeWidget(layout, selected.id, { w: 1 }))}
          >
            Wider
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={selected.h <= info.minH}
            onClick={() => onChange(resizeWidget(layout, selected.id, { h: -1 }))}
          >
            Shorter
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={selected.h >= MAX_WIDGET_HEIGHT}
            onClick={() => onChange(resizeWidget(layout, selected.id, { h: 1 }))}
          >
            Taller
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onChange(removeWidget(layout, selected.id))}
          >
            Remove
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Drag a widget to move it, or tap one to resize or remove it.
        </p>
      )}
    </div>
  );
}

export function DashboardScreen(): React.JSX.Element {
  const saved = useDashboardLayout();
  const plan = useTodayPlan();
  const [draft, setDraft] = useState<DashboardLayout>();
  const [selectedId, setSelectedId] = useState<string>();
  const [adding, setAdding] = useState(false);
  const editing = draft !== undefined;
  const layout = draft ?? saved;
  const selected = layout.find((w) => w.id === selectedId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // A short hold before dragging, so swiping still scrolls the page on a phone.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const labelOf = (id: string | number): string => {
    const widget = layout.find((w) => w.id === id);
    return widget ? WIDGET_INFO[widget.kind].label : 'widget';
  };
  const positionOf = (id: string | number): number => layout.findIndex((w) => w.id === id) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${labelOf(active.id)}, position ${positionOf(active.id)} of ${layout.length}.`,
    onDragOver: ({ active, over }) =>
      over ? `${labelOf(active.id)} is over position ${positionOf(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Dropped ${labelOf(active.id)} at position ${positionOf(over.id)}.`
        : `Dropped ${labelOf(active.id)}.`,
    onDragCancel: ({ active }) => `Moving ${labelOf(active.id)} cancelled.`,
  };

  function onDragEnd({ active, over }: DragEndEvent): void {
    if (over) setDraft(moveWidget(layout, String(active.id), String(over.id)));
  }

  function stopEditing(): void {
    setDraft(undefined);
    setSelectedId(undefined);
  }

  async function done(): Promise<void> {
    try {
      await saveDashboardLayout(draft);
      toast.success('Dashboard saved');
      stopEditing();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={format(plan.now, 'EEEE d MMMM')}
        actions={
          !editing && (
            <Button size="sm" variant="outline" onClick={() => setDraft(saved)}>
              Edit layout
            </Button>
          )
        }
      />
      {editing && (
        <EditToolbar
          layout={layout}
          selected={selected}
          onChange={setDraft}
          onAdd={() => setAdding(true)}
          onReset={() => {
            setDraft(defaultDashboard(() => crypto.randomUUID()));
            setSelectedId(undefined);
          }}
          onCancel={stopEditing}
          onDone={() => void done()}
        />
      )}
      {layout.length === 0 && (
        <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          No widgets. {editing ? 'Add one above.' : 'Choose Edit layout to add some.'}
        </div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              'To move a widget, press space or enter, use the arrow keys, then press space or enter again to drop it, or escape to cancel.',
          },
        }}
      >
        <SortableContext items={layout.map((w) => w.id)} strategy={rectSortingStrategy}>
          <div className="@container">
            <div className="grid grid-flow-row-dense auto-rows-[8.5rem] grid-cols-2 gap-3 @3xl:grid-cols-4">
              {layout.map((widget) => (
                <Tile
                  key={widget.id}
                  widget={widget}
                  plan={plan}
                  editing={editing}
                  selected={widget.id === selectedId}
                  onSelect={() => setSelectedId(widget.id === selectedId ? undefined : widget.id)}
                />
              ))}
            </div>
          </div>
        </SortableContext>
      </DndContext>
      <AddWidgetDialog
        layout={layout}
        open={adding}
        onOpenChange={setAdding}
        onAdd={(widget) => {
          setDraft(addWidget(layout, widget));
          setSelectedId(widget.id);
          setAdding(false);
        }}
      />
    </>
  );
}
