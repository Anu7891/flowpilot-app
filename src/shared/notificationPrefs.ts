/**
 * Workspace notification preferences, shared by the settings UI and the server.
 *
 * Prefs are opt-OUT: a key that was never saved counts as ON. Only an explicit
 * `false` mutes something, so old workspaces (`{}`) keep getting notifications.
 */
export type NotificationPrefKey = 'taskAssigned' | 'comments' | 'invites';

/** Notification types a workspace may mute. Types not listed here (role changed, removed, archived…) are always sent. */
const PREF_FOR_TYPE: Partial<Record<string, NotificationPrefKey>> = {
  TASK_ASSIGNED: 'taskAssigned',
  COMMENT_ADDED: 'comments',
  WORKSPACE_INVITE: 'invites',
  INVITE_ACCEPTED: 'invites',
};

export function isPrefEnabled(prefs: unknown, key: string): boolean {
  if (!prefs || typeof prefs !== 'object') return true;
  return (prefs as Record<string, unknown>)[key] !== false;
}

export function allowsNotification(prefs: unknown, type: string): boolean {
  const key = PREF_FOR_TYPE[type];
  return key ? isPrefEnabled(prefs, key) : true;
}
