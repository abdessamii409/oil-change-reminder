export type MotorcycleDraft = {
  name: string;
  currentOdometerKm: number;
  lastOilChangeOdometerKm: number;
  oilChangeIntervalKm: number;
};

export type Motorcycle = MotorcycleDraft & {
  id: number;
  updatedAt: string;
};
