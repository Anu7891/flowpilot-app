import { notificationRepo } from '../repositories/notification.repository';
import { settingsRepo } from '../repositories/settings.repository';
import { allowsNotification } from '../../shared/notificationPrefs';

/**
 * Send one in-app notification, unless the workspace has muted that kind.
 * Never throws: a failed notification must not fail the action that caused it.
 */
export async function notify(workspaceId: string, data: Parameters<typeof notificationRepo.create>[0]): Promise<void> {
  try {
    const settings = await settingsRepo.find(workspaceId);
    if (!allowsNotification(settings?.notificationPrefs, data.type)) return;
    await notificationRepo.create(data);
  } catch (error) {
    console.error('Could not send notification', data.type, error);
  }
}
