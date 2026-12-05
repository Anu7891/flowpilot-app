/** The ways a project's tasks can be shown. Shared by the settings API and the UI. */
export const PROJECT_VIEWS = ['board', 'list', 'calendar'] as const;
export type ProjectView = (typeof PROJECT_VIEWS)[number];

/**
 * Turns a stored `defaultView` into a view that exists. Older settings may hold
 * "timeline" (once offered, never built); the calendar is the date-based view.
 */
export function toProjectView(stored: string | null | undefined): ProjectView {
  if (stored === 'timeline') return 'calendar';
  return PROJECT_VIEWS.find((v) => v === stored) ?? 'board';
}
