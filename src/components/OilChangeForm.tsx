import { useState } from 'react';
import { Text, View } from 'react-native';

import type { OilChangeDraft } from '../models/maintenance';
import type { Motorcycle } from '../models/motorcycle';
import { isValidDateString, toLocalDateString } from '../utils/dates';
import {
  FormError,
  FormField,
  FormScreen,
  PrimaryButton,
  formStyles,
} from './FormScreen';

type OilChangeFormProps = {
  motorcycle: Motorcycle;
  onBack: () => void;
  onSave: (draft: OilChangeDraft) => Promise<void>;
};

function parseNumber(value: string) {
  return Number(value.trim().replace(',', '.'));
}

export function OilChangeForm({
  motorcycle,
  onBack,
  onSave,
}: OilChangeFormProps) {
  const [changedOn, setChangedOn] = useState(toLocalDateString());
  const [odometerKm, setOdometerKm] = useState(
    String(motorcycle.currentOdometerKm),
  );
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const parsedOdometer = parseNumber(odometerKm);
    if (!isValidDateString(changedOn) || changedOn > toLocalDateString()) {
      setError('Enter a valid date that is not in the future.');
      return;
    }
    if (
      !Number.isFinite(parsedOdometer) ||
      parsedOdometer < motorcycle.currentOdometerKm
    ) {
      setError(
        `Odometer must be at least ${motorcycle.currentOdometerKm} km.`,
      );
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave({
        changedOn,
        odometerKm: parsedOdometer,
        note,
      });
    } catch (saveError) {
      console.error('Unable to save oil change', saveError);
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'The oil change could not be saved.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <FormScreen
      onBack={onBack}
      subtitle="Recording the change starts a new mileage interval from this odometer reading."
      title="Record oil change"
    >
      <View style={formStyles.section}>
        <Text style={formStyles.sectionTitle}>Maintenance details</Text>
        <FormField
          keyboardType="decimal-pad"
          label="Odometer at oil change"
          onChangeText={(value) => {
            setOdometerKm(value);
            setError(null);
          }}
          suffix="km"
          value={odometerKm}
        />
        <FormField
          helper="Format: YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          label="Oil-change date"
          onChangeText={(value) => {
            setChangedOn(value);
            setError(null);
          }}
          value={changedOn}
        />
        <FormField
          label="Notes (optional)"
          multiline
          onChangeText={setNote}
          placeholder="Oil type, filter, workshop…"
          value={note}
        />
        <FormError message={error} />
        <PrimaryButton
          disabled={isSaving || odometerKm.trim().length === 0}
          label={isSaving ? 'Saving oil change…' : 'Start new oil interval'}
          onPress={() => void handleSave()}
        />
      </View>
    </FormScreen>
  );
}
