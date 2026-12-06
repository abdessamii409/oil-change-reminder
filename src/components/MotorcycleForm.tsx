import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type {
  Motorcycle,
  MotorcycleDraft,
} from '../models/motorcycle';

type FormValues = {
  motorcycleName: string;
  currentOdometerKm: string;
  lastOilChangeOdometerKm: string;
  oilChangeIntervalKm: string;
};

type NumericField = Exclude<keyof FormValues, 'motorcycleName'>;

type MotorcycleFormProps = {
  initialMotorcycle: Motorcycle | null;
  onCancel?: () => void;
  onSave: (draft: MotorcycleDraft) => Promise<void>;
};

function createInitialForm(motorcycle: Motorcycle | null): FormValues {
  if (!motorcycle) {
    return {
      motorcycleName: '',
      currentOdometerKm: '',
      lastOilChangeOdometerKm: '',
      oilChangeIntervalKm: '',
    };
  }

  return {
    motorcycleName: motorcycle.name,
    currentOdometerKm: String(motorcycle.currentOdometerKm),
    lastOilChangeOdometerKm: String(motorcycle.lastOilChangeOdometerKm),
    oilChangeIntervalKm: String(motorcycle.oilChangeIntervalKm),
  };
}

function parseDistance(value: string): number {
  return Number(value.trim().replace(',', '.'));
}

function validateForm(values: FormValues): string | null {
  if (!values.motorcycleName.trim()) {
    return 'Enter a name for your motorcycle.';
  }

  const numericFields: Array<{ field: NumericField; label: string }> = [
    { field: 'currentOdometerKm', label: 'Current odometer' },
    {
      field: 'lastOilChangeOdometerKm',
      label: 'Odometer at last oil change',
    },
    { field: 'oilChangeIntervalKm', label: 'Oil-change interval' },
  ];

  for (const { field, label } of numericFields) {
    const number = parseDistance(values[field]);

    if (!Number.isFinite(number) || number < 0) {
      return `${label} must be a non-negative number.`;
    }
  }

  const currentOdometerKm = parseDistance(values.currentOdometerKm);
  const lastOilChangeOdometerKm = parseDistance(
    values.lastOilChangeOdometerKm,
  );
  const oilChangeIntervalKm = parseDistance(values.oilChangeIntervalKm);

  if (oilChangeIntervalKm === 0) {
    return 'Oil-change interval must be greater than zero.';
  }

  if (lastOilChangeOdometerKm > currentOdometerKm) {
    return 'The last oil-change reading cannot exceed the current odometer.';
  }

  return null;
}

export function MotorcycleForm({
  initialMotorcycle,
  onCancel,
  onSave,
}: MotorcycleFormProps) {
  const [form, setForm] = useState<FormValues>(() =>
    createInitialForm(initialMotorcycle),
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const canSubmit = useMemo(
    () => Object.values(form).every((value) => value.trim().length > 0),
    [form],
  );

  function updateField(field: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setError(null);
  }

  async function handleSubmit() {
    const validationError = validateForm(form);

    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await onSave({
        name: form.motorcycleName.trim(),
        currentOdometerKm: parseDistance(form.currentOdometerKm),
        lastOilChangeOdometerKm: parseDistance(
          form.lastOilChangeOdometerKm,
        ),
        oilChangeIntervalKm: parseDistance(form.oilChangeIntervalKm),
      });
    } catch (saveError) {
      console.error('Unable to save motorcycle profile', saveError);
      setError('The motorcycle could not be saved. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  const isEditing = initialMotorcycle !== null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.app}
    >
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          {onCancel ? (
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          ) : null}
          <Text style={styles.eyebrow}>MOTORCYCLE MAINTENANCE</Text>
          <Text style={styles.title}>
            {isEditing ? 'Edit your motorcycle' : 'Set up your motorcycle'}
          </Text>
          <Text style={styles.subtitle}>
            Track mileage, oil maintenance, and fuel costs. Everything is
            stored locally on this device.
          </Text>
        </View>

        <View style={styles.card}>
          <Field
            label="Motorcycle name"
            onChangeText={(value) => updateField('motorcycleName', value)}
            placeholder="e.g. Yamaha MT-07"
            value={form.motorcycleName}
          />

          <DistanceField
            label="Current odometer"
            onChangeText={(value) => updateField('currentOdometerKm', value)}
            placeholder="12400"
            value={form.currentOdometerKm}
          />

          <DistanceField
            label="Odometer at last oil change"
            onChangeText={(value) =>
              updateField('lastOilChangeOdometerKm', value)
            }
            placeholder="10000"
            value={form.lastOilChangeOdometerKm}
          />

          <DistanceField
            label="Oil-change interval"
            onChangeText={(value) =>
              updateField('oilChangeIntervalKm', value)
            }
            placeholder="3000"
            value={form.oilChangeIntervalKm}
          />

          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={!canSubmit || isSaving}
            onPress={() => void handleSubmit()}
            style={({ pressed }) => [
              styles.button,
              (!canSubmit || isSaving) && styles.buttonDisabled,
              pressed && canSubmit && !isSaving && styles.pressed,
            ]}
          >
            <Text style={styles.buttonText}>
              {isSaving
                ? 'Saving…'
                : isEditing
                  ? 'Save changes'
                  : 'Save motorcycle'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = {
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
};

function Field({ label, onChangeText, placeholder, value }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        autoCapitalize="words"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#87909e"
        selectionColor="#ffb547"
        style={styles.input}
        value={value}
      />
    </View>
  );
}

function DistanceField(props: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <View style={styles.distanceInput}>
        <TextInput
          keyboardType="decimal-pad"
          onChangeText={props.onChangeText}
          placeholder={props.placeholder}
          placeholderTextColor="#87909e"
          selectionColor="#ffb547"
          style={styles.distanceTextInput}
          value={props.value}
        />
        <Text style={styles.unit}>km</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  app: {
    backgroundColor: '#101722',
    flex: 1,
  },
  page: {
    backgroundColor: '#f6f7f9',
    flexGrow: 1,
  },
  hero: {
    backgroundColor: '#101722',
    paddingBottom: 28,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 56 : 66,
  },
  cancelButton: {
    alignSelf: 'flex-end',
    marginBottom: 18,
    paddingVertical: 4,
  },
  cancelButtonText: {
    color: '#ffb547',
    fontSize: 15,
    fontWeight: '700',
  },
  eyebrow: {
    color: '#ffb547',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 12,
  },
  title: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
    lineHeight: 38,
  },
  subtitle: {
    color: '#b4bdc9',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 12,
  },
  card: {
    backgroundColor: '#f6f7f9',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    gap: 18,
    marginTop: -1,
    padding: 24,
  },
  field: {
    gap: 8,
  },
  label: {
    color: '#2a3441',
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#dfe3e8',
    borderRadius: 14,
    borderWidth: 1,
    color: '#17202b',
    fontSize: 16,
    minHeight: 54,
    paddingHorizontal: 16,
  },
  distanceInput: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#dfe3e8',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 54,
    paddingRight: 16,
  },
  distanceTextInput: {
    color: '#17202b',
    flex: 1,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 16,
  },
  unit: {
    color: '#687383',
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    backgroundColor: '#ffe9e7',
    borderRadius: 10,
    color: '#a3291f',
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#e98924',
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: 4,
    minHeight: 56,
  },
  buttonDisabled: {
    backgroundColor: '#b9c0c9',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
