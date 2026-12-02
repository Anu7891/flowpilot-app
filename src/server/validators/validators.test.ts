import { describe, expect, it } from 'vitest';
import { loginSchema, signupSchema } from './auth.schema';
import { listQuerySchema } from './common';
import { createTaskSchema, listTasksQuerySchema, updateTaskSchema } from './task.schema';
import { createWorkspaceSchema, inviteMemberSchema, slugSchema, updateWorkspaceSchema } from './workspace.schema';
import { createProjectSchema, updateProjectSchema } from './project.schema';

describe('auth validators', () => {
  it('normalises email (trim + lowercase) on signup', () => {
    const dto = signupSchema.parse({ name: ' Anu ', email: '  Anu@Example.COM ', password: 'supersecret' });
    expect(dto).toEqual({ name: 'Anu', email: 'anu@example.com', password: 'supersecret' });
  });

  it('rejects short passwords with a friendly message', () => {
    const r = signupSchema.safeParse({ name: 'A', email: 'a@b.co', password: 'short' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.password).toEqual(['Password must be at least 8 characters.']);
  });

  it('rejects unknown keys (strict) so clients cannot sneak in extra fields', () => {
    expect(signupSchema.safeParse({ name: 'A', email: 'a@b.co', password: '12345678', role: 'OWNER' }).success).toBe(false);
  });

  it('login requires a non-empty password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
  });
});

describe('common list query', () => {
  it('defaults limit to 30 and coerces strings from the URL', () => {
    expect(listQuerySchema.parse({})).toEqual({ limit: 30 });
    expect(listQuerySchema.parse({ limit: '5' }).limit).toBe(5);
  });

  it.each(['0', '101', '2.5'])('rejects limit=%s', (limit) => {
    expect(listQuerySchema.safeParse({ limit }).success).toBe(false);
  });
});

describe('task validators', () => {
  it('applies status/priority defaults on create', () => {
    expect(createTaskSchema.parse({ title: '  Write tests  ' })).toEqual({
      title: 'Write tests',
      status: 'BACKLOG',
      priority: 'NONE',
    });
  });

  it('coerces dueDate strings into Dates', () => {
    const dto = createTaskSchema.parse({ title: 't', dueDate: '2026-12-25' });
    expect(dto.dueDate).toBeInstanceOf(Date);
  });

  it('rejects unknown status values', () => {
    expect(createTaskSchema.safeParse({ title: 't', status: 'WONTFIX' }).success).toBe(false);
  });

  it('rejects an empty update', () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
  });

  it('accepts a board move (status + position)', () => {
    expect(updateTaskSchema.parse({ status: 'DONE', position: 1.5 })).toEqual({ status: 'DONE', position: 1.5 });
  });

  it('rejects non-positive positions', () => {
    expect(updateTaskSchema.safeParse({ position: 0 }).success).toBe(false);
  });

  it('allows larger page sizes for board task lists (max 200)', () => {
    expect(listTasksQuerySchema.parse({}).limit).toBe(100);
    expect(listTasksQuerySchema.safeParse({ limit: '201' }).success).toBe(false);
  });
});

describe('workspace validators', () => {
  it.each(['abc', 'my-team', 'team-42', 'a'.repeat(32)])('accepts slug %s', (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });

  it.each(['ab', '-team', 'team-', 'My-Team', 'my_team', 'a'.repeat(33)])('rejects slug %s', (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(false);
  });

  it('createWorkspace requires a name and a valid slug', () => {
    expect(createWorkspaceSchema.safeParse({ name: 'Team', slug: 'team' }).success).toBe(true);
    expect(createWorkspaceSchema.safeParse({ name: '  ', slug: 'team' }).success).toBe(false);
  });

  it('updateWorkspace validates hex colors', () => {
    expect(updateWorkspaceSchema.safeParse({ color: '#4650C7' }).success).toBe(true);
    expect(updateWorkspaceSchema.safeParse({ color: 'blue' }).success).toBe(false);
  });

  it('invites default to MEMBER and can never assign OWNER', () => {
    expect(inviteMemberSchema.parse({ email: 'X@Y.io' })).toEqual({ email: 'x@y.io', role: 'MEMBER' });
    expect(inviteMemberSchema.safeParse({ email: 'x@y.io', role: 'OWNER' }).success).toBe(false);
  });
});

describe('project validators', () => {
  it('trims the name and rejects blank names', () => {
    expect(createProjectSchema.parse({ name: '  Launch  ' }).name).toBe('Launch');
    expect(createProjectSchema.safeParse({ name: '   ' }).success).toBe(false);
  });

  it('rejects an empty update and unknown statuses', () => {
    expect(updateProjectSchema.safeParse({}).success).toBe(false);
    expect(updateProjectSchema.safeParse({ status: 'DONE' }).success).toBe(false);
    expect(updateProjectSchema.safeParse({ status: 'COMPLETED' }).success).toBe(true);
  });
});
