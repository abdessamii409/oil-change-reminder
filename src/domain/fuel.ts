export type FuelConsumptionInput = {
  distanceKm: number;
  recordedLiters: number;
  unrecordedAddedLiters?: number;
  lostLiters?: number;
};

export type FuelConsumption = {
  fuelConsumedLiters: number;
  consumptionLPer100Km: number;
};

function round(value: number, decimalPlaces: number) {
  const factor = 10 ** decimalPlaces;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateFuelLiters(
  amountPaid: number,
  pricePerLiter: number,
): number {
  if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
    throw new Error('Amount paid must be greater than zero.');
  }

  if (!Number.isFinite(pricePerLiter) || pricePerLiter <= 0) {
    throw new Error('Price per litre must be greater than zero.');
  }

  return round(amountPaid / pricePerLiter, 3);
}

export function calculateFuelConsumption({
  distanceKm,
  recordedLiters,
  unrecordedAddedLiters = 0,
  lostLiters = 0,
}: FuelConsumptionInput): FuelConsumption {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    throw new Error('A full-tank period must cover a positive distance.');
  }

  const values = [recordedLiters, unrecordedAddedLiters, lostLiters];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error('Fuel quantities must be non-negative numbers.');
  }

  const fuelConsumedLiters =
    recordedLiters + unrecordedAddedLiters - lostLiters;

  if (fuelConsumedLiters <= 0) {
    throw new Error('Estimated fuel consumed must be greater than zero.');
  }

  return {
    fuelConsumedLiters: round(fuelConsumedLiters, 3),
    consumptionLPer100Km: round(
      (fuelConsumedLiters / distanceKm) * 100,
      2,
    ),
  };
}
