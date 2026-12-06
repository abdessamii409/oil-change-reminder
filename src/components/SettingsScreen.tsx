import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import {
  getReminderSettings,
  saveReminderSettings,
} from '../database/settingsRepository';
import {
  disableDailyRideReminder,
  enableDailyRideReminder,
} from '../services/notifications';
import { FormError, FormScreen, PrimaryButton, formStyles } from './FormScreen';

type SettingsScreenProps = {
  onBack: () => void;
  onEditMotorcycle: () => void;
};

const TIME_OPTIONS = [18, 20, 22];

export function SettingsScreen({
  onBack,
  onEditMotorcycle,
}: SettingsScreenProps) {
  const database = useSQLiteContext();
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState(20);
  const [identifier, setIdentifier] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    void getReminderSettings(database)
      .then((settings) => {
        if (isMounted) {
          setEnabled(settings.enabled);
          setHour(settings.hour);
          setIdentifier(settings.notificationIdentifier);
        }
      })
      .catch((loadError) => {
        console.error('Unable to load reminder settings', loadError);
        if (isMounted) {
          setError('Reminder settings could not be loaded.');
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [database]);

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    setSaved(false);
    try {
      const nextIdentifier = enabled
        ? await enableDailyRideReminder(hour, 0, identifier)
        : (await disableDailyRideReminder(identifier), null);

      await saveReminderSettings(database, {
        enabled,
        hour,
        minute: 0,
        notificationIdentifier: nextIdentifier,
      });
      setIdentifier(nextIdentifier);
      setSaved(true);
    } catch (saveError) {
      console.error('Unable to save reminder settings', saveError);
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Reminder settings could not be saved.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <FormScreen
      onBack={onBack}
      subtitle="Choose whether the app should remind you to enter your daily distance."
      title="Settings"
    >
      <View style={formStyles.section}>
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <Text style={formStyles.sectionTitle}>Daily ride reminder</Text>
            <Text style={styles.description}>
              A local notification is scheduled on this phone. No account or
              internet connection is needed.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Daily ride reminder"
            disabled={isLoading}
            onValueChange={(value) => {
              setEnabled(value);
              setSaved(false);
            }}
            thumbColor="#ffffff"
            trackColor={{ false: '#cbd1d9', true: '#e98924' }}
            value={enabled}
          />
        </View>

        {enabled ? (
          <View style={styles.timeSection}>
            <Text style={styles.timeLabel}>REMIND ME AT</Text>
            <View style={styles.timeRow}>
              {TIME_OPTIONS.map((option) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: hour === option }}
                  key={option}
                  onPress={() => {
                    setHour(option);
                    setSaved(false);
                  }}
                  style={({ pressed }) => [
                    styles.timeButton,
                    hour === option && styles.timeButtonSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.timeText,
                      hour === option && styles.timeTextSelected,
                    ]}
                  >
                    {String(option).padStart(2, '0')}:00
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {saved ? (
          <Text accessibilityRole="alert" style={styles.success}>
            Reminder settings saved.
          </Text>
        ) : null}
        <FormError message={error} />
        <PrimaryButton
          disabled={isLoading || isSaving}
          label={isSaving ? 'Saving settings…' : 'Save reminder settings'}
          onPress={() => void handleSave()}
        />
      </View>

      <View style={formStyles.section}>
        <Text style={formStyles.sectionTitle}>Motorcycle profile</Text>
        <Text style={formStyles.sectionText}>
          Update the motorcycle name, current odometer, last oil change, or
          maintenance interval.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onEditMotorcycle}
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryButtonText}>Edit motorcycle</Text>
        </Pressable>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  switchCopy: {
    flex: 1,
  },
  description: {
    color: '#687383',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  timeSection: {
    gap: 9,
  },
  timeLabel: {
    color: '#87909e',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 9,
  },
  timeButton: {
    alignItems: 'center',
    backgroundColor: '#eef1f5',
    borderColor: '#eef1f5',
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 12,
  },
  timeButtonSelected: {
    backgroundColor: '#fff5e9',
    borderColor: '#e98924',
  },
  timeText: {
    color: '#687383',
    fontSize: 14,
    fontWeight: '800',
  },
  timeTextSelected: {
    color: '#a6540b',
  },
  success: {
    backgroundColor: '#e4f5ec',
    borderRadius: 11,
    color: '#167047',
    fontSize: 14,
    padding: 12,
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: '#cbd2da',
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 52,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#344151',
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});
