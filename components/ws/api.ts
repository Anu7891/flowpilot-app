'use client';

import { collectPages } from '@/src/shared/paginate';

/** Thin client for the FlowPilot v1 API. Unwraps the { data } / { error } envelope. */
export class ApiError extends Error {
  constructor(message: string, public code?: string, public status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  return (await request(path, init))?.data as T;
}

/** Same request, but returns the whole envelope so callers can read `meta`. */
async function request(path: string, init?: RequestInit): Promise<any> {
  const res = await fetch(`/api/v1${path}`, {
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    ...init,
  });
  if (res.status === 204) return undefined;
  let body: any = null;
  try { body = await res.json(); } catch { /* no body */ }
  if (!res.ok) {
    throw new ApiError(body?.error?.message ?? 'Something went wrong.', body?.error?.code, res.status);
  }
  return body;
}

export const get = <T>(p: string) => api<T>(p);
export type Notification = { id: string; type: string; title: string; description: string | null; isRead: boolean; createdAt: string; href: string | null };
export type Activity = {
  id: string; action: string; metadata: unknown; createdAt: string;
  user: { name: string } | null; target: { label: string; href: string } | null;
};
export type NotificationPage = { items: Notification[]; nextCursor: string | null; unreadCount: number };
export const getNotifications = async (cursor: string | null, limit = 20): Promise<NotificationPage> => {
  const body = await request(`/notifications?limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
  return { items: body.data, nextCursor: body.meta?.nextCursor ?? null, unreadCount: body.meta?.unreadCount ?? 0 };
};
/** Reads one page of a cursor-paginated list endpoint. */
export const getPage = async <T>(p: string, cursor: string | null) => {
  const body = await request(cursor ? `${p}${p.includes('?') ? '&' : '?'}cursor=${encodeURIComponent(cursor)}` : p);
  return { items: body.data as T[], nextCursor: (body.meta?.nextCursor ?? null) as string | null };
};
/** Reads every page of a cursor-paginated list endpoint. */
export const getAll = <T extends { id: string }>(p: string) => collectPages<T>((cursor) => getPage<T>(p, cursor));
export const post = <T>(p: string, body?: unknown) =>
  api<T>(p, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
export const patch = <T>(p: string, body: unknown) =>
  api<T>(p, { method: 'PATCH', body: JSON.stringify(body) });
export const del = (p: string) => api<void>(p, { method: 'DELETE' });

// ---- Shared enum types (single source of truth: src/shared/enums.ts) ----
import type { Role, InvitationStatus, ProjectStatus, TaskStatus, TaskPriority } from '@/src/shared/enums';
export type { Role, InvitationStatus, ProjectStatus, TaskStatus, TaskPriority };

export type WorkspaceSummary = {
  id: string; name: string; slug: string; logo: string | null;
  color: string | null; icon: string | null; archivedAt: string | null; role: Role;
};

export type PublicUser = {
  id: string; name: string; email: string; avatar: string | null; lastActiveAt: string | null; createdAt: string;
};

export type Member = { id: string; role: Role; joinedAt: string; user: PublicUser };

export type Invitation = {
  id: string; workspaceId: string; email: string; role: Role;
  status: InvitationStatus; expiresAt: string; createdAt: string;
  inviter: PublicUser | null;
};

export type Settings = {
  workspaceId: string; timezone: string; dateFormat: string;
  defaultView: string; notificationPrefs: Record<string, boolean>; updatedAt: string;
};

// ---- Projects & Tasks (Phase 5) ----
export type Project = {
  id: string; workspaceId: string; name: string; description: string | null;
  status: ProjectStatus; icon: string | null; archived: boolean;
  createdBy: string; createdAt: string; updatedAt: string;
  _count?: { tasks: number };
};

export type Task = {
  id: string; projectId: string; title: string; description: string | null;
  status: TaskStatus; priority: TaskPriority;
  assigneeId: string | null; reporterId: string;
  dueDate: string | null; estimatedHours: number | null; position: string | number;
  createdAt: string; updatedAt: string;
  assignee: PublicUser | null; reporter: PublicUser | null;
};

export type Comment = {
  id: string; taskId: string; message: string;
  createdAt: string; updatedAt: string; user: PublicUser;
};

export const TASK_STATUSES: { key: TaskStatus; label: string }[] = [
  { key: 'BACKLOG', label: 'Backlog' },
  { key: 'TODO', label: 'To do' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'IN_REVIEW', label: 'In review' },
  { key: 'DONE', label: 'Done' },
  { key: 'CANCELED', label: 'Canceled' },
];

export const TASK_PRIORITIES: { key: TaskPriority; label: string }[] = [
  { key: 'NONE', label: 'None' },
  { key: 'LOW', label: 'Low' },
  { key: 'MEDIUM', label: 'Medium' },
  { key: 'HIGH', label: 'High' },
  { key: 'URGENT', label: 'Urgent' },
];
