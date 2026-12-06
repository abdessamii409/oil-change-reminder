import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  ActivityItem,
  DashboardStats,
  FuelHistoryItem,
} from '../models/activity';
import { startOfCurrentMonth, startOfCurrentWeek } from '../utils/dates';

type DistanceStatsRow = {
  weekKm: number;
  monthKm: number;
};

type FuelStatsRow = {
  monthSpend: number;
  totalSpend: number;
  totalLiters: number;
  periodFuelLiters: number;
  periodDistanceKm: number;
  exactPeriods: number;
  estimatedPeriods: number;
};

type RideActivityRow = {
  id: number;
  occurredOn: string;
  createdAt: string;
  distanceKm: number;
};

type OilActivityRow = {
  id: number;
  occurredOn: string;
  createdAt: string;
  odometerKm: number;
  note: string;
};

type FuelActivityRow = {
  id: number;
  occurredOn: string;
  createdAt: string;
  amountPaid: number;
  calculatedLiters: number;
  isFullTank: number;
  periodStatus: string;
  consumptionLPer100Km: number | null;
};

const distanceFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});
const moneyFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export async function getDashboardStats(
  database: SQLiteDatabase,
): Promise<DashboardStats> {
  const [distanceStats, fuelStats] = await Promise.all([
    database.getFirstAsync<DistanceStatsRow>(
      `
        SELECT
          COALESCE(SUM(CASE WHEN ridden_on >= $weekStart THEN distance_km ELSE 0 END), 0) AS weekKm,
          COALESCE(SUM(CASE WHEN ridden_on >= $monthStart THEN distance_km ELSE 0 END), 0) AS monthKm
        FROM daily_rides
      `,
      {
        $weekStart: startOfCurrentWeek(),
        $monthStart: startOfCurrentMonth(),
      },
    ),
    database.getFirstAsync<FuelStatsRow>(
      `
        SELECT
          COALESCE(SUM(CASE WHEN fueled_on >= $monthStart THEN amount_paid ELSE 0 END), 0) AS monthSpend,
          COALESCE(SUM(amount_paid), 0) AS totalSpend,
          COALESCE(SUM(calculated_liters), 0) AS totalLiters,
          COALESCE(SUM(CASE WHEN period_status IN ('exact', 'estimated') THEN period_fuel_liters ELSE 0 END), 0) AS periodFuelLiters,
          COALESCE(SUM(CASE WHEN period_status IN ('exact', 'estimated') THEN period_distance_km ELSE 0 END), 0) AS periodDistanceKm,
          COALESCE(SUM(CASE WHEN period_status = 'exact' THEN 1 ELSE 0 END), 0) AS exactPeriods,
          COALESCE(SUM(CASE WHEN period_status = 'estimated' THEN 1 ELSE 0 END), 0) AS estimatedPeriods
        FROM fuel_entries
      `,
      { $monthStart: startOfCurrentMonth() },
    ),
  ]);

  const periodDistanceKm = fuelStats?.periodDistanceKm ?? 0;
  const periodFuelLiters = fuelStats?.periodFuelLiters ?? 0;
  const totalFuelLiters = fuelStats?.totalLiters ?? 0;
  const totalFuelSpend = fuelStats?.totalSpend ?? 0;

  return {
    distanceThisWeekKm: distanceStats?.weekKm ?? 0,
    distanceThisMonthKm: distanceStats?.monthKm ?? 0,
    fuelSpendThisMonth: fuelStats?.monthSpend ?? 0,
    totalFuelSpend,
    totalFuelLiters,
    averageFuelPricePerLiter:
      totalFuelLiters > 0
        ? Math.round((totalFuelSpend / totalFuelLiters) * 100) / 100
        : null,
    averageConsumptionLPer100Km:
      periodDistanceKm > 0
        ? Math.round((periodFuelLiters / periodDistanceKm) * 10000) / 100
        : null,
    exactConsumptionPeriods: fuelStats?.exactPeriods ?? 0,
    estimatedConsumptionPeriods: fuelStats?.estimatedPeriods ?? 0,
  };
}

export async function getFuelHistory(
  database: SQLiteDatabase,
  limit = 50,
): Promise<FuelHistoryItem[]> {
  const rows = await database.getAllAsync<{
    id: number;
    fueledOn: string;
    odometerKm: number;
    amountPaid: number;
    pricePerLiter: number;
    calculatedLiters: number;
    isFullTank: number;
    periodStatus: string;
    consumptionLPer100Km: number | null;
  }>(
    `
      SELECT
        id,
        fueled_on AS fueledOn,
        odometer_km AS odometerKm,
        amount_paid AS amountPaid,
        price_per_liter AS pricePerLiter,
        calculated_liters AS calculatedLiters,
        is_full_tank AS isFullTank,
        period_status AS periodStatus,
        consumption_l_per_100_km AS consumptionLPer100Km
      FROM fuel_entries
      ORDER BY fueled_on DESC, id DESC
      LIMIT $limit
    `,
    { $limit: limit },
  );

  return rows.map((row) => ({
    ...row,
    isFullTank: row.isFullTank === 1,
  }));
}

export async function getRecentActivity(
  database: SQLiteDatabase,
  limit = 12,
): Promise<ActivityItem[]> {
  const [rides, oilChanges, fuelEntries] = await Promise.all([
    database.getAllAsync<RideActivityRow>(`
      SELECT id, ridden_on AS occurredOn, created_at AS createdAt, distance_km AS distanceKm
      FROM daily_rides
      ORDER BY ridden_on DESC, id DESC
      LIMIT 12
    `),
    database.getAllAsync<OilActivityRow>(`
      SELECT id, changed_on AS occurredOn, created_at AS createdAt, odometer_km AS odometerKm, note
      FROM oil_changes
      ORDER BY changed_on DESC, id DESC
      LIMIT 12
    `),
    database.getAllAsync<FuelActivityRow>(`
      SELECT
        id,
        fueled_on AS occurredOn,
        created_at AS createdAt,
        amount_paid AS amountPaid,
        calculated_liters AS calculatedLiters,
        is_full_tank AS isFullTank,
        period_status AS periodStatus,
        consumption_l_per_100_km AS consumptionLPer100Km
      FROM fuel_entries
      ORDER BY fueled_on DESC, id DESC
      LIMIT 12
    `),
  ]);

  const rideItems = rides.map((ride) => ({
    id: `ride-${ride.id}`,
    kind: 'ride' as const,
    occurredOn: ride.occurredOn,
    sortKey: `${ride.occurredOn}-${ride.createdAt}-${ride.id}`,
    title: 'Daily ride',
    value: `+${distanceFormatter.format(ride.distanceKm)} km`,
    detail: 'Odometer updated',
  }));
  const oilItems = oilChanges.map((oilChange) => ({
    id: `oil-${oilChange.id}`,
    kind: 'oil-change' as const,
    occurredOn: oilChange.occurredOn,
    sortKey: `${oilChange.occurredOn}-${oilChange.createdAt}-${oilChange.id}`,
    title: 'Oil changed',
    value: `${distanceFormatter.format(oilChange.odometerKm)} km`,
    detail: oilChange.note || 'Maintenance recorded',
  }));
  const fuelItems = fuelEntries.map((fuelEntry) => {
    const consumptionDetail =
      fuelEntry.consumptionLPer100Km === null
        ? `${distanceFormatter.format(fuelEntry.calculatedLiters)} L added`
        : `${distanceFormatter.format(fuelEntry.consumptionLPer100Km)} L/100 km${
            fuelEntry.periodStatus === 'estimated' ? ' · estimated' : ''
          }`;

    return {
      id: `fuel-${fuelEntry.id}`,
      kind: 'fuel' as const,
      occurredOn: fuelEntry.occurredOn,
      sortKey: `${fuelEntry.occurredOn}-${fuelEntry.createdAt}-${fuelEntry.id}`,
      title: fuelEntry.isFullTank ? 'Full tank' : 'Fuel added',
      value: `${moneyFormatter.format(fuelEntry.amountPaid)} MAD`,
      detail:
        fuelEntry.periodStatus === 'excluded'
          ? 'Consumption period excluded'
          : consumptionDetail,
    };
  });

  return [...rideItems, ...oilItems, ...fuelItems]
    .sort((left, right) => right.sortKey.localeCompare(left.sortKey))
    .slice(0, limit)
    .map(({ sortKey: _sortKey, ...item }) => item);
}
