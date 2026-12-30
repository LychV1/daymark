import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { palette } from "@/constants/daymark";
import { formatReminderShort } from "@/lib/date";

type ReminderSheetProps = {
  visible: boolean;
  initialDate: Date | null;
  now: number;
  onCancel: () => void;
  onConfirm: (date: Date) => void;
  onSkip: () => void;
};

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

function roundUpToFive(date: Date) {
  const next = new Date(date);
  next.setSeconds(0, 0);
  const remainder = next.getMinutes() % 5;
  if (remainder !== 0) {
    next.setMinutes(next.getMinutes() + (5 - remainder));
  }
  return next;
}

function defaultReminderDate(now: number) {
  return roundUpToFive(new Date(now + 60 * 60 * 1000));
}

function atTime(now: number, dayOffset: number, hour: number, minute = 0) {
  const date = new Date(now);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function sameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function dayOffset(date: Date, now: number) {
  const today = new Date(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (sameDay(date, today)) return 0;
  if (sameDay(date, tomorrow)) return 1;
  return 1;
}

function initialReminderDate(initialDate: Date | null, now: number) {
  const initial = initialDate ? new Date(initialDate) : null;
  const next =
    initial && initial.getTime() > now ? initial : defaultReminderDate(now);
  next.setSeconds(0, 0);
  return next;
}

function createPresets(now: number) {
  const current = new Date(now);
  const tonight = atTime(now, 0, 20);
  return [
    {
      label: "1 小时后",
      date: roundUpToFive(new Date(now + 60 * 60 * 1000)),
    },
    {
      label: "今晚 20:00",
      date: tonight.getTime() > current.getTime() ? tonight : null,
    },
    {
      label: "明天 09:00",
      date: atTime(now, 1, 9),
    },
  ];
}

export function ReminderSheet({
  visible,
  initialDate,
  now,
  onCancel,
  onConfirm,
  onSkip,
}: ReminderSheetProps) {
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState(() =>
    initialReminderDate(initialDate, now),
  );
  const [currentTime, setCurrentTime] = useState(now);

  useEffect(() => {
    Keyboard.dismiss();
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  const presets = useMemo(() => createPresets(now), [now]);
  const isPast = selectedDate.getTime() <= currentTime;
  const selectedOffset = dayOffset(selectedDate, currentTime);

  const updateTime = (part: "hour" | "minute", delta: number) => {
    setSelectedDate((current) => {
      const next = new Date(current);
      if (part === "hour") {
        next.setHours((next.getHours() + delta + 24) % 24);
      } else {
        next.setMinutes(Math.max(0, Math.min(55, next.getMinutes() + delta * 5)));
      }
      next.setSeconds(0, 0);
      return next;
    });
  };

  const chooseDay = (offset: number) => {
    setSelectedDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + offset - dayOffset(current, currentTime));
      next.setSeconds(0, 0);
      return next;
    });
  };

  const choosePreset = (date: Date | null) => {
    if (!date) return;
    setSelectedDate(new Date(date));
  };

  const confirm = () => {
    if (selectedDate.getTime() <= Date.now()) return;
    onConfirm(new Date(selectedDate));
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="关闭提醒设置"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />

        <Animated.View
          entering={SlideInDown.duration(220)}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) + 12 }]}
        >
          <View style={styles.grabber} />

          <ScrollView
            bounces={false}
            contentContainerStyle={styles.sheetContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.headerRow}>
              <View style={styles.bellBadge}>
                <Ionicons name="notifications-outline" size={22} color={palette.amberDeep} />
              </View>
              <Pressable
                accessibilityLabel="关闭提醒设置"
                accessibilityRole="button"
                hitSlop={10}
                onPress={onCancel}
                style={({ pressed }) => [styles.closeButton, pressed && styles.closeButtonPressed]}
              >
                <Ionicons name="close" size={20} color={palette.muted} />
              </Pressable>
            </View>

            <AppText style={styles.title}>设个轻轻的闹钟</AppText>
            <AppText style={styles.body}>
              到点会发一条本地通知，系统省电策略可能让它晚一点到。不设置也完全没关系。
            </AppText>

            <View style={styles.presetRow}>
              {presets.map((preset) => (
                <Pressable
                  key={preset.label}
                  accessibilityLabel={`提醒时间：${preset.label}`}
                  accessibilityRole="button"
                  disabled={!preset.date}
                  onPress={() => choosePreset(preset.date)}
                  style={({ pressed }) => [
                    styles.presetChip,
                    !preset.date && styles.presetChipDisabled,
                    pressed && preset.date && styles.presetChipPressed,
                  ]}
                >
                  <AppText
                    style={[styles.presetLabel, !preset.date && styles.presetLabelDisabled]}
                  >
                    {preset.label}
                  </AppText>
                </Pressable>
              ))}
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <AppText style={styles.dividerLabel}>或者自己选一个时间</AppText>
              <View style={styles.divider} />
            </View>

            <View style={styles.dayRow}>
              {[
                { label: "今天", offset: 0 },
                { label: "明天", offset: 1 },
              ].map((day) => {
                const active = selectedOffset === day.offset;
                return (
                  <Pressable
                    key={day.offset}
                    accessibilityLabel={`提醒日期：${day.label}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => chooseDay(day.offset)}
                    style={({ pressed }) => [
                      styles.dayChip,
                      active && styles.dayChipActive,
                      pressed && styles.dayChipPressed,
                    ]}
                  >
                    <AppText style={[styles.dayLabel, active && styles.dayLabelActive]}>
                      {day.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.timePicker}>
              <View style={styles.timeColumn}>
                <Pressable
                  accessibilityLabel="提醒小时增加"
                  accessibilityRole="button"
                  onPress={() => updateTime("hour", 1)}
                  style={({ pressed }) => [styles.stepButton, pressed && styles.stepPressed]}
                >
                  <Ionicons name="chevron-up" size={18} color={palette.amberDeep} />
                </Pressable>
                <AppText style={styles.timeValue}>{pad(selectedDate.getHours())}</AppText>
                <Pressable
                  accessibilityLabel="提醒小时减少"
                  accessibilityRole="button"
                  onPress={() => updateTime("hour", -1)}
                  style={({ pressed }) => [styles.stepButton, pressed && styles.stepPressed]}
                >
                  <Ionicons name="chevron-down" size={18} color={palette.amberDeep} />
                </Pressable>
                <AppText style={styles.timeUnit}>时</AppText>
              </View>

              <AppText style={styles.timeColon}>:</AppText>

              <View style={styles.timeColumn}>
                <Pressable
                  accessibilityLabel="提醒分钟增加"
                  accessibilityRole="button"
                  disabled={selectedDate.getMinutes() >= 55}
                  onPress={() => updateTime("minute", 1)}
                  style={({ pressed }) => [
                    styles.stepButton,
                    selectedDate.getMinutes() >= 55 && styles.stepButtonDisabled,
                    pressed && selectedDate.getMinutes() < 55 && styles.stepPressed,
                  ]}
                >
                  <Ionicons name="chevron-up" size={18} color={palette.amberDeep} />
                </Pressable>
                <AppText style={styles.timeValue}>{pad(selectedDate.getMinutes())}</AppText>
                <Pressable
                  accessibilityLabel="提醒分钟减少"
                  accessibilityRole="button"
                  disabled={selectedDate.getMinutes() <= 0}
                  onPress={() => updateTime("minute", -1)}
                  style={({ pressed }) => [
                    styles.stepButton,
                    selectedDate.getMinutes() <= 0 && styles.stepButtonDisabled,
                    pressed && selectedDate.getMinutes() > 0 && styles.stepPressed,
                  ]}
                >
                  <Ionicons name="chevron-down" size={18} color={palette.amberDeep} />
                </Pressable>
                <AppText style={styles.timeUnit}>分</AppText>
              </View>
            </View>

            <View style={[styles.preview, isPast && styles.previewPast]}>
              <Ionicons
                name={isPast ? "time-outline" : "alarm-outline"}
                size={16}
                color={isPast ? palette.error : palette.amberDeep}
              />
              <AppText style={[styles.previewText, isPast && styles.previewTextPast]}>
                {isPast
                  ? "这个时间已经过去，换一个吧。"
                  : `将在 ${formatReminderShort(selectedDate, new Date(currentTime))} 提醒你`}
              </AppText>
            </View>

            {Platform.OS === "web" ? (
              <View style={styles.webNote}>
                <Ionicons name="phone-portrait-outline" size={15} color={palette.muted} />
                <AppText style={styles.webNoteText}>
                  Web 预览不会发送系统通知；在手机端创建的任务会按时提醒。
                </AppText>
              </View>
            ) : null}

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={onSkip}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
              >
                <AppText style={styles.cancelLabel}>先不提醒</AppText>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isPast }}
                disabled={isPast}
                onPress={confirm}
                style={({ pressed }) => [
                  styles.confirmButton,
                  isPast && styles.confirmButtonDisabled,
                  pressed && !isPast && styles.buttonPressed,
                ]}
              >
                <Ionicons name="checkmark" size={17} color={palette.surface} />
                <AppText style={styles.confirmLabel}>设好提醒</AppText>
              </Pressable>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: "rgba(36, 30, 24, 0.42)",
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    alignSelf: "center",
    backgroundColor: palette.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "92%",
    maxWidth: 560,
    paddingHorizontal: 22,
    paddingTop: 10,
    width: "100%",
  },
  sheetContent: {
    paddingBottom: 2,
  },
  grabber: {
    alignSelf: "center",
    backgroundColor: palette.line,
    borderRadius: 2,
    height: 4,
    marginBottom: 16,
    width: 38,
  },
  headerRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  bellBadge: {
    alignItems: "center",
    backgroundColor: palette.amberSoft,
    borderRadius: 16,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  closeButton: {
    alignItems: "center",
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  closeButtonPressed: {
    backgroundColor: palette.paperDeep,
  },
  title: {
    color: palette.ink,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.4,
    lineHeight: 31,
  },
  body: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 20,
    marginTop: 7,
  },
  presetRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  presetChip: {
    alignItems: "center",
    backgroundColor: palette.amberWash,
    borderColor: palette.amberSoft,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    height: 38,
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  presetChipPressed: {
    backgroundColor: palette.amberSoft,
  },
  presetChipDisabled: {
    backgroundColor: palette.surfaceWarm,
    borderColor: palette.lineSoft,
  },
  presetLabel: {
    color: palette.amberDeep,
    fontSize: 10,
    fontWeight: "700",
  },
  presetLabelDisabled: {
    color: palette.faint,
  },
  dividerRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginVertical: 20,
  },
  divider: {
    backgroundColor: palette.lineSoft,
    flex: 1,
    height: 1,
  },
  dividerLabel: {
    color: palette.faint,
    fontSize: 9,
    fontWeight: "500",
  },
  dayRow: {
    flexDirection: "row",
    gap: 8,
  },
  dayChip: {
    alignItems: "center",
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    height: 40,
    justifyContent: "center",
  },
  dayChipActive: {
    backgroundColor: palette.ink,
    borderColor: palette.ink,
  },
  dayChipPressed: {
    opacity: 0.8,
  },
  dayLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  dayLabelActive: {
    color: palette.surface,
  },
  timePicker: {
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
    gap: 16,
    marginTop: 16,
  },
  timeColumn: {
    alignItems: "center",
    gap: 2,
  },
  stepButton: {
    alignItems: "center",
    borderRadius: 14,
    height: 30,
    justifyContent: "center",
    width: 50,
  },
  stepPressed: {
    backgroundColor: palette.amberWash,
  },
  stepButtonDisabled: {
    opacity: 0.25,
  },
  timeValue: {
    color: palette.ink,
    fontSize: 34,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
    letterSpacing: 1,
    lineHeight: 44,
    minWidth: 68,
    textAlign: "center",
  },
  timeUnit: {
    color: palette.faint,
    fontSize: 9,
    fontWeight: "600",
  },
  timeColon: {
    color: palette.faint,
    fontSize: 24,
    fontWeight: "600",
    marginTop: 22,
  },
  preview: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: palette.amberWash,
    borderRadius: 13,
    flexDirection: "row",
    gap: 7,
    marginTop: 16,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  previewPast: {
    backgroundColor: palette.errorSoft,
  },
  previewText: {
    color: palette.amberDeep,
    fontSize: 11,
    fontWeight: "700",
  },
  previewTextPast: {
    color: palette.error,
  },
  webNote: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 2,
  },
  webNoteText: {
    color: palette.muted,
    flex: 1,
    fontSize: 10,
    lineHeight: 17,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  cancelButton: {
    alignItems: "center",
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    height: 50,
    justifyContent: "center",
  },
  cancelLabel: {
    color: palette.inkSoft,
    fontSize: 14,
    fontWeight: "600",
  },
  confirmButton: {
    alignItems: "center",
    backgroundColor: palette.espresso,
    borderRadius: 16,
    flex: 1.3,
    flexDirection: "row",
    gap: 7,
    height: 50,
    justifyContent: "center",
  },
  confirmButtonDisabled: {
    backgroundColor: palette.line,
  },
  confirmLabel: {
    color: palette.surface,
    fontSize: 14,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
