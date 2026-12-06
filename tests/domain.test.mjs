import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateFuelConsumption,
  calculateFuelLiters,
} from '../src/domain/fuel.ts';
import { calculateOilChangeSchedule } from '../src/domain/oilChange.ts';

test('calculates litres from money spent and pump price', () => {
  assert.equal(calculateFuelLiters(150, 13.4), 11.194);
});

test('calculates an exact full-tank consumption period', () => {
  assert.deepEqual(
    calculateFuelConsumption({ distanceKm: 400, recordedLiters: 16 }),
    {
      fuelConsumedLiters: 16,
      consumptionLPer100Km: 4,
    },
  );
});

test('adds unrecorded fuel and subtracts fuel that was lost', () => {
  assert.deepEqual(
    calculateFuelConsumption({
      distanceKm: 500,
      recordedLiters: 20,
      unrecordedAddedLiters: 3,
      lostLiters: 2,
    }),
    {
      fuelConsumedLiters: 21,
      consumptionLPer100Km: 4.2,
    },
  );
});

test('rejects impossible fuel inputs', () => {
  assert.throws(() => calculateFuelLiters(100, 0));
  assert.throws(() =>
    calculateFuelConsumption({
      distanceKm: 500,
      recordedLiters: 1,
      lostLiters: 2,
    }),
  );
});

test('reports oil schedule as on-track, due, and overdue', () => {
  const base = {
    lastOilChangeOdometerKm: 10_000,
    oilChangeIntervalKm: 3_000,
  };

  assert.deepEqual(
    calculateOilChangeSchedule({ ...base, currentOdometerKm: 12_000 }),
    {
      nextOilChangeOdometerKm: 13_000,
      remainingKm: 1_000,
      status: 'on-track',
    },
  );
  assert.equal(
    calculateOilChangeSchedule({ ...base, currentOdometerKm: 13_000 }).status,
    'due',
  );
  assert.equal(
    calculateOilChangeSchedule({ ...base, currentOdometerKm: 13_050 }).status,
    'overdue',
  );
});
