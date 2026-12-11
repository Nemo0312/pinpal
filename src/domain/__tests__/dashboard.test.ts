import { describe, expect, it } from 'vitest';
import {
  addWidget,
  dashboardLayoutSchema,
  defaultDashboard,
  MAX_WIDGETS,
  moveWidget,
  newWidget,
  removeWidget,
  resizeWidget,
  shiftWidget,
  WIDGET_KINDS,
  type DashboardLayout,
} from '../dashboard';

function ids(layout: DashboardLayout): string[] {
  return layout.map((w) => w.id);
}

const layout: DashboardLayout = [
  newWidget('planBlock', 'a'),
  newWidget('doses', 'b'),
  newWidget('macros', 'c'),
];

describe('dashboard layout', () => {
  it('starts with one of each widget, valid against the schema', () => {
    let n = 0;
    const initial = defaultDashboard(() => `w${n++}`);
    expect(initial.map((w) => w.kind)).toEqual([...WIDGET_KINDS]);
    expect(dashboardLayoutSchema.safeParse(initial).success).toBe(true);
  });

  it('moves a widget to another widget’s place', () => {
    expect(ids(moveWidget(layout, 'a', 'c'))).toEqual(['b', 'c', 'a']);
    expect(ids(moveWidget(layout, 'c', 'a'))).toEqual(['c', 'a', 'b']);
    expect(moveWidget(layout, 'a', 'missing')).toBe(layout);
  });

  it('shifts a widget one place, staying put at the ends', () => {
    expect(ids(shiftWidget(layout, 'b', -1))).toEqual(['b', 'a', 'c']);
    expect(ids(shiftWidget(layout, 'b', 1))).toEqual(['a', 'c', 'b']);
    expect(shiftWidget(layout, 'a', -1)).toBe(layout);
    expect(shiftWidget(layout, 'c', 1)).toBe(layout);
  });

  it('resizes within the widget’s smallest size and the grid', () => {
    expect(resizeWidget(layout, 'b', { w: 1, h: 1 })[1]).toMatchObject({ w: 3, h: 4 });
    expect(resizeWidget(layout, 'b', { w: 5, h: 5 })[1]).toMatchObject({ w: 4, h: 4 });
    // Doses needs two columns and one row at least.
    expect(resizeWidget(layout, 'b', { w: -3, h: -5 })[1]).toMatchObject({ w: 2, h: 1 });
    expect(resizeWidget(layout, 'a', { w: -3 })[0]).toMatchObject({ w: 1 });
  });

  it('adds up to the limit and removes by id', () => {
    expect(ids(addWidget(layout, newWidget('meals', 'd')))).toEqual(['a', 'b', 'c', 'd']);
    const full = Array.from({ length: MAX_WIDGETS }, (_, i) => newWidget('meals', `m${i}`));
    expect(addWidget(full, newWidget('meals', 'x'))).toBe(full);
    expect(ids(removeWidget(layout, 'b'))).toEqual(['a', 'c']);
  });
});
