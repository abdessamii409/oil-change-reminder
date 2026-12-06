export type FuelPeriodHandling =
  | 'exact'
  | 'adjusted'
  | 'estimated'
  | 'excluded';

export type FuelPeriodStatus =
  | 'not-applicable'
  | 'baseline'
  | 'exact'
  | 'estimated'
  | 'excluded';

export type FuelEntryDraft = {
  fueledOn: string;
  odometerKm: number;
  amountPaid: number;
  pricePerLiter: number;
  isFullTank: boolean;
  periodHandling: FuelPeriodHandling;
  unrecordedAddedLiters: number;
  lostLiters: number;
  note: string;
};

export type FuelEntryResult = {
  id: number;
  calculatedLiters: number;
  periodStatus: FuelPeriodStatus;
  consumptionLPer100Km: number | null;
};
