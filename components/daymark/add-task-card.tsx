import { Ionicons } from "@expo/vector-icons";
import type { RefObject } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { AppText } from "@/components/ui/app-text";
import { FONT_SANS, palette, paperShadow } from "@/constants/daymark";
import { formatReminderShort } from "@/lib/date";

type AddTaskCardProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  inputRef: RefObject<TextInput | null>;
  reminderAt: Date | null;
  onPressReminder: () => void;
  onClearReminder: () => void;
  onPressDetails: () => void;
  detailsSummary?: string;
};

export function AddTaskCard({
  value,
  onChangeText,
  onSubmit,
  isSubmitting,
  inputRef,
  reminderAt,
  onPressReminder,
  onClearReminder,
  onPressDetails,
  detailsSummary,
}: AddTaskCardProps) {
  const canSubmit = value.trim().length > 0 && !isSubmitting;

  return (
    <View style={styles.card}>
      <View style={styles.composeRow}>
        <View style={styles.inputWrap}>
          <View style={styles.pencilBadge}>
            <Ionicons name="pencil-outline" size={16} color={palette.amberDeep} />
          </View>

          <TextInput
            ref={inputRef}
            accessibilityLabel="新任务内容"
            autoCapitalize="sentences"
            autoCorrect
            editable={!isSubmitting}
            enablesReturnKeyAutomatically
            maxLength={280}
            onChangeText={onChangeText}
            onSubmitEditing={onSubmit}
            placeholder="写下一件小事…"
            placeholderTextColor={palette.faint}
            returnKeyType="done"
            selectionColor={palette.amberDeep}
            style={styles.input}
            value={value}
          />
        </View>

        <Pressable
          accessibilityLabel="添加任务"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSubmit }}
          disabled={!canSubmit}
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.addButton,
            !canSubmit && styles.addButtonDisabled,
            pressed && canSubmit && styles.addButtonPressed,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={palette.surface} size="small" />
          ) : (
            <Ionicons name="arrow-up" size={21} color={palette.surface} />
          )}
        </Pressable>
      </View>

      <View style={styles.reminderRow}>
        <Pressable
          accessibilityLabel={reminderAt ? `修改提醒：${formatReminderShort(reminderAt)}` : "设置提醒"}
          accessibilityRole="button"
          disabled={isSubmitting}
          hitSlop={4}
          onPress={onPressReminder}
          style={({ pressed }) => [
            styles.reminderButton,
            reminderAt && styles.reminderButtonActive,
            pressed && styles.reminderButtonPressed,
          ]}
        >
          <Ionicons
            name={reminderAt ? "alarm" : "alarm-outline"}
            size={15}
            color={reminderAt ? palette.amberDeep : palette.muted}
          />
          <AppText style={[styles.reminderLabel, reminderAt && styles.reminderLabelActive]}>
            {reminderAt ? formatReminderShort(reminderAt) : "设个提醒"}
          </AppText>
        </Pressable>
        {reminderAt ? (
          <Pressable
            accessibilityLabel="取消提醒"
            accessibilityRole="button"
            hitSlop={4}
            onPress={onClearReminder}
            style={({ pressed }) => [styles.clearButton, pressed && styles.clearPressed]}
          >
            <Ionicons name="close" size={15} color={palette.muted} />
          </Pressable>
        ) : (
          <AppText style={styles.optionalLabel}>可选，不设置也没关系</AppText>
        )}
      </View>

      <View style={styles.detailsRow}>
        <Pressable
          accessibilityLabel="设置优先级、标签、截止日期与子任务"
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={onPressDetails}
          style={({ pressed }) => [styles.detailsButton, pressed && styles.reminderButtonPressed]}
        >
          <Ionicons name="options-outline" size={14} color={palette.muted} />
          <AppText style={styles.detailsLabel}>{detailsSummary || "更多属性"}</AppText>
        </Pressable>
        <AppText style={styles.detailsHint}>优先级 · 标签 · 截止 · 子任务</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderColor: palette.line,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 7,
    ...paperShadow,
  },
  composeRow: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 52,
  },
  inputWrap: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 10,
  },
  pencilBadge: {
    alignItems: "center",
    backgroundColor: palette.amberWash,
    borderRadius: 11,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  input: {
    color: palette.ink,
    flex: 1,
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: "500",
    minHeight: 42,
    paddingHorizontal: 0,
    paddingVertical: 8,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: palette.espresso,
    borderRadius: 15,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  addButtonDisabled: {
    backgroundColor: palette.line,
  },
  addButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  reminderRow: {
    alignItems: "center",
    borderTopColor: palette.lineSoft,
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 36,
    paddingLeft: 44,
    paddingTop: 3,
  },
  reminderButton: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 4,
  },
  reminderButtonActive: {
    backgroundColor: palette.amberWash,
    paddingHorizontal: 8,
  },
  reminderButtonPressed: {
    opacity: 0.7,
  },
  reminderLabel: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: "600",
  },
  reminderLabelActive: {
    color: palette.amberDeep,
    fontWeight: "700",
  },
  clearButton: {
    alignItems: "center",
    borderRadius: 10,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  clearPressed: {
    backgroundColor: palette.paperDeep,
  },
  optionalLabel: {
    color: palette.faint,
    fontSize: 10,
    fontWeight: "500",
  },
  detailsRow: {
    alignItems: "center",
    borderTopColor: palette.lineSoft,
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 34,
    paddingLeft: 44,
    paddingTop: 2,
  },
  detailsButton: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 4,
  },
  detailsLabel: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: "600",
  },
  detailsHint: {
    color: palette.faint,
    flex: 1,
    fontSize: 9,
  },
});
