export type ActivityKind = 'ride' | 'fuel' | 'oil-change';

export type ActivityItem = {
  id: string;
  kind: ActivityKind;
  occurredOn: string;
  title: string;
  value: string;
  detail: string;
};

export type DashboardStats = {
  distanceThisWeekKm: number;
  distanceThisMonthKm: number;
  fuelSpendThisMonth: number;
  totalFuelSpend: number;
  totalFuelLiters: number;
  averageFuelPricePerLiter: number | null;
  averageConsumptionLPer100Km: number | null;
  exactConsumptionPeriods: number;
  estimatedConsumptionPeriods: number;
};

export type FuelHistoryItem = {
  id: number;
  fueledOn: string;
  odometerKm: number;
  amountPaid: number;
  pricePerLiter: number;
  calculatedLiters: number;
  isFullTank: boolean;
  periodStatus: string;
  consumptionLPer100Km: number | null;
};
