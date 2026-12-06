import type { SQLiteDatabase } from 'expo-sqlite';

const DATABASE_VERSION = 3;

export async function migrateDatabase(database: SQLiteDatabase) {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);

  const versionRow = await database.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  let currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion > DATABASE_VERSION) {
    throw new Error(
      `Database version ${currentVersion} is newer than supported version ${DATABASE_VERSION}.`,
    );
  }

  if (currentVersion === 0) {
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS motorcycles (
        id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
        name TEXT NOT NULL,
        current_odometer_km REAL NOT NULL CHECK (current_odometer_km >= 0),
        last_oil_change_odometer_km REAL NOT NULL CHECK (last_oil_change_odometer_km >= 0),
        oil_change_interval_km REAL NOT NULL CHECK (oil_change_interval_km > 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

    `);
    currentVersion = 1;
  }

  if (currentVersion === 1) {
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS daily_rides (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        motorcycle_id INTEGER NOT NULL DEFAULT 1,
        ridden_on TEXT NOT NULL,
        distance_km REAL NOT NULL CHECK (distance_km > 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (motorcycle_id) REFERENCES motorcycles(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS oil_changes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        motorcycle_id INTEGER NOT NULL DEFAULT 1,
        changed_on TEXT NOT NULL,
        odometer_km REAL NOT NULL CHECK (odometer_km >= 0),
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (motorcycle_id) REFERENCES motorcycles(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS fuel_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        motorcycle_id INTEGER NOT NULL DEFAULT 1,
        fueled_on TEXT NOT NULL,
        odometer_km REAL NOT NULL CHECK (odometer_km >= 0),
        amount_paid REAL NOT NULL CHECK (amount_paid > 0),
        price_per_liter REAL NOT NULL CHECK (price_per_liter > 0),
        calculated_liters REAL NOT NULL CHECK (calculated_liters > 0),
        currency_code TEXT NOT NULL DEFAULT 'MAD',
        is_full_tank INTEGER NOT NULL CHECK (is_full_tank IN (0, 1)),
        period_status TEXT NOT NULL CHECK (
          period_status IN ('not-applicable', 'baseline', 'exact', 'estimated', 'excluded')
        ),
        unrecorded_added_liters REAL NOT NULL DEFAULT 0 CHECK (unrecorded_added_liters >= 0),
        lost_liters REAL NOT NULL DEFAULT 0 CHECK (lost_liters >= 0),
        period_distance_km REAL,
        period_fuel_liters REAL,
        consumption_l_per_100_km REAL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (motorcycle_id) REFERENCES motorcycles(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS daily_rides_date_index
        ON daily_rides (ridden_on DESC, id DESC);
      CREATE INDEX IF NOT EXISTS oil_changes_date_index
        ON oil_changes (changed_on DESC, id DESC);
      CREATE INDEX IF NOT EXISTS fuel_entries_date_index
        ON fuel_entries (fueled_on DESC, id DESC);
      CREATE INDEX IF NOT EXISTS fuel_entries_full_tank_index
        ON fuel_entries (is_full_tank, id DESC);
    `);
    currentVersion = 2;
  }

  if (currentVersion === 2) {
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS app_settings (
        id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
        daily_reminder_enabled INTEGER NOT NULL DEFAULT 0 CHECK (daily_reminder_enabled IN (0, 1)),
        reminder_hour INTEGER NOT NULL DEFAULT 20 CHECK (reminder_hour BETWEEN 0 AND 23),
        reminder_minute INTEGER NOT NULL DEFAULT 0 CHECK (reminder_minute BETWEEN 0 AND 59),
        notification_identifier TEXT,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      INSERT OR IGNORE INTO app_settings (id) VALUES (1);
    `);
    currentVersion = 3;
  }

  await database.execAsync(`PRAGMA user_version = ${currentVersion}`);
}
