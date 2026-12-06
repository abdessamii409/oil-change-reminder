export type OilChangeScheduleInput = {
  currentOdometerKm: number;
  lastOilChangeOdometerKm: number;
  oilChangeIntervalKm: number;
};

export type OilChangeStatus = 'on-track' | 'due' | 'overdue';

export type OilChangeSchedule = {
  nextOilChangeOdometerKm: number;
  remainingKm: number;
  status: OilChangeStatus;
};

export function calculateOilChangeSchedule({
  currentOdometerKm,
  lastOilChangeOdometerKm,
  oilChangeIntervalKm,
}: OilChangeScheduleInput): OilChangeSchedule {
  const nextOilChangeOdometerKm =
    lastOilChangeOdometerKm + oilChangeIntervalKm;
  const remainingKm = nextOilChangeOdometerKm - currentOdometerKm;

  return {
    nextOilChangeOdometerKm,
    remainingKm,
    status:
      remainingKm < 0 ? 'overdue' : remainingKm === 0 ? 'due' : 'on-track',
  };
}
