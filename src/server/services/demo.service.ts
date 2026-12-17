import { randomBytes } from 'node:crypto';
import { userRepo } from '../repositories/user.repository';
import { workspaceService } from './workspace.service';
import { projectService } from './project.service';
import { taskService } from './task.service';

/** Demo mode is opt-in: nothing below is reachable unless DEMO_MODE=1 is set on the server. */
export const demoEnabled = () => process.env.DEMO_MODE === '1';

const day = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * day);

const SAMPLE_TASKS = [
  { title: 'Write the launch announcement', status: 'IN_PROGRESS', priority: 'HIGH', dueDate: inDays(2) },
  { title: 'Fix the signup form on mobile', status: 'IN_REVIEW', priority: 'URGENT', dueDate: inDays(1) },
  { title: 'Design the pricing page', status: 'TODO', priority: 'MEDIUM', dueDate: inDays(5) },
  { title: 'Set up analytics', status: 'TODO', priority: 'LOW', dueDate: inDays(9) },
  { title: 'Collect feedback from 5 beta users', status: 'BACKLOG', priority: 'MEDIUM', dueDate: null },
  { title: 'Plan the next sprint', status: 'BACKLOG', priority: 'NONE', dueDate: null },
  { title: 'Create the project board', status: 'DONE', priority: 'NONE', dueDate: inDays(-3) },
] as const;

export const demoService = {
  /**
   * Gives every visitor their own throwaway account with a sample project, so one
   * person rearranging the board never changes what the next visitor sees.
   * The account has no usable password: it can only be entered through this door.
   */
  async start() {
    const id = randomBytes(5).toString('hex');
    const user = await userRepo.create({
      name: 'Demo Visitor',
      email: `demo-${id}@demo.flowpilot.invalid`,
      passwordHash: '!demo-account-no-password',
    });
    const actor = { userId: user.id };
    const workspace = await workspaceService.create(actor, { name: 'Demo Workspace', slug: `demo-${id}` });
    const project = await projectService.create(actor, workspace.slug, {
      name: 'Website launch',
      description: 'A sample project: drag the cards, open a task, try the list and calendar views.',
    });
    for (const task of SAMPLE_TASKS) await taskService.create(actor, project.id, { ...task });
    await userRepo.touchActivity(user.id, workspace.id);
    return { userId: user.id, workspaceSlug: workspace.slug };
  },
};
