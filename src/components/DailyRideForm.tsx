import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DailyRideDraft } from '../models/maintenance';
import { isValidDateString, toLocalDateString } from '../utils/dates';
import {
  FormError,
  FormField,
  FormScreen,
  PrimaryButton,
  formStyles,
} from './FormScreen';

type DailyRideFormProps = {
  onBack: () => void;
  onSave: (draft: DailyRideDraft) => Promise<void>;
};

function parseNumber(value: string) {
  return Number(value.trim().replace(',', '.'));
}

export function DailyRideForm({ onBack, onSave }: DailyRideFormProps) {
  const [riddenOn, setRiddenOn] = useState(toLocalDateString());
  const [distanceKm, setDistanceKm] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsedDistance = useMemo(() => parseNumber(distanceKm), [distanceKm]);

  async function handleSave() {
    if (!isValidDateString(riddenOn) || riddenOn > toLocalDateString()) {
      setError('Enter a valid date that is not in the future.');
      return;
    }
    if (!Number.isFinite(parsedDistance) || parsedDistance <= 0) {
      setError('Distance must be greater than zero.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave({ riddenOn, distanceKm: parsedDistance });
    } catch (saveError) {
      console.error('Unable to save daily ride', saveError);
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'The ride could not be saved.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <FormScreen
      onBack={onBack}
      subtitle="This distance is added to your odometer and maintenance progress."
      title="Log today's ride"
    >
      <View style={formStyles.section}>
        <Text style={formStyles.sectionTitle}>Distance ridden</Text>
        <FormField
          keyboardType="decimal-pad"
          label="Kilometres driven"
          onChangeText={(value) => {
            setDistanceKm(value);
            setError(null);
          }}
          placeholder="e.g. 32"
          suffix="km"
          value={distanceKm}
        />
        <View style={styles.quickRow}>
          {[10, 20, 50].map((distance) => (
            <Pressable
              accessibilityLabel={`Set distance to ${distance} kilometres`}
              accessibilityRole="button"
              key={distance}
              onPress={() => setDistanceKm(String(distance))}
              style={({ pressed }) => [
                styles.quickButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.quickButtonText}>+{distance} km</Text>
            </Pressable>
          ))}
        </View>
        <FormField
          helper="Format: YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          label="Ride date"
          onChangeText={(value) => {
            setRiddenOn(value);
            setError(null);
          }}
          value={riddenOn}
        />
        <FormError message={error} />
        <PrimaryButton
          disabled={isSaving || distanceKm.trim().length === 0}
          label={isSaving ? 'Saving ride…' : 'Add to odometer'}
          onPress={() => void handleSave()}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: 'row',
    gap: 9,
  },
  quickButton: {
    backgroundColor: '#eef1f5',
    borderRadius: 12,
    flex: 1,
    paddingVertical: 11,
  },
  quickButtonText: {
    color: '#3e4b5b',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
