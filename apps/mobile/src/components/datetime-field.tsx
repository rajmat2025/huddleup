import DateTimePicker, {
  type DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { AppButton } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';

function formatDateTimeDisplay(value: Date): { readonly date: string; readonly time: string } {
  const date = value
    .toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'numeric',
      day: 'numeric',
    })
    .replace(/,\s*/g, ' ')
    .trim();

  const time = value.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  return { date, time };
}

function mergeDatePart(into: Date, from: Date): Date {
  const next = new Date(into);
  next.setFullYear(from.getFullYear(), from.getMonth(), from.getDate());
  return next;
}

function mergeTimePart(into: Date, from: Date): Date {
  const next = new Date(into);
  next.setHours(from.getHours(), from.getMinutes(), 0, 0);
  return next;
}

export function DateTimeField({
  label,
  value,
  onChange,
  minimumDate,
}: {
  readonly label: string;
  readonly value: Date;
  readonly onChange: (date: Date) => void;
  readonly minimumDate?: Date;
}) {
  const [open, setOpen] = useState(false);
  const [androidStep, setAndroidStep] = useState<'date' | 'time'>('date');
  const [androidDraft, setAndroidDraft] = useState(value);

  const openPicker = () => {
    setAndroidDraft(value);
    setAndroidStep('date');
    setOpen(true);
  };

  const closePicker = () => {
    setOpen(false);
    setAndroidStep('date');
  };

  const handleValueChange = (_event: DateTimePickerChangeEvent, selected: Date) => {
    if (Platform.OS === 'android') {
      if (androidStep === 'date') {
        setAndroidDraft(mergeDatePart(value, selected));
        setAndroidStep('time');
        return;
      }

      onChange(mergeTimePart(androidDraft, selected));
      closePicker();
      return;
    }

    onChange(selected);
  };

  const handleDismiss = () => {
    closePicker();
  };

  if (Platform.OS === 'web') {
    const localValue = toLocalInputValue(value);
    return (
      <View>
        <Text style={sharedStyles.label}>{label}</Text>
        <input
          type="datetime-local"
          value={localValue}
          onChange={(event) => {
            const parsed = parseLocalInputValue(event.target.value);
            if (parsed) {
              onChange(parsed);
            }
          }}
          style={{
            width: '100%',
            padding: 12,
            fontSize: 16,
            borderRadius: 8,
            border: `1px solid ${colors.borderMuted}`,
            backgroundColor: colors.surface,
            color: colors.text,
          }}
        />
      </View>
    );
  }

  const { date, time } = formatDateTimeDisplay(value);

  return (
    <View>
      <Text style={sharedStyles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${date} at ${time}`}
        accessibilityHint="Opens date and time picker"
        onPress={openPicker}
        style={({ pressed }) => [
          sharedStyles.input,
          {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.md,
            paddingVertical: 12,
            gap: spacing.xs,
          },
          pressed ? { opacity: 0.85 } : null,
        ]}
      >
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={{ flex: 1, minWidth: 0, fontSize: 16, color: colors.text }}
        >
          {date}
          <Text style={{ color: colors.textMuted }}>{' · '}</Text>
          <Text style={{ fontWeight: '600' }}>{time}</Text>
        </Text>
        <Text
          style={{
            color: colors.accent,
            fontSize: 14,
            fontWeight: '600',
            flexShrink: 0,
          }}
        >
          Change
        </Text>
      </Pressable>

      {open && Platform.OS === 'ios' ? (
        <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
          <DateTimePicker
            value={value}
            mode="datetime"
            display="spinner"
            {...(minimumDate ? { minimumDate } : {})}
            onValueChange={handleValueChange}
            onDismiss={handleDismiss}
          />
          <AppButton label="Done" variant="secondary" onPress={closePicker} />
        </View>
      ) : null}

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={androidStep === 'date' ? value : androidDraft}
          mode={androidStep}
          {...(androidStep === 'date' && minimumDate ? { minimumDate } : {})}
          onValueChange={handleValueChange}
          onDismiss={handleDismiss}
        />
      ) : null}
    </View>
  );
}

function toLocalInputValue(date: Date): string {
  const pad = (part: number): string => String(part).padStart(2, '0');
  const year = String(date.getFullYear());
  return `${year}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseLocalInputValue(raw: string): Date | null {
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function defaultEventStartEnd(): { readonly start: Date; readonly end: Date } {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start);
  end.setHours(11, 0, 0, 0);
  return { start, end };
}

export function ensureEndAfterStart(start: Date, end: Date): Date {
  if (end.getTime() <= start.getTime()) {
    const adjusted = new Date(start);
    adjusted.setHours(start.getHours() + 1);
    return adjusted;
  }
  return end;
}
