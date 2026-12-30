import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { FONT_SANS, palette } from "@/constants/daymark";
import { formatDueDate, formatReminderShort, formatRepeatRule } from "@/lib/date";
import type { TaskDraft, TaskPriority, TaskRecord, RepeatRule } from "@/lib/task-types";

export type TaskDetailsSheetProps = {
  visible: boolean;
  mode: "create" | "edit";
  initialDraft: TaskDraft;
  task?: TaskRecord | null;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (draft: TaskDraft) => void;
};

const PRIORITIES: { id: TaskPriority; label: string; color: string }[] = [
  { id: "high", label: "高", color: palette.error },
  { id: "medium", label: "中", color: palette.amberDeep },
  { id: "low", label: "低", color: palette.success },
];

const REPEATS: { id: RepeatRule; label: string }[] = [
  { id: null, label: "不重复" },
  { id: "daily", label: "每天" },
  { id: "weekly", label: "每周" },
  { id: "weekdays", label: "工作日" },
  { id: "custom-2", label: "每 2 天" },
  { id: "custom-3", label: "每 3 天" },
];

function addDays(base: Date, days: number) {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  next.setHours(18, 0, 0, 0);
  return next;
}

export function TaskDetailsSheet({
  visible,
  mode,
  initialDraft,
  task,
  isSaving,
  onCancel,
  onSave,
}: TaskDetailsSheetProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<TaskDraft>(initialDraft);
  const [tagInput, setTagInput] = useState("");
  const [subtaskInput, setSubtaskInput] = useState("");

  useEffect(() => {
    if (!visible) return;
    Keyboard.dismiss();
  }, [visible]);

  const canSave = draft.title.trim().length > 0 && !isSaving;
  const dueLabel = draft.dueDate ? formatDueDate(draft.dueDate) : "不设置截止日期";
  const reminderLabel = draft.reminderAt ? formatReminderShort(draft.reminderAt) : "未设置提醒";
  const today = useMemo(() => new Date(), []);

  const addTag = () => {
    const next = tagInput.trim().replace(/^#/, "");
    if (!next || draft.tags.includes(next) || draft.tags.length >= 8) return;
    setDraft((current) => ({ ...current, tags: [...current.tags, next] }));
    setTagInput("");
  };

  const addSubtask = () => {
    const next = subtaskInput.trim();
    if (!next || draft.subtasks.length >= 20) return;
    setDraft((current) => ({ ...current, subtasks: [...current.subtasks, next] }));
    setSubtaskInput("");
  };

  return (
    <Modal animationType="fade" onRequestClose={onCancel} statusBarTranslucent transparent visible={visible}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.overlay}>
        <Pressable accessibilityLabel="关闭任务详情" disabled={isSaving} onPress={onCancel} style={StyleSheet.absoluteFill} />
        <Animated.View entering={SlideInDown.duration(220)} style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) + 14 }]}>
          <View style={styles.grabber} />
          <View style={styles.headerRow}>
            <View style={styles.iconBadge}><Ionicons name="options-outline" size={21} color={palette.amberDeep} /></View>
            <View style={styles.headerCopy}>
              <AppText style={styles.title}>{mode === "create" ? "把这件事说清楚" : "编辑这件小事"}</AppText>
              <AppText style={styles.subtitle}>属性按需填写，不会让清单变复杂。</AppText>
            </View>
            <Pressable accessibilityLabel="关闭任务详情" disabled={isSaving} hitSlop={10} onPress={onCancel} style={styles.closeButton}>
              <Ionicons name="close" size={20} color={palette.muted} />
            </Pressable>
          </View>

          <ScrollView bounces={false} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <AppText style={styles.sectionLabel}>任务名称</AppText>
            <TextInput
              autoFocus={mode === "create"}
              editable={!isSaving}
              maxLength={280}
              onChangeText={(title) => setDraft((current) => ({ ...current, title }))}
              placeholder="写下一件小事…"
              placeholderTextColor={palette.faint}
              style={styles.titleInput}
              value={draft.title}
            />

            <AppText style={styles.sectionLabel}>优先级</AppText>
            <View style={styles.chipRow}>
              {PRIORITIES.map((item) => {
                const active = draft.priority === item.id;
                return (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setDraft((current) => ({ ...current, priority: item.id }))} style={[styles.chip, active && { backgroundColor: item.color, borderColor: item.color }]}>
                    <View style={[styles.priorityDot, { backgroundColor: active ? palette.surface : item.color }]} />
                    <AppText style={[styles.chipLabel, active && styles.chipLabelActive]}>{item.label}优先</AppText>
                  </Pressable>
                );
              })}
            </View>

            <AppText style={styles.sectionLabel}>截止日期</AppText>
            <View style={styles.chipRow}>
              {[{ label: "不设置", date: null }, { label: "今天 18:00", date: addDays(today, 0) }, { label: "明天 18:00", date: addDays(today, 1) }, { label: "7 天后", date: addDays(today, 7) }].map((item) => {
                const active = item.date === null ? !draft.dueDate : Boolean(draft.dueDate && new Date(draft.dueDate).toDateString() === item.date.toDateString());
                return <Pressable key={item.label} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setDraft((current) => ({ ...current, dueDate: item.date }))} style={[styles.chip, active && styles.chipActive]}><AppText style={[styles.chipLabel, active && styles.chipLabelActive]}>{item.label}</AppText></Pressable>;
              })}
            </View>
            <AppText style={styles.helper}>{dueLabel}</AppText>

            <AppText style={styles.sectionLabel}>重复规则</AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
              {REPEATS.map((item) => {
                const active = draft.repeatRule === item.id;
                return <Pressable key={item.label} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setDraft((current) => ({ ...current, repeatRule: item.id }))} style={[styles.chip, active && styles.chipActive]}><AppText style={[styles.chipLabel, active && styles.chipLabelActive]}>{item.label}</AppText></Pressable>;
              })}
            </ScrollView>
            <AppText style={styles.helper}>{formatRepeatRule(draft.repeatRule)}</AppText>

            <AppText style={styles.sectionLabel}>标签</AppText>
            <View style={styles.tagEditor}>
              <View style={styles.tagWrap}>
                {draft.tags.map((tag) => <Pressable key={tag} accessibilityLabel={`移除标签 ${tag}`} onPress={() => setDraft((current) => ({ ...current, tags: current.tags.filter((item) => item !== tag) }))} style={styles.tag}><AppText style={styles.tagText}>#{tag}</AppText><Ionicons name="close" size={12} color={palette.amberDeep} /></Pressable>)}
                <TextInput autoCapitalize="none" editable={!isSaving} onChangeText={setTagInput} onSubmitEditing={addTag} placeholder={draft.tags.length ? "继续添加" : "输入标签后回车"} placeholderTextColor={palette.faint} style={styles.tagInput} value={tagInput} />
              </View>
              <Pressable accessibilityLabel="添加标签" onPress={addTag} style={styles.smallAction}><Ionicons name="add" size={17} color={palette.amberDeep} /></Pressable>
            </View>

            <AppText style={styles.sectionLabel}>备注</AppText>
            <TextInput editable={!isSaving} multiline maxLength={1000} onChangeText={(note) => setDraft((current) => ({ ...current, note }))} placeholder="补充地点、上下文或完成标准…" placeholderTextColor={palette.faint} style={styles.noteInput} textAlignVertical="top" value={draft.note} />

            <View style={styles.sectionTitleRow}><AppText style={styles.sectionLabel}>子任务</AppText><AppText style={styles.counter}>{draft.subtasks.length}/20</AppText></View>
            {draft.subtasks.map((subtask, index) => <View key={`${subtask}-${index}`} style={styles.subtaskRow}><View style={styles.subtaskBullet}><AppText style={styles.subtaskNumber}>{index + 1}</AppText></View><AppText numberOfLines={2} style={styles.subtaskText}>{subtask}</AppText><Pressable accessibilityLabel={`移除子任务 ${subtask}`} onPress={() => setDraft((current) => ({ ...current, subtasks: current.subtasks.filter((_, itemIndex) => itemIndex !== index) }))} style={styles.removeSubtask}><Ionicons name="close" size={16} color={palette.muted} /></Pressable></View>)}
            <View style={styles.addSubtaskRow}><TextInput editable={!isSaving} onChangeText={setSubtaskInput} onSubmitEditing={addSubtask} placeholder="拆解下一步…" placeholderTextColor={palette.faint} style={styles.subtaskInput} value={subtaskInput} /><Pressable accessibilityLabel="添加子任务" disabled={!subtaskInput.trim()} onPress={addSubtask} style={[styles.addSubtaskButton, !subtaskInput.trim() && styles.disabledButton]}><Ionicons name="add" size={18} color={palette.surface} /></Pressable></View>

            <View style={styles.reminderLine}><Ionicons name="alarm-outline" size={14} color={palette.muted} /><AppText style={styles.reminderText}>{reminderLabel} · 提醒仍可在输入卡单独调整</AppText></View>

            <View style={styles.actions}>
              <Pressable accessibilityRole="button" disabled={isSaving} onPress={onCancel} style={styles.cancelButton}><AppText style={styles.cancelLabel}>先不保存</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSave, busy: isSaving }} disabled={!canSave} onPress={() => onSave(draft)} style={[styles.saveButton, !canSave && styles.disabledButton]}>
                {isSaving ? <Ionicons name="ellipsis-horizontal" size={18} color={palette.surface} /> : <Ionicons name="checkmark" size={17} color={palette.surface} />}
                <AppText style={styles.saveLabel}>{isSaving ? "保存中" : mode === "create" ? "记下这件事" : "保存修改"}</AppText>
              </Pressable>
            </View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: "rgba(36, 30, 24, 0.45)", flex: 1, justifyContent: "flex-end" },
  sheet: { alignSelf: "center", backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: "94%", maxWidth: 560, paddingHorizontal: 22, paddingTop: 10, width: "100%" },
  content: { paddingBottom: 2 },
  grabber: { alignSelf: "center", backgroundColor: palette.line, borderRadius: 2, height: 4, marginBottom: 16, width: 38 },
  headerRow: { alignItems: "center", flexDirection: "row", gap: 11, marginBottom: 17 },
  iconBadge: { alignItems: "center", backgroundColor: palette.amberSoft, borderRadius: 16, height: 46, justifyContent: "center", width: 46 },
  headerCopy: { flex: 1 },
  title: { color: palette.ink, fontSize: 21, fontWeight: "700", lineHeight: 29 },
  subtitle: { color: palette.muted, fontSize: 10, lineHeight: 17, marginTop: 2 },
  closeButton: { alignItems: "center", borderRadius: 18, height: 36, justifyContent: "center", width: 36 },
  sectionLabel: { color: palette.inkSoft, fontSize: 12, fontWeight: "700", marginBottom: 8, marginTop: 16 },
  titleInput: { backgroundColor: palette.surfaceWarm, borderColor: palette.lineSoft, borderRadius: 13, borderWidth: 1, color: palette.ink, fontFamily: FONT_SANS, fontSize: 15, minHeight: 46, paddingHorizontal: 13, paddingVertical: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  horizontalChips: { gap: 8, paddingRight: 8 },
  chip: { alignItems: "center", borderColor: palette.line, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 5, minHeight: 38, paddingHorizontal: 11 },
  chipActive: { backgroundColor: palette.ink, borderColor: palette.ink },
  priorityDot: { borderRadius: 4, height: 8, width: 8 },
  chipLabel: { color: palette.muted, fontSize: 11, fontWeight: "600" },
  chipLabelActive: { color: palette.surface },
  helper: { color: palette.faint, fontSize: 10, marginTop: 6 },
  tagEditor: { alignItems: "center", backgroundColor: palette.surfaceWarm, borderColor: palette.lineSoft, borderRadius: 13, borderWidth: 1, flexDirection: "row", minHeight: 48, paddingLeft: 9, paddingRight: 6 },
  tagWrap: { alignItems: "center", flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6, paddingVertical: 6 },
  tag: { alignItems: "center", backgroundColor: palette.amberWash, borderRadius: 9, flexDirection: "row", gap: 3, minHeight: 26, paddingHorizontal: 8 },
  tagText: { color: palette.amberDeep, fontSize: 10, fontWeight: "700" },
  tagInput: { color: palette.ink, flex: 1, fontFamily: FONT_SANS, fontSize: 11, minWidth: 90, paddingHorizontal: 3, paddingVertical: 4 },
  smallAction: { alignItems: "center", borderRadius: 12, height: 36, justifyContent: "center", width: 36 },
  noteInput: { backgroundColor: palette.surfaceWarm, borderColor: palette.lineSoft, borderRadius: 13, borderWidth: 1, color: palette.ink, fontFamily: FONT_SANS, fontSize: 12, minHeight: 78, paddingHorizontal: 13, paddingTop: 11 },
  sectionTitleRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  counter: { color: palette.faint, fontSize: 10, marginTop: 16 },
  subtaskRow: { alignItems: "center", borderBottomColor: palette.lineSoft, borderBottomWidth: 1, flexDirection: "row", gap: 9, minHeight: 42 },
  subtaskBullet: { alignItems: "center", backgroundColor: palette.amberWash, borderRadius: 10, height: 22, justifyContent: "center", width: 22 },
  subtaskNumber: { color: palette.amberDeep, fontSize: 10, fontWeight: "700" },
  subtaskText: { color: palette.inkSoft, flex: 1, fontSize: 12, lineHeight: 18 },
  removeSubtask: { alignItems: "center", height: 36, justifyContent: "center", width: 36 },
  addSubtaskRow: { alignItems: "center", backgroundColor: palette.surfaceWarm, borderColor: palette.lineSoft, borderRadius: 13, borderWidth: 1, flexDirection: "row", marginTop: 9, minHeight: 44, paddingLeft: 11, paddingRight: 5 },
  subtaskInput: { color: palette.ink, flex: 1, fontFamily: FONT_SANS, fontSize: 12, paddingVertical: 8 },
  addSubtaskButton: { alignItems: "center", backgroundColor: palette.espresso, borderRadius: 11, height: 34, justifyContent: "center", width: 34 },
  disabledButton: { backgroundColor: palette.line, opacity: 0.8 },
  reminderLine: { alignItems: "center", flexDirection: "row", gap: 6, marginTop: 18 },
  reminderText: { color: palette.faint, flex: 1, fontSize: 10 },
  actions: { flexDirection: "row", gap: 10, marginTop: 20 },
  cancelButton: { alignItems: "center", borderColor: palette.line, borderRadius: 16, borderWidth: 1, flex: 1, height: 50, justifyContent: "center" },
  cancelLabel: { color: palette.inkSoft, fontSize: 13, fontWeight: "600" },
  saveButton: { alignItems: "center", backgroundColor: palette.espresso, borderRadius: 16, flex: 1.35, flexDirection: "row", gap: 7, height: 50, justifyContent: "center" },
  saveLabel: { color: palette.surface, fontSize: 13, fontWeight: "700" },
});
