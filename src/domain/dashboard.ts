// The dashboard: a grid of widgets the user picks, orders and sizes. The layout is an ordered
// list; the grid fills it in left to right, top to bottom, and back-fills gaps with smaller
// widgets. Sizes are in grid cells: up to 4 columns wide on a large screen (2 on a phone) and
// up to 4 rows tall.
import { z } from 'zod';

export const WIDGET_KINDS = [
  'planBlock',
  'workout',
  'doses',
  'macros',
  'meals',
  'dailyLog',
  'weightTrend',
] as const;
export const widgetKindSchema = z.enum(WIDGET_KINDS);
export type WidgetKind = z.infer<typeof widgetKindSchema>;

export const MAX_WIDGET_WIDTH = 4;
export const MAX_WIDGET_HEIGHT = 4;
export const MAX_WIDGETS = 24;

export const dashboardWidgetSchema = z.object({
  id: z.string().min(1),
  kind: widgetKindSchema,
  w: z.int().min(1).max(MAX_WIDGET_WIDTH),
  h: z.int().min(1).max(MAX_WIDGET_HEIGHT),
});
export type DashboardWidget = z.infer<typeof dashboardWidgetSchema>;

export const dashboardLayoutSchema = z.array(dashboardWidgetSchema).max(MAX_WIDGETS);
export type DashboardLayout = z.infer<typeof dashboardLayoutSchema>;

export interface WidgetInfo {
  label: string;
  description: string;
  /** Size when added. */
  w: number;
  h: number;
  /** Smallest size that still shows something useful. */
  minW: number;
  minH: number;
}

export const WIDGET_INFO: Record<WidgetKind, WidgetInfo> = {
  planBlock: {
    label: 'Plan block',
    description: 'The current block, its week, and today’s day type',
    w: 2,
    h: 1,
    minW: 1,
    minH: 1,
  },
  workout: {
    label: 'Workout',
    description: 'Today’s workout and a button to log it',
    w: 2,
    h: 1,
    minW: 1,
    minH: 1,
  },
  doses: {
    label: 'Doses',
    description: 'Everything scheduled today, to tick off',
    w: 2,
    h: 3,
    minW: 2,
    minH: 1,
  },
  macros: {
    label: 'Macros',
    description: 'Target, planned and eaten today',
    w: 2,
    h: 2,
    minW: 2,
    minH: 2,
  },
  meals: {
    label: 'Meals',
    description: 'Today’s planned meals, to log',
    w: 2,
    h: 2,
    minW: 2,
    minH: 1,
  },
  dailyLog: {
    label: 'Daily log',
    description: 'Sleep, energy and your daily fields',
    w: 2,
    h: 3,
    minW: 2,
    minH: 2,
  },
  weightTrend: {
    label: 'Weight trend',
    description: 'Body weight from your check-ins',
    w: 2,
    h: 2,
    minW: 2,
    minH: 2,
  },
};

/** The starting layout: roughly what Today shows, in the same order. */
export function defaultDashboard(newId: () => string): DashboardLayout {
  return WIDGET_KINDS.map((kind) => newWidget(kind, newId()));
}

export function newWidget(kind: WidgetKind, id: string): DashboardWidget {
  const { w, h } = WIDGET_INFO[kind];
  return { id, kind, w, h };
}

export function addWidget(layout: DashboardLayout, widget: DashboardWidget): DashboardLayout {
  return layout.length >= MAX_WIDGETS ? layout : [...layout, widget];
}

export function removeWidget(layout: DashboardLayout, id: string): DashboardLayout {
  return layout.filter((w) => w.id !== id);
}

/** Moves the widget `id` to the position currently held by `overId`. */
export function moveWidget(layout: DashboardLayout, id: string, overId: string): DashboardLayout {
  const from = layout.findIndex((w) => w.id === id);
  const to = layout.findIndex((w) => w.id === overId);
  if (from < 0 || to < 0 || from === to) return layout;
  const next = [...layout];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}

/** Moves a widget one place earlier (-1) or later (+1); for buttons and the keyboard. */
export function shiftWidget(layout: DashboardLayout, id: string, by: -1 | 1): DashboardLayout {
  const from = layout.findIndex((w) => w.id === id);
  const other = layout[from + by];
  return other ? moveWidget(layout, id, other.id) : layout;
}

/** Grows or shrinks a widget, kept between its smallest useful size and the grid's limits. */
export function resizeWidget(
  layout: DashboardLayout,
  id: string,
  change: { w?: number; h?: number },
): DashboardLayout {
  return layout.map((widget) => {
    if (widget.id !== id) return widget;
    const info = WIDGET_INFO[widget.kind];
    const clamp = (value: number, min: number, max: number): number =>
      Math.min(max, Math.max(min, value));
    return {
      ...widget,
      w: clamp(widget.w + (change.w ?? 0), info.minW, MAX_WIDGET_WIDTH),
      h: clamp(widget.h + (change.h ?? 0), info.minH, MAX_WIDGET_HEIGHT),
    };
  });
}
