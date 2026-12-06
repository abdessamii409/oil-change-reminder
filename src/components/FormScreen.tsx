import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type KeyboardTypeOptions,
  View,
} from 'react-native';

type FormScreenProps = {
  title: string;
  subtitle?: string;
  onBack: () => void;
  children: ReactNode;
};

export function FormScreen({
  title,
  subtitle,
  onBack,
  children,
}: FormScreenProps) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={onBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </Pressable>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FormFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  suffix?: string;
  helper?: string;
  multiline?: boolean;
  accessibilityLabel?: string;
};

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  suffix,
  helper,
  multiline = false,
  accessibilityLabel,
}: FormFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputShell, multiline && styles.multilineShell]}>
        <TextInput
          accessibilityLabel={accessibilityLabel ?? label}
          keyboardType={keyboardType}
          multiline={multiline}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#8b95a3"
          selectionColor="#e98924"
          style={[styles.input, multiline && styles.multilineInput]}
          value={value}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

type ChoiceButtonProps = {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
};

export function ChoiceButton({
  label,
  description,
  selected,
  onPress,
}: ChoiceButtonProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceSelected,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={styles.choiceCopy}>
        <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>
          {label}
        </Text>
        {description ? (
          <Text style={styles.choiceDescription}>{description}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
}: PrimaryButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        disabled && styles.primaryButtonDisabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {message}
    </Text>
  );
}

export const formStyles = StyleSheet.create({
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    gap: 18,
    padding: 20,
  },
  sectionTitle: {
    color: '#202a36',
    fontSize: 18,
    fontWeight: '800',
  },
  sectionText: {
    color: '#687383',
    fontSize: 14,
    lineHeight: 21,
  },
  choices: {
    gap: 10,
  },
});

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#f1f3f6',
    flex: 1,
  },
  page: {
    backgroundColor: '#f1f3f6',
    flexGrow: 1,
    paddingBottom: 36,
  },
  header: {
    backgroundColor: '#101722',
    paddingBottom: 30,
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'android' ? 46 : 58,
  },
  backButton: {
    alignItems: 'center',
    borderColor: '#435064',
    borderRadius: 18,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    marginBottom: 22,
    width: 42,
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 27,
    lineHeight: 29,
  },
  title: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    color: '#b4bdc9',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 9,
  },
  content: {
    gap: 16,
    marginTop: -1,
    padding: 20,
  },
  field: {
    gap: 7,
  },
  label: {
    color: '#2a3441',
    fontSize: 14,
    fontWeight: '700',
  },
  inputShell: {
    alignItems: 'center',
    backgroundColor: '#f8f9fb',
    borderColor: '#dfe3e8',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 54,
  },
  input: {
    color: '#17202b',
    flex: 1,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 15,
  },
  multilineShell: {
    alignItems: 'flex-start',
    minHeight: 96,
  },
  multilineInput: {
    minHeight: 94,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  suffix: {
    color: '#687383',
    fontSize: 14,
    fontWeight: '700',
    paddingRight: 15,
  },
  helper: {
    color: '#7a8593',
    fontSize: 12,
    lineHeight: 17,
  },
  choice: {
    alignItems: 'flex-start',
    backgroundColor: '#f8f9fb',
    borderColor: '#dfe3e8',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 14,
  },
  choiceSelected: {
    backgroundColor: '#fff5e9',
    borderColor: '#e98924',
  },
  radio: {
    alignItems: 'center',
    borderColor: '#aab3bf',
    borderRadius: 9,
    borderWidth: 2,
    height: 18,
    justifyContent: 'center',
    marginRight: 11,
    marginTop: 1,
    width: 18,
  },
  radioSelected: {
    borderColor: '#e98924',
  },
  radioDot: {
    backgroundColor: '#e98924',
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  choiceCopy: {
    flex: 1,
  },
  choiceLabel: {
    color: '#303b48',
    fontSize: 14,
    fontWeight: '700',
  },
  choiceLabelSelected: {
    color: '#a6540b',
  },
  choiceDescription: {
    color: '#687383',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#e98924',
    borderRadius: 15,
    justifyContent: 'center',
    minHeight: 57,
  },
  primaryButtonDisabled: {
    backgroundColor: '#b9c0c9',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  error: {
    backgroundColor: '#ffe9e7',
    borderRadius: 11,
    color: '#a3291f',
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
});
