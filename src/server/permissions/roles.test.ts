import { describe, expect, it } from 'vitest';
import { can, PERMISSIONS, type Permission } from './roles';
import { WORKSPACE_ROLES } from '@/src/shared/enums';

describe('can() — role/permission matrix', () => {
  it('OWNER can do everything', () => {
    for (const p of PERMISSIONS) expect(can('OWNER', p)).toBe(true);
  });

  it('ADMIN can do everything except delete the workspace', () => {
    for (const p of PERMISSIONS) expect(can('ADMIN', p)).toBe(p !== 'delete_workspace');
  });

  it('MEMBER can work on tasks/projects but not manage the workspace', () => {
    const allowed: Permission[] = ['view', 'comment', 'create_task', 'edit_task', 'delete_task', 'create_project'];
    for (const p of PERMISSIONS) expect(can('MEMBER', p)).toBe(allowed.includes(p));
  });

  it('GUEST can only view and comment', () => {
    for (const p of PERMISSIONS) expect(can('GUEST', p)).toBe(p === 'view' || p === 'comment');
  });

  it('only OWNER can delete a workspace', () => {
    const who = WORKSPACE_ROLES.filter((r) => can(r, 'delete_workspace'));
    expect(who).toEqual(['OWNER']);
  });

  it('every role can view (no role is locked out of reading)', () => {
    for (const r of WORKSPACE_ROLES) expect(can(r, 'view')).toBe(true);
  });

  it('permissions are monotonic: a higher role never has fewer permissions', () => {
    const order = ['GUEST', 'MEMBER', 'ADMIN', 'OWNER'] as const;
    for (let i = 1; i < order.length; i++) {
      for (const p of PERMISSIONS) {
        if (can(order[i - 1], p)) expect(can(order[i], p)).toBe(true);
      }
    }
  });
});
