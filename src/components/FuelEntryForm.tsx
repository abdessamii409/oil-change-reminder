import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { hasPreviousFullTank } from '../database/fuelRepository';
import { calculateFuelLiters } from '../domain/fuel';
import type { FuelEntryDraft, FuelPeriodHandling } from '../models/fuel';
import type { Motorcycle } from '../models/motorcycle';
import { isValidDateString, toLocalDateString } from '../utils/dates';
import {
  ChoiceButton,
  FormError,
  FormField,
  FormScreen,
  PrimaryButton,
  formStyles,
} from './FormScreen';

type FuelEntryFormProps = {
  motorcycle: Motorcycle;
  onBack: () => void;
  onSave: (draft: FuelEntryDraft) => Promise<void>;
};

function parseNumber(value: string) {
  return Number(value.trim().replace(',', '.'));
}

export function FuelEntryForm({
  motorcycle,
  onBack,
  onSave,
}: FuelEntryFormProps) {
  const database = useSQLiteContext();
  const [fueledOn, setFueledOn] = useState(toLocalDateString());
  const [odometerKm, setOdometerKm] = useState(
    String(motorcycle.currentOdometerKm),
  );
  const [amountPaid, setAmountPaid] = useState('');
  const [pricePerLiter, setPricePerLiter] = useState('');
  const [isFullTank, setIsFullTank] = useState(false);
  const [previousFullTank, setPreviousFullTank] = useState(false);
  const [hasFuelIrregularity, setHasFuelIrregularity] = useState(false);
  const [periodHandling, setPeriodHandling] =
    useState<FuelPeriodHandling>('exact');
  const [unrecordedAddedLiters, setUnrecordedAddedLiters] = useState('');
  const [lostLiters, setLostLiters] = useState('');
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    void hasPreviousFullTank(database).then((hasPrevious) => {
      if (isMounted) {
        setPreviousFullTank(hasPrevious);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [database]);

  const calculatedLiters = useMemo(() => {
    try {
      return calculateFuelLiters(
        parseNumber(amountPaid),
        parseNumber(pricePerLiter),
      );
    } catch {
      return null;
    }
  }, [amountPaid, pricePerLiter]);

  function selectIrregularity(hasIrregularity: boolean) {
    setHasFuelIrregularity(hasIrregularity);
    setPeriodHandling(hasIrregularity ? 'adjusted' : 'exact');
    setError(null);
  }

  async function handleSave() {
    const parsedOdometer = parseNumber(odometerKm);
    const parsedAmount = parseNumber(amountPaid);
    const parsedPrice = parseNumber(pricePerLiter);
    const parsedAdded = unrecordedAddedLiters.trim()
      ? parseNumber(unrecordedAddedLiters)
      : 0;
    const parsedLost = lostLiters.trim() ? parseNumber(lostLiters) : 0;

    if (!isValidDateString(fueledOn) || fueledOn > toLocalDateString()) {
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
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount paid must be greater than zero.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Fuel price must be greater than zero.');
      return;
    }
    if (
      periodHandling === 'adjusted' &&
      (!Number.isFinite(parsedAdded) ||
        !Number.isFinite(parsedLost) ||
        parsedAdded < 0 ||
        parsedLost < 0 ||
        parsedAdded + parsedLost === 0)
    ) {
      setError('Enter the approximate fuel added or lost.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave({
        fueledOn,
        odometerKm: parsedOdometer,
        amountPaid: parsedAmount,
        pricePerLiter: parsedPrice,
        isFullTank,
        periodHandling:
          isFullTank && previousFullTank ? periodHandling : 'exact',
        unrecordedAddedLiters: parsedAdded,
        lostLiters: parsedLost,
        note,
      });
    } catch (saveError) {
      console.error('Unable to save fuel entry', saveError);
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'The fuel entry could not be saved.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <FormScreen
      onBack={onBack}
      subtitle="Enter what you paid and the pump price. The app calculates litres automatically."
      title="Add fuel"
    >
      <View style={formStyles.section}>
        <Text style={formStyles.sectionTitle}>Refuelling</Text>
        <FormField
          keyboardType="decimal-pad"
          label="Amount paid"
          onChangeText={(value) => {
            setAmountPaid(value);
            setError(null);
          }}
          placeholder="e.g. 150"
          suffix="MAD"
          value={amountPaid}
        />
        <FormField
          keyboardType="decimal-pad"
          label="Fuel price"
          onChangeText={(value) => {
            setPricePerLiter(value);
            setError(null);
          }}
          placeholder="e.g. 13.40"
          suffix="MAD/L"
          value={pricePerLiter}
        />
        <View style={styles.calculationCard}>
          <Text style={styles.calculationLabel}>CALCULATED FUEL</Text>
          <Text style={styles.calculationValue}>
            {calculatedLiters === null
              ? '—'
              : `${calculatedLiters.toFixed(2)} L`}
          </Text>
          <Text style={styles.calculationFormula}>
            amount paid ÷ price per litre
          </Text>
        </View>
        <FormField
          keyboardType="decimal-pad"
          label="Odometer"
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
          label="Date"
          onChangeText={(value) => {
            setFueledOn(value);
            setError(null);
          }}
          value={fueledOn}
        />
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <Text style={styles.switchTitle}>Filled the tank completely</Text>
            <Text style={styles.switchText}>
              Full tanks provide the two reference points needed to calculate
              consumption.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Filled the tank completely"
            onValueChange={setIsFullTank}
            thumbColor="#ffffff"
            trackColor={{ false: '#cbd1d9', true: '#e98924' }}
            value={isFullTank}
          />
        </View>
      </View>

      {isFullTank && !previousFullTank ? (
        <View style={formStyles.section}>
          <Text style={formStyles.sectionTitle}>Consumption baseline</Text>
          <Text style={formStyles.sectionText}>
            This first full tank starts the measurement. Consumption will be
            calculated when you record the next full tank.
          </Text>
        </View>
      ) : null}

      {isFullTank && previousFullTank ? (
        <View style={formStyles.section}>
          <Text style={formStyles.sectionTitle}>Since your last full tank</Text>
          <Text style={formStyles.sectionText}>
            Was fuel lost, removed, or added without being recorded?
          </Text>
          <View style={styles.yesNoRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => selectIrregularity(false)}
              style={({ pressed }) => [
                styles.yesNoButton,
                !hasFuelIrregularity && styles.yesNoSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.yesNoText,
                  !hasFuelIrregularity && styles.yesNoTextSelected,
                ]}
              >
                No
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => selectIrregularity(true)}
              style={({ pressed }) => [
                styles.yesNoButton,
                hasFuelIrregularity && styles.yesNoSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.yesNoText,
                  hasFuelIrregularity && styles.yesNoTextSelected,
                ]}
              >
                Yes
              </Text>
            </Pressable>
          </View>

          {hasFuelIrregularity ? (
            <View style={formStyles.choices}>
              <ChoiceButton
                description="Enter approximate litres so the app can adjust the period."
                label="Adjust with quantities"
                onPress={() => setPeriodHandling('adjusted')}
                selected={periodHandling === 'adjusted'}
              />
              <ChoiceButton
                description="Keep a result, clearly marked as an estimate."
                label="Calculate an estimate anyway"
                onPress={() => setPeriodHandling('estimated')}
                selected={periodHandling === 'estimated'}
              />
              <ChoiceButton
                description="Keep the expense but leave this period out of consumption stats."
                label="Exclude this period"
                onPress={() => setPeriodHandling('excluded')}
                selected={periodHandling === 'excluded'}
              />
            </View>
          ) : null}

          {hasFuelIrregularity && periodHandling === 'adjusted' ? (
            <View style={styles.adjustmentFields}>
              <FormField
                helper="Fuel put in the tank but not entered in the app."
                keyboardType="decimal-pad"
                label="Unrecorded fuel added"
                onChangeText={setUnrecordedAddedLiters}
                placeholder="0"
                suffix="L"
                value={unrecordedAddedLiters}
              />
              <FormField
                helper="Fuel that leaked, was drained, or otherwise was not consumed."
                keyboardType="decimal-pad"
                label="Fuel lost or removed"
                onChangeText={setLostLiters}
                placeholder="0"
                suffix="L"
                value={lostLiters}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={formStyles.section}>
        <FormField
          label="Notes (optional)"
          multiline
          onChangeText={setNote}
          placeholder="Station, fuel type, unusual event…"
          value={note}
        />
        <FormError message={error} />
        <PrimaryButton
          disabled={
            isSaving ||
            amountPaid.trim().length === 0 ||
            pricePerLiter.trim().length === 0
          }
          label={isSaving ? 'Saving fuel…' : 'Save fuel entry'}
          onPress={() => void handleSave()}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  calculationCard: {
    backgroundColor: '#eaf5ef',
    borderRadius: 15,
    padding: 16,
  },
  calculationLabel: {
    color: '#688071',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  calculationValue: {
    color: '#167047',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 4,
  },
  calculationFormula: {
    color: '#688071',
    fontSize: 12,
    marginTop: 3,
  },
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  switchCopy: {
    flex: 1,
  },
  switchTitle: {
    color: '#2a3441',
    fontSize: 15,
    fontWeight: '800',
  },
  switchText: {
    color: '#687383',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  yesNoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  yesNoButton: {
    alignItems: 'center',
    backgroundColor: '#eef1f5',
    borderColor: '#eef1f5',
    borderRadius: 13,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 12,
  },
  yesNoSelected: {
    backgroundColor: '#fff5e9',
    borderColor: '#e98924',
  },
  yesNoText: {
    color: '#687383',
    fontSize: 14,
    fontWeight: '800',
  },
  yesNoTextSelected: {
    color: '#a6540b',
  },
  adjustmentFields: {
    gap: 16,
  },
  pressed: {
    opacity: 0.75,
  },
});
