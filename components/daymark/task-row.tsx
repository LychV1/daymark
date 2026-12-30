import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Animated as RNAnimated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useCallback, useMemo, useState } from "react";
import Animated, { FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";

import { AppText } from "@/components/ui/app-text";
import { palette, paperShadow } from "@/constants/daymark";
import { formatDueDate, formatReminderShort, formatRepeatRule, formatTaskTime } from "@/lib/date";
import type { TaskPriority, TaskRecord, SubtaskRecord } from "@/lib/task-types";

export type TaskRowProps = {
  task: TaskRecord;
  busy: boolean;
  onToggle: (task: TaskRecord) => void;
  onRequestDelete: (task: TaskRecord) => void;
  onEdit: (task: TaskRecord) => void;
  onToggleSubtask: (task: TaskRecord, subtask: SubtaskRecord) => void;
  onDefer: (task: TaskRecord) => void;
};

const priorityMeta: Record<TaskPriority, { label: string; color: string }> = {
  high: { label: "高优先", color: palette.error },
  medium: { label: "中优先", color: palette.amberDeep },
  low: { label: "低优先", color: palette.success },
};

export function TaskRow({ task, busy, onToggle, onRequestDelete, onEdit, onToggleSubtask, onDefer }: TaskRowProps) {
  const completed = task.completed;
  const webPreview = Platform.OS === "web";
  const [translateX] = useState(() => new RNAnimated.Value(0));
  const priority = priorityMeta[task.priority];
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const dueText = dueDate ? formatDueDate(dueDate) : "";
  const duePast = dueText.startsWith("已逾期") && !completed;
  const doneSubtasks = task.subtasks.filter((subtask) => subtask.completed).length;
  const rowAccessibilityLabel = `${completed ? "已完成" : "标记为已完成"}：${task.title}`;

  const resetSwipe = useCallback(() => RNAnimated.spring(translateX, { toValue: 0, useNativeDriver: true, bounciness: 5 }).start(), [translateX]);
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => !busy && Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderMove: (_, gesture) => { translateX.setValue(gesture.dx); },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx < -76) onRequestDelete(task);
      else if (gesture.dx > 76) {
        if (completed) onDefer(task);
        else onToggle(task);
      }
      resetSwipe();
    },
    onPanResponderTerminate: resetSwipe,
  }), [busy, completed, onDefer, onRequestDelete, onToggle, resetSwipe, task, translateX]);

  const content = (
    <>
      <View style={[styles.checkButton, completed && styles.checkButtonCompleted]}>
        {busy && !completed ? <ActivityIndicator color={palette.amberDeep} size={12} /> : completed ? <Ionicons name="checkmark" size={17} color={palette.surface} /> : <View style={styles.checkDot} />}
      </View>
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <AppText numberOfLines={4} style={[styles.title, completed && styles.titleCompleted]}>{task.title}</AppText>
          <View style={[styles.priorityBadge, { borderColor: priority.color }]}><View style={[styles.priorityDot, { backgroundColor: priority.color }]} /><AppText style={[styles.priorityText, { color: priority.color }]}>{priority.label}</AppText></View>
        </View>
        <View style={styles.metaRow}><AppText style={[styles.status, completed && styles.statusCompleted]}>{completed ? "已完成" : "进行中"}</AppText><View style={styles.metaDot} /><AppText style={styles.time}>{formatTaskTime(task.createdAt)}</AppText></View>
        {dueDate ? <View style={styles.metaRow}><Ionicons name={duePast ? "alert-circle-outline" : "calendar-outline"} size={12} color={duePast ? palette.error : palette.amberDeep} /><AppText style={[styles.dueText, duePast && styles.duePast]}>{dueText}</AppText>{task.repeatRule ? <AppText style={styles.repeatText}>· {formatRepeatRule(task.repeatRule)}</AppText> : null}</View> : task.repeatRule ? <View style={styles.metaRow}><Ionicons name="repeat-outline" size={12} color={palette.muted} /><AppText style={styles.repeatText}>{formatRepeatRule(task.repeatRule)}</AppText></View> : null}
        {task.subtasks.length > 0 ? <View style={styles.metaRow}><Ionicons name="list-outline" size={12} color={palette.muted} /><AppText style={styles.subtaskProgress}>{doneSubtasks}/{task.subtasks.length} 个子任务</AppText></View> : null}
        {task.note ? <AppText numberOfLines={1} style={styles.note}>{task.note}</AppText> : null}
        {task.tags.length > 0 ? <View style={styles.tagRow}>{task.tags.slice(0, 3).map((tag) => <View key={tag} style={styles.tag}><AppText style={styles.tagText}>#{tag}</AppText></View>)}</View> : null}
        {task.reminderAt ? <View style={styles.reminderMeta}><Ionicons name={completed || webPreview ? "notifications-off-outline" : "notifications-outline"} size={12} color={completed || webPreview ? palette.faint : palette.amberDeep} /><AppText style={[styles.reminderText, (completed || webPreview) && styles.reminderTextMuted]}>{completed ? "提醒已暂停" : webPreview ? "仅手机端提醒" : formatReminderShort(new Date(task.reminderAt))}</AppText></View> : null}
        {task.subtasks.length > 0 && !completed ? <View style={styles.subtaskList}>{task.subtasks.slice(0, 3).map((subtask) => <Pressable key={subtask.id} accessibilityRole="checkbox" accessibilityState={{ checked: subtask.completed }} onPress={() => onToggleSubtask(task, subtask)} style={styles.subtaskLine}><View style={[styles.subtaskCheck, subtask.completed && styles.subtaskCheckDone]}>{subtask.completed ? <Ionicons name="checkmark" size={10} color={palette.surface} /> : null}</View><AppText numberOfLines={1} style={[styles.subtaskLabel, subtask.completed && styles.subtaskLabelDone]}>{subtask.title}</AppText></Pressable>)}</View> : null}
      </View>
    </>
  );

  return (
    <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOut.duration(130)} layout={LinearTransition.duration(180)} style={[styles.cardWrap, completed && styles.cardWrapCompleted]} {...panResponder.panHandlers}>
      <View style={styles.swipeHint} pointerEvents="none"><Ionicons name="trash-outline" size={18} color={palette.error} /><AppText style={styles.swipeHintText}>删除</AppText></View>
      <View style={[styles.swipeHint, styles.swipeHintRight]} pointerEvents="none"><Ionicons name={completed ? "time-outline" : "checkmark-circle-outline"} size={18} color={palette.success} /><AppText style={styles.swipeHintText}>{completed ? "延期" : "完成"}</AppText></View>
      <RNAnimated.View style={{ transform: [{ translateX }] }}>
        <View style={[styles.card, completed && styles.cardCompleted]}>
          {completed ? <View accessible accessibilityLabel={rowAccessibilityLabel} style={styles.toggleArea}>{content}</View> : <Pressable accessibilityLabel={rowAccessibilityLabel} accessibilityRole="checkbox" accessibilityState={{ checked: false, disabled: busy }} disabled={busy} onLongPress={() => onEdit(task)} onPress={() => onToggle(task)} style={({ pressed }) => [styles.toggleArea, pressed && styles.togglePressed]}>{content}</Pressable>}
          <View style={styles.actions}>
            {completed ? <Pressable accessibilityLabel={`撤销完成：${task.title}`} accessibilityRole="button" accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={() => onToggle(task)} style={({ pressed }) => [styles.undoButton, pressed && styles.undoButtonPressed, busy && styles.undoButtonDisabled]}>{busy ? <ActivityIndicator color={palette.amberDeep} size={12} /> : <Ionicons name="arrow-undo-outline" size={14} color={palette.amberDeep} />}<AppText style={styles.undoLabel}>撤销</AppText></Pressable> : <Pressable accessibilityLabel={`编辑任务：${task.title}`} accessibilityRole="button" disabled={busy} onPress={() => onEdit(task)} style={styles.editButton}><Ionicons name="ellipsis-horizontal" size={18} color={palette.muted} /></Pressable>}
            <Pressable accessibilityLabel={`删除任务：${task.title}`} accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} hitSlop={2} onPress={() => onRequestDelete(task)} style={({ pressed }) => [styles.deleteButton, pressed && styles.deleteButtonPressed, busy && styles.deleteButtonDisabled]}><Ionicons name="trash-outline" size={18} color={palette.faint} /></Pressable>
          </View>
        </View>
      </RNAnimated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cardWrap: { marginBottom: 10, overflow: "visible", position: "relative" },
  cardWrapCompleted: { opacity: 0.98 },
  swipeHint: { alignItems: "flex-start", bottom: 0, justifyContent: "center", left: 0, position: "absolute", top: 0, width: 82 },
  swipeHintRight: { alignItems: "flex-end", left: "auto", right: 0 },
  swipeHintText: { color: palette.muted, fontSize: 9, marginTop: 3 },
  card: { alignItems: "center", backgroundColor: palette.surface, borderColor: palette.line, borderRadius: 18, borderWidth: 1, flexDirection: "row", minHeight: 76, paddingLeft: 13, paddingRight: 7, paddingVertical: 12, ...paperShadow, shadowOpacity: 0.045, shadowRadius: 12 },
  cardCompleted: { backgroundColor: palette.surfaceWarm, borderColor: "#F2E4CE", shadowOpacity: 0 },
  toggleArea: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12, paddingVertical: 3 },
  togglePressed: { opacity: 0.72 },
  checkButton: { alignItems: "center", borderColor: palette.amberDeep, borderRadius: 16, borderWidth: 1.5, height: 31, justifyContent: "center", width: 31 },
  checkButtonCompleted: { backgroundColor: palette.amberDeep, borderColor: palette.amberDeep },
  checkDot: { backgroundColor: palette.amberDeep, borderRadius: 3, height: 5, opacity: 0.8, width: 5 },
  copy: { flex: 1, gap: 5 },
  titleRow: { alignItems: "flex-start", flexDirection: "row", gap: 7 },
  title: { color: palette.ink, flex: 1, fontSize: 15, fontWeight: "600", lineHeight: 22 },
  titleCompleted: { color: palette.muted, textDecorationColor: palette.faint, textDecorationLine: "line-through" },
  priorityBadge: { alignItems: "center", borderRadius: 8, borderWidth: 1, flexDirection: "row", gap: 3, marginTop: 2, paddingHorizontal: 5, paddingVertical: 3 },
  priorityDot: { borderRadius: 3, height: 5, width: 5 },
  priorityText: { fontSize: 8, fontWeight: "700" },
  metaRow: { alignItems: "center", flexDirection: "row", gap: 5 },
  status: { color: palette.amberDeep, fontSize: 10, fontWeight: "600", letterSpacing: 0.3 },
  statusCompleted: { color: palette.success },
  metaDot: { backgroundColor: palette.faint, borderRadius: 1.5, height: 3, opacity: 0.65, width: 3 },
  time: { color: palette.faint, fontSize: 10, fontWeight: "500" },
  dueText: { color: palette.amberDeep, fontSize: 10, fontWeight: "600" },
  duePast: { color: palette.error },
  repeatText: { color: palette.muted, fontSize: 10 },
  subtaskProgress: { color: palette.muted, fontSize: 10 },
  note: { color: palette.muted, fontSize: 10, lineHeight: 16 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  tag: { backgroundColor: palette.amberWash, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 3 },
  tagText: { color: palette.amberDeep, fontSize: 9, fontWeight: "700" },
  reminderMeta: { alignItems: "center", flexDirection: "row", gap: 5, marginTop: 1 },
  reminderText: { color: palette.amberDeep, fontSize: 10, fontWeight: "600" },
  reminderTextMuted: { color: palette.faint, fontWeight: "500" },
  subtaskList: { borderTopColor: palette.lineSoft, borderTopWidth: 1, gap: 4, marginTop: 3, paddingTop: 5 },
  subtaskLine: { alignItems: "center", flexDirection: "row", gap: 6, minHeight: 23 },
  subtaskCheck: { alignItems: "center", borderColor: palette.line, borderRadius: 5, borderWidth: 1, height: 15, justifyContent: "center", width: 15 },
  subtaskCheckDone: { backgroundColor: palette.success, borderColor: palette.success },
  subtaskLabel: { color: palette.inkSoft, flex: 1, fontSize: 10 },
  subtaskLabelDone: { color: palette.faint, textDecorationLine: "line-through" },
  actions: { alignItems: "center", flexDirection: "row", flexShrink: 0, gap: 4, marginLeft: 5 },
  editButton: { alignItems: "center", borderRadius: 19, height: 38, justifyContent: "center", width: 38 },
  undoButton: { alignItems: "center", backgroundColor: palette.amberWash, borderColor: palette.amberSoft, borderRadius: 11, borderWidth: 1, flexDirection: "row", gap: 5, justifyContent: "center", minHeight: 44, minWidth: 58, paddingHorizontal: 10 },
  undoButtonPressed: { backgroundColor: palette.amberSoft },
  undoButtonDisabled: { opacity: 0.55 },
  undoLabel: { color: palette.amberDeep, fontSize: 11, fontWeight: "700" },
  deleteButton: { alignItems: "center", borderRadius: 22, flexShrink: 0, height: 44, justifyContent: "center", width: 44 },
  deleteButtonPressed: { backgroundColor: palette.paperDeep },
  deleteButtonDisabled: { opacity: 0.35 },
});
