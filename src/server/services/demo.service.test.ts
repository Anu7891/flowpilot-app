import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  userCreate: vi.fn(), touch: vi.fn(), wsCreate: vi.fn(), projCreate: vi.fn(), taskCreate: vi.fn(),
}));
vi.mock('../repositories/user.repository', () => ({ userRepo: { create: m.userCreate, touchActivity: m.touch } }));
vi.mock('./workspace.service', () => ({ workspaceService: { create: m.wsCreate } }));
vi.mock('./project.service', () => ({ projectService: { create: m.projCreate } }));
vi.mock('./task.service', () => ({ taskService: { create: m.taskCreate } }));

import { createTaskSchema } from '../validators/task.schema';
import { demoEnabled, demoService } from './demo.service';

describe('demoService.start', () => {
  beforeEach(() => {
    Object.values(m).forEach((f) => f.mockReset());
    m.userCreate.mockResolvedValue({ id: 'u1' });
    m.wsCreate.mockImplementation(async (_a, dto) => ({ id: 'w1', slug: dto.slug }));
    m.projCreate.mockResolvedValue({ id: 'p1' });
  });

  it('creates a private user, workspace, project and sample tasks for the visitor', async () => {
    const res = await demoService.start();
    expect(res.userId).toBe('u1');
    expect(res.workspaceSlug).toMatch(/^demo-[0-9a-f]{10}$/);
    expect(m.userCreate.mock.calls[0][0].email).toMatch(/@demo\.flowpilot\.invalid$/);
    expect(m.projCreate).toHaveBeenCalledWith({ userId: 'u1' }, res.workspaceSlug, expect.objectContaining({ name: 'Website launch' }));
    expect(m.taskCreate.mock.calls.length).toBeGreaterThanOrEqual(5);
    expect(m.touch).toHaveBeenCalledWith('u1', 'w1');
  });

  it('gives each visitor a different workspace', async () => {
    const a = await demoService.start();
    const b = await demoService.start();
    expect(a.workspaceSlug).not.toBe(b.workspaceSlug);
  });

  it('only creates tasks the real task validator accepts', async () => {
    await demoService.start();
    for (const [, , dto] of m.taskCreate.mock.calls) expect(createTaskSchema.safeParse(dto).success).toBe(true);
  });

  it('gives the visitor an account nobody can log into with a password', async () => {
    await demoService.start();
    expect(m.userCreate.mock.calls[0][0].passwordHash).not.toMatch(/^\$2[aby]\$/);
  });
});

describe('demoEnabled', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('is off unless DEMO_MODE is exactly "1"', () => {
    expect(demoEnabled()).toBe(false);
    vi.stubEnv('DEMO_MODE', 'true');
    expect(demoEnabled()).toBe(false);
    vi.stubEnv('DEMO_MODE', '1');
    expect(demoEnabled()).toBe(true);
  });
});
