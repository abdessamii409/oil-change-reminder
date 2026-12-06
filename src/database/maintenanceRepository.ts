import type { SQLiteDatabase } from 'expo-sqlite';

import type { DailyRideDraft, OilChangeDraft } from '../models/maintenance';
import type { Motorcycle } from '../models/motorcycle';
import { isValidDateString } from '../utils/dates';
import { getMotorcycleProfile } from './motorcycleRepository';

function requirePositiveNumber(value: number, label: string) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be greater than zero.`);
  }
}

export async function addDailyRide(
  database: SQLiteDatabase,
  draft: DailyRideDraft,
): Promise<Motorcycle> {
  requirePositiveNumber(draft.distanceKm, 'Distance');
  if (!isValidDateString(draft.riddenOn)) {
    throw new Error('Ride date is invalid.');
  }

  let updatedMotorcycle: Motorcycle | null = null;

  await database.withExclusiveTransactionAsync(async (transaction) => {
    const motorcycle = await getMotorcycleProfile(transaction);
    if (!motorcycle) {
      throw new Error('Create a motorcycle before recording a ride.');
    }

    await transaction.runAsync(
      `
        INSERT INTO daily_rides (motorcycle_id, ridden_on, distance_km)
        VALUES (1, $riddenOn, $distanceKm)
      `,
      {
        $riddenOn: draft.riddenOn,
        $distanceKm: draft.distanceKm,
      },
    );

    await transaction.runAsync(
      `
        UPDATE motorcycles
        SET current_odometer_km = current_odometer_km + $distanceKm,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `,
      { $distanceKm: draft.distanceKm },
    );

    updatedMotorcycle = await getMotorcycleProfile(transaction);
  });

  if (!updatedMotorcycle) {
    throw new Error('The ride was saved but the motorcycle could not be reloaded.');
  }

  return updatedMotorcycle;
}

export async function recordOilChange(
  database: SQLiteDatabase,
  draft: OilChangeDraft,
): Promise<Motorcycle> {
  if (!Number.isFinite(draft.odometerKm) || draft.odometerKm < 0) {
    throw new Error('Oil-change odometer must be a non-negative number.');
  }
  if (!isValidDateString(draft.changedOn)) {
    throw new Error('Oil-change date is invalid.');
  }

  let updatedMotorcycle: Motorcycle | null = null;

  await database.withExclusiveTransactionAsync(async (transaction) => {
    const motorcycle = await getMotorcycleProfile(transaction);
    if (!motorcycle) {
      throw new Error('Create a motorcycle before recording an oil change.');
    }
    if (draft.odometerKm < motorcycle.currentOdometerKm) {
      throw new Error(
        'Oil-change odometer cannot be lower than the current odometer.',
      );
    }

    await transaction.runAsync(
      `
        INSERT INTO oil_changes (
          motorcycle_id,
          changed_on,
          odometer_km,
          note
        ) VALUES (1, $changedOn, $odometerKm, $note)
      `,
      {
        $changedOn: draft.changedOn,
        $odometerKm: draft.odometerKm,
        $note: draft.note.trim(),
      },
    );

    await transaction.runAsync(
      `
        UPDATE motorcycles
        SET current_odometer_km = $odometerKm,
            last_oil_change_odometer_km = $odometerKm,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `,
      { $odometerKm: draft.odometerKm },
    );

    updatedMotorcycle = await getMotorcycleProfile(transaction);
  });

  if (!updatedMotorcycle) {
    throw new Error(
      'The oil change was saved but the motorcycle could not be reloaded.',
    );
  }

  return updatedMotorcycle;
}
