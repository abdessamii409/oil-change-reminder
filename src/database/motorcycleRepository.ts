import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  Motorcycle,
  MotorcycleDraft,
} from '../models/motorcycle';

type MotorcycleRow = {
  id: number;
  name: string;
  currentOdometerKm: number;
  lastOilChangeOdometerKm: number;
  oilChangeIntervalKm: number;
  updatedAt: string;
};

const MOTORCYCLE_SELECT = `
  SELECT
    id,
    name,
    current_odometer_km AS currentOdometerKm,
    last_oil_change_odometer_km AS lastOilChangeOdometerKm,
    oil_change_interval_km AS oilChangeIntervalKm,
    updated_at AS updatedAt
  FROM motorcycles
  WHERE id = 1
`;

export async function getMotorcycleProfile(
  database: SQLiteDatabase,
): Promise<Motorcycle | null> {
  return database.getFirstAsync<MotorcycleRow>(MOTORCYCLE_SELECT);
}

export async function saveMotorcycleProfile(
  database: SQLiteDatabase,
  draft: MotorcycleDraft,
): Promise<Motorcycle> {
  await database.runAsync(
    `
      INSERT INTO motorcycles (
        id,
        name,
        current_odometer_km,
        last_oil_change_odometer_km,
        oil_change_interval_km
      ) VALUES (1, $name, $currentOdometerKm, $lastOilChangeOdometerKm, $oilChangeIntervalKm)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        current_odometer_km = excluded.current_odometer_km,
        last_oil_change_odometer_km = excluded.last_oil_change_odometer_km,
        oil_change_interval_km = excluded.oil_change_interval_km,
        updated_at = CURRENT_TIMESTAMP
    `,
    {
      $name: draft.name,
      $currentOdometerKm: draft.currentOdometerKm,
      $lastOilChangeOdometerKm: draft.lastOilChangeOdometerKm,
      $oilChangeIntervalKm: draft.oilChangeIntervalKm,
    },
  );

  const savedMotorcycle = await getMotorcycleProfile(database);

  if (!savedMotorcycle) {
    throw new Error('The motorcycle was saved but could not be reloaded.');
  }

  return savedMotorcycle;
}
