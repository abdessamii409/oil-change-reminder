import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { DailyRideForm } from './src/components/DailyRideForm';
import { FuelEntryForm } from './src/components/FuelEntryForm';
import { FuelInsightsScreen } from './src/components/FuelInsightsScreen';
import { HistoryScreen } from './src/components/HistoryScreen';
import { MotorcycleDashboard } from './src/components/MotorcycleDashboard';
import { MotorcycleForm } from './src/components/MotorcycleForm';
import { OilChangeForm } from './src/components/OilChangeForm';
import { SettingsScreen } from './src/components/SettingsScreen';
import { addFuelEntry } from './src/database/fuelRepository';
import {
  addDailyRide,
  recordOilChange,
} from './src/database/maintenanceRepository';
import { migrateDatabase } from './src/database/migrate';
import {
  getMotorcycleProfile,
  saveMotorcycleProfile,
} from './src/database/motorcycleRepository';
import { calculateOilChangeSchedule } from './src/domain/oilChange';
import type { FuelEntryDraft } from './src/models/fuel';
import type {
  DailyRideDraft,
  OilChangeDraft,
} from './src/models/maintenance';
import type {
  Motorcycle,
  MotorcycleDraft,
} from './src/models/motorcycle';
import { notifyOilChangeDue } from './src/services/notifications';

const DATABASE_NAME = 'oil-change-reminder.db';

type AppView =
  | 'dashboard'
  | 'edit-motorcycle'
  | 'add-ride'
  | 'add-fuel'
  | 'oil-change'
  | 'history'
  | 'fuel-insights'
  | 'settings';

export default function App() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
      <StatusBar style="light" />
      <AppContent />
    </SQLiteProvider>
  );
}

function AppContent() {
  const database = useSQLiteContext();
  const [motorcycle, setMotorcycle] = useState<Motorcycle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<AppView>('dashboard');
  const [refreshToken, setRefreshToken] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadMotorcycle = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      setMotorcycle(await getMotorcycleProfile(database));
    } catch (error) {
      console.error('Unable to load motorcycle profile', error);
      setLoadError('The saved motorcycle could not be loaded.');
    } finally {
      setIsLoading(false);
    }
  }, [database]);

  useEffect(() => {
    void loadMotorcycle();
  }, [loadMotorcycle]);

  async function handleSave(draft: MotorcycleDraft) {
    const savedMotorcycle = await saveMotorcycleProfile(database, draft);
    setMotorcycle(savedMotorcycle);
    setRefreshToken((current) => current + 1);
    setView('dashboard');
  }

  async function handleRideSave(draft: DailyRideDraft) {
    if (!motorcycle) {
      return;
    }
    const oldSchedule = calculateOilChangeSchedule(motorcycle);
    const updatedMotorcycle = await addDailyRide(database, draft);
    const newSchedule = calculateOilChangeSchedule(updatedMotorcycle);
    setMotorcycle(updatedMotorcycle);
    setRefreshToken((current) => current + 1);
    setView('dashboard');

    if (oldSchedule.remainingKm > 0 && newSchedule.remainingKm <= 0) {
      void notifyOilChangeDue(updatedMotorcycle.name).catch((error) => {
        console.error('Unable to show oil-change notification', error);
      });
    }
  }

  async function handleOilChangeSave(draft: OilChangeDraft) {
    const updatedMotorcycle = await recordOilChange(database, draft);
    setMotorcycle(updatedMotorcycle);
    setRefreshToken((current) => current + 1);
    setView('dashboard');
  }

  async function handleFuelSave(draft: FuelEntryDraft) {
    const oldSchedule = motorcycle
      ? calculateOilChangeSchedule(motorcycle)
      : null;
    const result = await addFuelEntry(database, draft);
    setMotorcycle(result.motorcycle);
    setRefreshToken((current) => current + 1);
    setView('dashboard');

    const newSchedule = calculateOilChangeSchedule(result.motorcycle);
    if (
      oldSchedule &&
      oldSchedule.remainingKm > 0 &&
      newSchedule.remainingKm <= 0
    ) {
      void notifyOilChangeDue(result.motorcycle.name).catch((error) => {
        console.error('Unable to show oil-change notification', error);
      });
    }

    if (result.fuelEntry.periodStatus === 'baseline') {
      Alert.alert(
        'Baseline saved',
        'Your next full tank can calculate the first consumption period.',
      );
    } else if (result.fuelEntry.consumptionLPer100Km !== null) {
      const qualifier =
        result.fuelEntry.periodStatus === 'estimated' ? 'Estimated ' : '';
      Alert.alert(
        'Consumption calculated',
        `${qualifier}consumption: ${result.fuelEntry.consumptionLPer100Km.toFixed(2)} L/100 km.`,
      );
    } else if (result.fuelEntry.periodStatus === 'excluded') {
      Alert.alert(
        'Fuel saved',
        'The expense was kept, and this period was excluded from consumption statistics.',
      );
    }
  }

  if (isLoading) {
    return (
      <View style={styles.centeredPage}>
        <Text style={styles.loadingLabel}>LOADING GARAGE</Text>
        <Text style={styles.loadingText}>Preparing your maintenance data…</Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.centeredPage}>
        <Text style={styles.errorTitle}>We could not open the garage</Text>
        <Text style={styles.errorText}>{loadError}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void loadMotorcycle()}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.retryButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (!motorcycle || view === 'edit-motorcycle') {
    return (
      <MotorcycleForm
        initialMotorcycle={motorcycle}
        onCancel={motorcycle ? () => setView('dashboard') : undefined}
        onSave={handleSave}
      />
    );
  }

  if (view === 'add-ride') {
    return (
      <DailyRideForm
        onBack={() => setView('dashboard')}
        onSave={handleRideSave}
      />
    );
  }

  if (view === 'add-fuel') {
    return (
      <FuelEntryForm
        motorcycle={motorcycle}
        onBack={() => setView('dashboard')}
        onSave={handleFuelSave}
      />
    );
  }

  if (view === 'oil-change') {
    return (
      <OilChangeForm
        motorcycle={motorcycle}
        onBack={() => setView('dashboard')}
        onSave={handleOilChangeSave}
      />
    );
  }

  if (view === 'history') {
    return (
      <HistoryScreen
        onBack={() => setView('dashboard')}
        refreshToken={refreshToken}
      />
    );
  }

  if (view === 'fuel-insights') {
    return (
      <FuelInsightsScreen
        onBack={() => setView('dashboard')}
        refreshToken={refreshToken}
      />
    );
  }

  if (view === 'settings') {
    return (
      <SettingsScreen
        onBack={() => setView('dashboard')}
        onEditMotorcycle={() => setView('edit-motorcycle')}
      />
    );
  }

  return (
    <MotorcycleDashboard
      motorcycle={motorcycle}
      onNavigate={setView}
      refreshToken={refreshToken}
    />
  );
}

const styles = StyleSheet.create({
  centeredPage: {
    alignItems: 'center',
    backgroundColor: '#101722',
    flex: 1,
    justifyContent: 'center',
    padding: 28,
  },
  loadingLabel: {
    color: '#ffb547',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  loadingText: {
    color: '#c7ced8',
    fontSize: 16,
    marginTop: 10,
  },
  errorTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorText: {
    color: '#c7ced8',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#e98924',
    borderRadius: 14,
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 15,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  buttonPressed: {
    opacity: 0.82,
  },
});
