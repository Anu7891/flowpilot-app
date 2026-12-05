import { describe, expect, it } from 'vitest';
import { notificationHref } from './notificationLinks';

const tasks = new Map([['t1', { slug: 'acme', projectId: 'p1' }]]);

describe('notificationHref', () => {
  it('deep-links to a task the viewer can open', () => {
    expect(notificationHref({ type: 'COMMENT_ADDED', metadata: { taskId: 't1' } }, tasks)).toBe('/w/acme/projects/p1?task=t1');
  });

  it('gives no link for a deleted or inaccessible task', () => {
    expect(notificationHref({ type: 'TASK_ASSIGNED', metadata: { taskId: 'gone' } }, tasks)).toBeNull();
  });

  it('sends invites to the invite page', () => {
    expect(notificationHref({ type: 'WORKSPACE_INVITE', metadata: { token: 'abc', workspaceSlug: 'acme' } }, tasks)).toBe('/invite/abc');
  });

  it('links to the workspace, except after removal', () => {
    expect(notificationHref({ type: 'ROLE_CHANGED', metadata: { workspaceSlug: 'acme' } }, tasks)).toBe('/w/acme');
    expect(notificationHref({ type: 'MEMBER_REMOVED', metadata: { workspaceSlug: 'acme' } }, tasks)).toBeNull();
    expect(notificationHref({ type: 'ROLE_CHANGED', metadata: null }, tasks)).toBeNull();
  });
});
