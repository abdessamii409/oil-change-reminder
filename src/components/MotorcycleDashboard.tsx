import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import {
  getDashboardStats,
  getRecentActivity,
} from '../database/dashboardRepository';
import { calculateOilChangeSchedule } from '../domain/oilChange';
import type { ActivityItem, DashboardStats } from '../models/activity';
import type { Motorcycle } from '../models/motorcycle';
import { ActivityRow } from './HistoryScreen';

export type DashboardDestination =
  | 'add-ride'
  | 'add-fuel'
  | 'oil-change'
  | 'history'
  | 'fuel-insights'
  | 'settings';

type MotorcycleDashboardProps = {
  motorcycle: Motorcycle;
  refreshToken: number;
  onNavigate: (destination: DashboardDestination) => void;
};

const distanceFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});
const moneyFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export function MotorcycleDashboard({
  motorcycle,
  refreshToken,
  onNavigate,
}: MotorcycleDashboardProps) {
  const database = useSQLiteContext();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);

  useEffect(() => {
    let isMounted = true;
    void Promise.all([
      getDashboardStats(database),
      getRecentActivity(database, 4),
    ])
      .then(([nextStats, nextActivity]) => {
        if (isMounted) {
          setStats(nextStats);
          setRecentActivity(nextActivity);
        }
      })
      .catch((error) => {
        console.error('Unable to refresh dashboard metrics', error);
      });
    return () => {
      isMounted = false;
    };
  }, [database, refreshToken, motorcycle.updatedAt]);

  const schedule = calculateOilChangeSchedule(motorcycle);
  const distanceSinceOilChange = Math.max(
    0,
    motorcycle.currentOdometerKm - motorcycle.lastOilChangeOdometerKm,
  );
  const intervalUsedPercent = Math.min(
    100,
    Math.round(
      (distanceSinceOilChange / motorcycle.oilChangeIntervalKm) * 100,
    ),
  );
  const isOverdue = schedule.status === 'overdue';
  const isDue = schedule.status === 'due';
  const headline = isOverdue
    ? `${distanceFormatter.format(Math.abs(schedule.remainingKm))} km overdue`
    : isDue
      ? 'Oil change due now'
      : `${distanceFormatter.format(schedule.remainingKm)} km remaining`;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.hero}>
        <View style={styles.heroTopRow}>
          <View style={styles.motorcycleIdentity}>
            <Text style={styles.eyebrow}>MY GARAGE</Text>
            <Text style={styles.title}>{motorcycle.name}</Text>
          </View>
          <Pressable
            accessibilityLabel="Open settings"
            accessibilityRole="button"
            onPress={() => onNavigate('settings')}
            style={({ pressed }) => [
              styles.settingsButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.settingsButtonText}>Settings</Text>
          </Pressable>
        </View>
        <Text style={styles.odometerLabel}>CURRENT ODOMETER</Text>
        <Text style={styles.odometerValue}>
          {distanceFormatter.format(motorcycle.currentOdometerKm)}
          <Text style={styles.odometerUnit}> km</Text>
        </Text>
      </View>

      <View style={styles.content}>
        <View
          style={[
            styles.statusCard,
            isOverdue && styles.statusCardOverdue,
            isDue && styles.statusCardDue,
          ]}
        >
          <View style={styles.statusTopRow}>
            <Text style={styles.statusLabel}>OIL STATUS</Text>
            <Text style={styles.statusInterval}>
              every {distanceFormatter.format(motorcycle.oilChangeIntervalKm)} km
            </Text>
          </View>
          <Text
            style={[
              styles.statusHeadline,
              isOverdue && styles.statusHeadlineOverdue,
              isDue && styles.statusHeadlineDue,
            ]}
          >
            {headline}
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${intervalUsedPercent}%` },
                isOverdue && styles.progressFillOverdue,
                isDue && styles.progressFillDue,
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            Next change at{' '}
            {distanceFormatter.format(schedule.nextOilChangeOdometerKm)} km
          </Text>
        </View>

        <View style={styles.quickActions}>
          <QuickAction
            accent="#355fa8"
            label="Log ride"
            shortLabel="+ KM"
            onPress={() => onNavigate('add-ride')}
          />
          <QuickAction
            accent="#1f8558"
            label="Add fuel"
            shortLabel="FUEL"
            onPress={() => onNavigate('add-fuel')}
          />
          <QuickAction
            accent="#b56416"
            label="Oil changed"
            shortLabel="OIL"
            onPress={() => onNavigate('oil-change')}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>This month</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('fuel-insights')}
          >
            <Text style={styles.sectionLink}>Fuel insights</Text>
          </Pressable>
        </View>
        <View style={styles.metricsRow}>
          <Metric
            label="DISTANCE"
            value={`${distanceFormatter.format(stats?.distanceThisMonthKm ?? 0)} km`}
          />
          <Metric
            label="FUEL SPEND"
            value={`${moneyFormatter.format(stats?.fuelSpendThisMonth ?? 0)} MAD`}
          />
        </View>
        <View style={styles.metricsRow}>
          <Metric
            label="THIS WEEK"
            value={`${distanceFormatter.format(stats?.distanceThisWeekKm ?? 0)} km`}
          />
          <Metric
            label="CONSUMPTION"
            value={
              stats?.averageConsumptionLPer100Km == null
                ? '—'
                : `${distanceFormatter.format(stats.averageConsumptionLPer100Km)} L/100`
            }
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent activity</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('history')}
          >
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>
        {recentActivity.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Ready for your first entry</Text>
            <Text style={styles.emptyText}>
              Log today's ride or add fuel using the actions above.
            </Text>
          </View>
        ) : (
          <View style={styles.activityList}>
            {recentActivity.map((item) => (
              <ActivityRow item={item} key={item.id} />
            ))}
          </View>
        )}

        <View style={styles.localCard}>
          <View style={styles.localIndicator} />
          <View style={styles.localCopy}>
            <Text style={styles.localTitle}>Private and offline</Text>
            <Text style={styles.localText}>
              All motorcycle, mileage, fuel, and maintenance data stays on this
              device.
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function QuickAction({
  shortLabel,
  label,
  accent,
  onPress,
}: {
  shortLabel: string;
  label: string;
  accent: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickAction,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.quickIcon, { backgroundColor: accent }]}>
        <Text style={styles.quickIconText}>{shortLabel}</Text>
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#f1f3f6',
    flexGrow: 1,
    paddingBottom: 38,
  },
  hero: {
    backgroundColor: '#101722',
    paddingBottom: 36,
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'android' ? 51 : 64,
  },
  heroTopRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  motorcycleIdentity: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    color: '#ffb547',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 7,
  },
  title: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  settingsButton: {
    borderColor: '#435064',
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  settingsButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  odometerLabel: {
    color: '#8995a5',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 28,
  },
  odometerValue: {
    color: '#ffffff',
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: 3,
  },
  odometerUnit: {
    color: '#aeb8c5',
    fontSize: 18,
    fontWeight: '600',
  },
  content: {
    gap: 13,
    marginTop: -18,
    paddingHorizontal: 18,
  },
  statusCard: {
    backgroundColor: '#e4f5ec',
    borderRadius: 21,
    padding: 20,
  },
  statusCardDue: {
    backgroundColor: '#fff3dc',
  },
  statusCardOverdue: {
    backgroundColor: '#ffe8e6',
  },
  statusTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statusLabel: {
    color: '#687383',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  statusInterval: {
    color: '#687383',
    fontSize: 11,
  },
  statusHeadline: {
    color: '#167047',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 7,
  },
  statusHeadlineDue: {
    color: '#9a5a0a',
  },
  statusHeadlineOverdue: {
    color: '#b33328',
  },
  progressTrack: {
    backgroundColor: '#cbd8d1',
    borderRadius: 4,
    height: 7,
    marginTop: 17,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: '#209663',
    borderRadius: 4,
    height: 7,
  },
  progressFillDue: {
    backgroundColor: '#dd8a1c',
  },
  progressFillOverdue: {
    backgroundColor: '#cf4439',
  },
  progressText: {
    color: '#687383',
    fontSize: 12,
    marginTop: 7,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 9,
  },
  quickAction: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 17,
    flex: 1,
    paddingHorizontal: 5,
    paddingVertical: 14,
  },
  quickIcon: {
    alignItems: 'center',
    borderRadius: 12,
    height: 37,
    justifyContent: 'center',
    width: 46,
  },
  quickIconText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  quickLabel: {
    color: '#303b48',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    color: '#26313f',
    fontSize: 18,
    fontWeight: '800',
  },
  sectionLink: {
    color: '#b56416',
    fontSize: 13,
    fontWeight: '800',
    paddingVertical: 5,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    backgroundColor: '#ffffff',
    borderRadius: 17,
    flex: 1,
    minHeight: 83,
    padding: 15,
  },
  metricLabel: {
    color: '#87909e',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  metricValue: {
    color: '#26313f',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 7,
  },
  activityList: {
    gap: 9,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 17,
    padding: 18,
  },
  emptyTitle: {
    color: '#26313f',
    fontSize: 14,
    fontWeight: '800',
  },
  emptyText: {
    color: '#687383',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  localCard: {
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    borderRadius: 17,
    flexDirection: 'row',
    marginTop: 4,
    padding: 17,
  },
  localIndicator: {
    backgroundColor: '#209663',
    borderRadius: 5,
    height: 10,
    marginTop: 5,
    width: 10,
  },
  localCopy: {
    flex: 1,
    marginLeft: 11,
  },
  localTitle: {
    color: '#26313f',
    fontSize: 14,
    fontWeight: '800',
  },
  localText: {
    color: '#687383',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  pressed: {
    opacity: 0.74,
    transform: [{ scale: 0.99 }],
  },
});
