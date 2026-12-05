import { describe, expect, it } from 'vitest';
import { updateSettingsSchema } from '../server/validators/settings.schema';
import { PROJECT_VIEWS, toProjectView } from './projectView';

describe('toProjectView', () => {
  it('keeps every view that exists', () => {
    for (const v of PROJECT_VIEWS) expect(toProjectView(v)).toBe(v);
  });

  it('maps the old "timeline" value to the calendar', () => {
    expect(toProjectView('timeline')).toBe('calendar');
  });

  it('falls back to the board for missing or unknown values', () => {
    for (const v of [undefined, null, '', 'gantt']) expect(toProjectView(v)).toBe('board');
  });
});

describe('updateSettingsSchema defaultView', () => {
  it('accepts the calendar and normalises "timeline"', () => {
    expect(updateSettingsSchema.parse({ defaultView: 'calendar' })).toEqual({ defaultView: 'calendar' });
    expect(updateSettingsSchema.parse({ defaultView: 'timeline' })).toEqual({ defaultView: 'calendar' });
  });

  it('rejects unknown views', () => {
    expect(updateSettingsSchema.safeParse({ defaultView: 'gantt' }).success).toBe(false);
  });
});
