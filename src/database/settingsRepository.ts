import type { SQLiteDatabase } from 'expo-sqlite';

import type { ReminderSettings } from '../models/settings';

type SettingsRow = {
  dailyReminderEnabled: number;
  reminderHour: number;
  reminderMinute: number;
  notificationIdentifier: string | null;
};

export async function getReminderSettings(
  database: SQLiteDatabase,
): Promise<ReminderSettings> {
  const row = await database.getFirstAsync<SettingsRow>(`
    SELECT
      daily_reminder_enabled AS dailyReminderEnabled,
      reminder_hour AS reminderHour,
      reminder_minute AS reminderMinute,
      notification_identifier AS notificationIdentifier
    FROM app_settings
    WHERE id = 1
  `);

  return {
    enabled: row?.dailyReminderEnabled === 1,
    hour: row?.reminderHour ?? 20,
    minute: row?.reminderMinute ?? 0,
    notificationIdentifier: row?.notificationIdentifier ?? null,
  };
}

export async function saveReminderSettings(
  database: SQLiteDatabase,
  settings: ReminderSettings,
) {
  await database.runAsync(
    `
      UPDATE app_settings
      SET daily_reminder_enabled = $enabled,
          reminder_hour = $hour,
          reminder_minute = $minute,
          notification_identifier = $notificationIdentifier,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `,
    {
      $enabled: settings.enabled ? 1 : 0,
      $hour: settings.hour,
      $minute: settings.minute,
      $notificationIdentifier: settings.notificationIdentifier,
    },
  );
}
