/** Turns an activity-log row into the words shown in the workspace's activity feed. */
import type { TaskStatus } from './enums';

/** The task or project a row is about, if the viewer can still open it. */
export type ActivityTarget = { label: string; href: string };

export type ActivityText = { verb: string; subject: string | null; suffix: string };

const STATUS: Record<TaskStatus, string> = {
  BACKLOG: 'Backlog', TODO: 'To do', IN_PROGRESS: 'In progress',
  IN_REVIEW: 'In review', DONE: 'Done', CANCELED: 'Canceled',
};

export function describeActivity(row: { action: string; metadata: unknown; target: ActivityTarget | null; person?: string | null }): ActivityText {
  const meta = (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' && v ? v : null);
  const say = (verb: string, subject: string | null = null, suffix = '') => ({ verb, subject, suffix });
  /** Current name if it still exists, else the name recorded at the time. */
  const named = (fallback: string) => row.target?.label ?? str(meta.title) ?? str(meta.name) ?? fallback;
  const role = str(meta.role)?.toLowerCase();
  const toRole = str(meta.to)?.toLowerCase();
  const who = str(row.person);
  const status = STATUS[meta.to as TaskStatus];

  switch (row.action) {
    case 'task.created': return say('created', named('a task'));
    case 'task.updated': return say('updated', named('a task'));
    case 'task.moved': return say('reordered', named('a task'));
    case 'task.status_changed': return say('moved', named('a task'), status ? `to ${status}` : '');
    case 'task.deleted': return say('deleted', named('a task'));
    case 'comment.added': return say('commented on', named('a task'));
    case 'project.created': return say('created project', named('(unnamed)'));
    case 'project.updated': return say('updated project', named('(unnamed)'));
    case 'project.deleted': return say('deleted project', named('(unnamed)'));
    case 'workspace.updated': return say('updated the workspace');
    case 'workspace.archived': return say('archived the workspace');
    case 'workspace.deleted': return say('deleted the workspace');
    case 'workspace.settings_updated': return say('changed the workspace preferences');
    case 'member.invited': return say(`added ${who ?? 'a member'}${role ? ` as ${role}` : ''}`);
    case 'member.role_changed': return say(who ? `changed ${who}’s role${toRole ? ` to ${toRole}` : ''}` : toRole ? `changed a member’s role to ${toRole}` : 'changed a member’s role');
    case 'member.left': return say('left the workspace');
    case 'member.removed': return say(`removed ${who ?? 'a member'}`);
    // The invited address is deliberately left out of the feed.
    case 'invitation.sent': return say('sent an invitation');
    case 'invitation.accepted': return say('joined the workspace');
    case 'invitation.revoked': return say('revoked an invitation');
    default: return say('made a change');
  }
}
