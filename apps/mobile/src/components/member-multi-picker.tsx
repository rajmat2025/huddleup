import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import { colors, sharedStyles, spacing } from '@/lib/theme';

export interface MemberPickerOption {
  readonly memberId: string;
  readonly label: string;
  readonly hint?: string | null;
}

export function MemberMultiPicker({
  label = 'Assign to',
  options,
  selectedMemberIds,
  onChange,
  emptyMessage = 'No members available to assign.',
}: {
  readonly label?: string;
  readonly options: readonly MemberPickerOption[];
  readonly selectedMemberIds: readonly string[];
  readonly onChange: (memberIds: readonly string[]) => void;
  readonly emptyMessage?: string;
}) {
  if (options.length === 0) {
    return (
      <View>
        <Text style={sharedStyles.label}>{label}</Text>
        <Text style={sharedStyles.hint}>{emptyMessage}</Text>
      </View>
    );
  }

  const toggle = (memberId: string) => {
    if (selectedMemberIds.includes(memberId)) {
      onChange(selectedMemberIds.filter((id) => id !== memberId));
      return;
    }
    onChange([...selectedMemberIds, memberId]);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={sharedStyles.label}>{label}</Text>
      {options.map((option) => {
        const selected = selectedMemberIds.includes(option.memberId);
        return (
          <Pressable
            key={option.memberId}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => {
              toggle(option.memberId);
            }}
            style={({ pressed }) => [
              sharedStyles.panel,
              selected ? { borderColor: colors.accent, borderWidth: 2 } : null,
              pressed ? { opacity: 0.85 } : null,
            ]}
          >
            <View style={sharedStyles.row}>
              <Ionicons
                name={selected ? 'checkbox' : 'square-outline'}
                size={22}
                color={selected ? colors.accent : colors.textMuted}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>
                  {option.label}
                </Text>
                {option.hint ? <Text style={sharedStyles.hint}>{option.hint}</Text> : null}
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
