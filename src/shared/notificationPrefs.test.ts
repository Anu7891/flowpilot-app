import { describe, expect, it } from 'vitest';
import { allowsNotification, isPrefEnabled } from './notificationPrefs';

describe('notification prefs', () => {
  it('treats unsaved keys as ON', () => {
    expect(isPrefEnabled({}, 'taskAssigned')).toBe(true);
    expect(isPrefEnabled(null, 'comments')).toBe(true);
  });

  it('mutes only the types behind an explicit false', () => {
    const prefs = { invites: false };
    expect(allowsNotification(prefs, 'WORKSPACE_INVITE')).toBe(false);
    expect(allowsNotification(prefs, 'INVITE_ACCEPTED')).toBe(false);
    expect(allowsNotification(prefs, 'TASK_ASSIGNED')).toBe(true);
  });

  it('never mutes access-related notifications', () => {
    const allOff = { taskAssigned: false, comments: false, invites: false };
    for (const type of ['ROLE_CHANGED', 'MEMBER_REMOVED', 'MEMBER_JOINED', 'WORKSPACE_ARCHIVED']) {
      expect(allowsNotification(allOff, type)).toBe(true);
    }
  });
});
