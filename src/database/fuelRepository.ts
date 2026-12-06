import type { SQLiteDatabase } from 'expo-sqlite';

import {
  calculateFuelConsumption,
  calculateFuelLiters,
} from '../domain/fuel';
import type {
  FuelEntryDraft,
  FuelEntryResult,
  FuelPeriodStatus,
} from '../models/fuel';
import type { Motorcycle } from '../models/motorcycle';
import { isValidDateString } from '../utils/dates';
import { getMotorcycleProfile } from './motorcycleRepository';

type FullTankRow = {
  id: number;
  odometerKm: number;
};

type LitersRow = {
  liters: number;
};

export async function hasPreviousFullTank(database: SQLiteDatabase) {
  const row = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM fuel_entries WHERE is_full_tank = 1',
  );
  return (row?.count ?? 0) > 0;
}

export async function addFuelEntry(
  database: SQLiteDatabase,
  draft: FuelEntryDraft,
): Promise<{ motorcycle: Motorcycle; fuelEntry: FuelEntryResult }> {
  if (!isValidDateString(draft.fueledOn)) {
    throw new Error('Refuelling date is invalid.');
  }
  if (!Number.isFinite(draft.odometerKm) || draft.odometerKm < 0) {
    throw new Error('Refuelling odometer must be a non-negative number.');
  }

  const calculatedLiters = calculateFuelLiters(
    draft.amountPaid,
    draft.pricePerLiter,
  );
  let savedMotorcycle: Motorcycle | null = null;
  let savedFuelEntry: FuelEntryResult | null = null;

  await database.withExclusiveTransactionAsync(async (transaction) => {
    const motorcycle = await getMotorcycleProfile(transaction);
    if (!motorcycle) {
      throw new Error('Create a motorcycle before recording fuel.');
    }
    if (draft.odometerKm < motorcycle.currentOdometerKm) {
      throw new Error(
        'Refuelling odometer cannot be lower than the current odometer.',
      );
    }

    const previousFullTank = await transaction.getFirstAsync<FullTankRow>(
      `
        SELECT id, odometer_km AS odometerKm
        FROM fuel_entries
        WHERE is_full_tank = 1
        ORDER BY id DESC
        LIMIT 1
      `,
    );

    let periodStatus: FuelPeriodStatus = 'not-applicable';
    let periodDistanceKm: number | null = null;
    let periodFuelLiters: number | null = null;
    let consumptionLPer100Km: number | null = null;
    let unrecordedAddedLiters = 0;
    let lostLiters = 0;

    if (draft.isFullTank && !previousFullTank) {
      periodStatus = 'baseline';
    } else if (draft.isFullTank && previousFullTank) {
      periodDistanceKm = draft.odometerKm - previousFullTank.odometerKm;

      if (periodDistanceKm <= 0) {
        throw new Error(
          'A new full tank must have a higher odometer than the previous full tank.',
        );
      }

      const litersRow = await transaction.getFirstAsync<LitersRow>(
        `
          SELECT COALESCE(SUM(calculated_liters), 0) AS liters
          FROM fuel_entries
          WHERE id > $previousFullTankId
        `,
        { $previousFullTankId: previousFullTank.id },
      );
      const recordedLiters = (litersRow?.liters ?? 0) + calculatedLiters;

      if (draft.periodHandling === 'excluded') {
        periodStatus = 'excluded';
      } else {
        periodStatus =
          draft.periodHandling === 'exact' ? 'exact' : 'estimated';
        unrecordedAddedLiters =
          draft.periodHandling === 'adjusted'
            ? draft.unrecordedAddedLiters
            : 0;
        lostLiters =
          draft.periodHandling === 'adjusted' ? draft.lostLiters : 0;

        const consumption = calculateFuelConsumption({
          distanceKm: periodDistanceKm,
          recordedLiters,
          unrecordedAddedLiters,
          lostLiters,
        });
        periodFuelLiters = consumption.fuelConsumedLiters;
        consumptionLPer100Km = consumption.consumptionLPer100Km;
      }
    }

    const insertResult = await transaction.runAsync(
      `
        INSERT INTO fuel_entries (
          motorcycle_id,
          fueled_on,
          odometer_km,
          amount_paid,
          price_per_liter,
          calculated_liters,
          currency_code,
          is_full_tank,
          period_status,
          unrecorded_added_liters,
          lost_liters,
          period_distance_km,
          period_fuel_liters,
          consumption_l_per_100_km,
          note
        ) VALUES (
          1,
          $fueledOn,
          $odometerKm,
          $amountPaid,
          $pricePerLiter,
          $calculatedLiters,
          'MAD',
          $isFullTank,
          $periodStatus,
          $unrecordedAddedLiters,
          $lostLiters,
          $periodDistanceKm,
          $periodFuelLiters,
          $consumptionLPer100Km,
          $note
        )
      `,
      {
        $fueledOn: draft.fueledOn,
        $odometerKm: draft.odometerKm,
        $amountPaid: draft.amountPaid,
        $pricePerLiter: draft.pricePerLiter,
        $calculatedLiters: calculatedLiters,
        $isFullTank: draft.isFullTank ? 1 : 0,
        $periodStatus: periodStatus,
        $unrecordedAddedLiters: unrecordedAddedLiters,
        $lostLiters: lostLiters,
        $periodDistanceKm: periodDistanceKm,
        $periodFuelLiters: periodFuelLiters,
        $consumptionLPer100Km: consumptionLPer100Km,
        $note: draft.note.trim(),
      },
    );

    if (draft.odometerKm > motorcycle.currentOdometerKm) {
      await transaction.runAsync(
        `
          UPDATE motorcycles
          SET current_odometer_km = $odometerKm,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = 1
        `,
        { $odometerKm: draft.odometerKm },
      );
    }

    savedMotorcycle = await getMotorcycleProfile(transaction);
    savedFuelEntry = {
      id: insertResult.lastInsertRowId,
      calculatedLiters,
      periodStatus,
      consumptionLPer100Km,
    };
  });

  if (!savedMotorcycle || !savedFuelEntry) {
    throw new Error('The fuel entry was saved but could not be reloaded.');
  }

  return { motorcycle: savedMotorcycle, fuelEntry: savedFuelEntry };
}
