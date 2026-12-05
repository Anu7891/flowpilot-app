import { describe, expect, it } from 'vitest';
import { describeActivity } from './activity';

const target = { label: 'Ship it', href: '/w/acme/projects/p1?task=t1' };

describe('describeActivity', () => {
  it('uses the current name of the task', () => {
    expect(describeActivity({ action: 'task.created', metadata: { title: 'Old name' }, target }))
      .toEqual({ verb: 'created', subject: 'Ship it', suffix: '' });
  });

  it('falls back to the recorded title when the task is gone', () => {
    expect(describeActivity({ action: 'task.deleted', metadata: { title: 'Old name' }, target: null }).subject).toBe('Old name');
    expect(describeActivity({ action: 'comment.added', metadata: {}, target: null }).subject).toBe('a task');
  });

  it('says where a task moved', () => {
    expect(describeActivity({ action: 'task.status_changed', metadata: { from: 'TODO', to: 'IN_REVIEW' }, target }).suffix).toBe('to In review');
    expect(describeActivity({ action: 'task.status_changed', metadata: null, target }).suffix).toBe('');
  });

  it('does not show invited email addresses', () => {
    const text = describeActivity({ action: 'invitation.sent', metadata: { email: 'a@b.co' }, target: null });
    expect(JSON.stringify(text)).not.toContain('a@b.co');
  });

  it('has a safe fallback for unknown actions', () => {
    expect(describeActivity({ action: 'something.new', metadata: {}, target: null }).verb).toBe('made a change');
  });
});
