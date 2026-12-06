import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import {
  getDashboardStats,
  getFuelHistory,
} from '../database/dashboardRepository';
import type { DashboardStats, FuelHistoryItem } from '../models/activity';
import { formatDisplayDate } from '../utils/dates';
import { FormScreen, formStyles } from './FormScreen';

type FuelInsightsScreenProps = {
  onBack: () => void;
  refreshToken: number;
};

const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

export function FuelInsightsScreen({
  onBack,
  refreshToken,
}: FuelInsightsScreenProps) {
  const database = useSQLiteContext();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [history, setHistory] = useState<FuelHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    void Promise.all([
      getDashboardStats(database),
      getFuelHistory(database, 50),
    ])
      .then(([nextStats, nextHistory]) => {
        if (isMounted) {
          setStats(nextStats);
          setHistory(nextHistory);
          setError(null);
        }
      })
      .catch((loadError) => {
        console.error('Unable to load fuel insights', loadError);
        if (isMounted) {
          setError('Fuel insights could not be loaded.');
        }
      });
    return () => {
      isMounted = false;
    };
  }, [database, refreshToken]);

  return (
    <FormScreen
      onBack={onBack}
      subtitle="Costs include every entry. Consumption uses only valid full-tank periods."
      title="Fuel insights"
    >
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {stats ? (
        <>
          <View style={styles.metricGrid}>
            <FuelMetric
              label="THIS MONTH"
              value={`${numberFormatter.format(stats.fuelSpendThisMonth)} MAD`}
            />
            <FuelMetric
              label="ALL FUEL"
              value={`${numberFormatter.format(stats.totalFuelSpend)} MAD`}
            />
            <FuelMetric
              label="TOTAL VOLUME"
              value={`${numberFormatter.format(stats.totalFuelLiters)} L`}
            />
            <FuelMetric
              label="AVG PRICE"
              value={
                stats.averageFuelPricePerLiter === null
                  ? '—'
                  : `${numberFormatter.format(stats.averageFuelPricePerLiter)} MAD/L`
              }
            />
          </View>
          <View style={styles.consumptionCard}>
            <Text style={styles.consumptionLabel}>WEIGHTED CONSUMPTION</Text>
            <Text style={styles.consumptionValue}>
              {stats.averageConsumptionLPer100Km === null
                ? 'Not enough data'
                : `${numberFormatter.format(stats.averageConsumptionLPer100Km)} L/100 km`}
            </Text>
            <Text style={styles.consumptionText}>
              {stats.averageConsumptionLPer100Km === null
                ? 'Record two full tanks at different odometer readings to calculate it.'
                : `${stats.exactConsumptionPeriods} exact period${stats.exactConsumptionPeriods === 1 ? '' : 's'} · ${stats.estimatedConsumptionPeriods} estimated`}
            </Text>
          </View>
        </>
      ) : null}

      <View style={formStyles.section}>
        <Text style={formStyles.sectionTitle}>Fuel history</Text>
        {history.length === 0 ? (
          <Text style={formStyles.sectionText}>
            Add your first refuelling to start tracking cost and fuel volume.
          </Text>
        ) : (
          <View style={styles.historyList}>
            {history.map((entry) => (
              <FuelRow entry={entry} key={entry.id} />
            ))}
          </View>
        )}
      </View>
    </FormScreen>
  );
}

function FuelMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function FuelRow({ entry }: { entry: FuelHistoryItem }) {
  const status =
    entry.periodStatus === 'baseline'
      ? 'baseline started'
      : entry.periodStatus === 'excluded'
        ? 'period excluded'
        : entry.consumptionLPer100Km !== null
          ? `${numberFormatter.format(entry.consumptionLPer100Km)} L/100 km${entry.periodStatus === 'estimated' ? ' · estimated' : ''}`
          : entry.isFullTank
            ? 'full tank'
            : 'partial fill';

  return (
    <View style={styles.fuelRow}>
      <View style={styles.fuelRowTop}>
        <Text style={styles.fuelDate}>{formatDisplayDate(entry.fueledOn)}</Text>
        <Text style={styles.fuelAmount}>
          {numberFormatter.format(entry.amountPaid)} MAD
        </Text>
      </View>
      <Text style={styles.fuelDetail}>
        {numberFormatter.format(entry.calculatedLiters)} L at{' '}
        {numberFormatter.format(entry.pricePerLiter)} MAD/L ·{' '}
        {numberFormatter.format(entry.odometerKm)} km
      </Text>
      <Text style={styles.fuelStatus}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metric: {
    backgroundColor: '#ffffff',
    borderRadius: 17,
    minHeight: 92,
    padding: 16,
    width: '48%',
  },
  metricLabel: {
    color: '#87909e',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  metricValue: {
    color: '#26313f',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
  },
  consumptionCard: {
    backgroundColor: '#e4f5ec',
    borderRadius: 20,
    padding: 20,
  },
  consumptionLabel: {
    color: '#63806e',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  consumptionValue: {
    color: '#167047',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 7,
  },
  consumptionText: {
    color: '#5d7466',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  historyList: {
    gap: 0,
  },
  fuelRow: {
    borderBottomColor: '#e4e7eb',
    borderBottomWidth: 1,
    paddingVertical: 14,
  },
  fuelRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fuelDate: {
    color: '#303b48',
    fontSize: 14,
    fontWeight: '800',
  },
  fuelAmount: {
    color: '#303b48',
    fontSize: 14,
    fontWeight: '800',
  },
  fuelDetail: {
    color: '#687383',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  fuelStatus: {
    color: '#a6540b',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
    textTransform: 'uppercase',
  },
  error: {
    backgroundColor: '#ffe9e7',
    borderRadius: 12,
    color: '#a3291f',
    padding: 13,
  },
});
