import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AdvancedFilterBar, type AdvancedFilter } from "@/components/daymark/advanced-filter-bar";
import { AddTaskCard } from "@/components/daymark/add-task-card";
import { BrandMark, BrandWordmark } from "@/components/daymark/brand-mark";
import { DeleteTaskSheet } from "@/components/daymark/delete-task-sheet";
import { EmptyState } from "@/components/daymark/empty-state";
import { FilterBar, type TaskFilter } from "@/components/daymark/filter-bar";
import { InlineNotice } from "@/components/daymark/inline-notice";
import { ProgressCard } from "@/components/daymark/progress-card";
import { ReminderSheet } from "@/components/daymark/reminder-sheet";
import { Snackbar } from "@/components/daymark/snackbar";
import { TaskDetailsSheet } from "@/components/daymark/task-details-sheet";
import { TaskRow } from "@/components/daymark/task-row";
import { AppText } from "@/components/ui/app-text";
import { getDaymarkPalette, palette, paperShadow } from "@/constants/daymark";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useInstallationId } from "@/hooks/use-installation-id";
import { formatHeaderDate, formatReminderShort } from "@/lib/date";
import { tapFeedback } from "@/lib/haptics";
import { cancelTaskReminder, getReminderDiagnostics, requestReminderPermission, scheduleTaskReminder, syncTaskReminders, type ReminderDiagnostics } from "@/lib/reminders";
import type { SubtaskRecord, TaskDraft, TaskRecord } from "@/lib/task-types";
import { trpc } from "@/lib/trpc";

function AppBootstrap() {
  return <View style={styles.root}><View pointerEvents="none" style={styles.orb} /><SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}><View style={styles.bootstrapInner}><BrandMark size={54} /><AppText style={styles.bootstrapWordmark}>DAYMARK</AppText><AppText style={styles.bootstrapTagline}>把今天，轻轻安放。</AppText><ActivityIndicator color={palette.amber} size="small" style={styles.bootstrapSpinner} /><AppText style={styles.bootstrapStatus}>正在翻开你的清单…</AppText></View></SafeAreaView></View>;
}

type PermissionRequestState = "granted" | "denied" | "timeout";
function requestReminderPermissionWithTimeout(): Promise<PermissionRequestState> {
  return Promise.race([
    requestReminderPermission().then((granted) => granted ? "granted" as const : "denied" as const),
    new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 30_000)),
  ]);
}

function emptyDraft(title = ""): TaskDraft {
  return { title, reminderAt: null, dueDate: null, priority: "medium", tags: [], note: "", repeatRule: null, subtasks: [] };
}

function draftFromTask(task: TaskRecord): TaskDraft {
  return { title: task.title, reminderAt: task.reminderAt ? new Date(task.reminderAt) : null, dueDate: task.dueDate ? new Date(task.dueDate) : null, priority: task.priority, tags: [...task.tags], note: task.note ?? "", repeatRule: task.repeatRule, subtasks: task.subtasks.map((subtask) => subtask.title) };
}

export default function HomeScreen() {
  const installationId = useInstallationId();
  if (!installationId) return <AppBootstrap />;
  return <TaskScreen installationId={installationId} />;
}

function SectionHeading({ label, count, done = false }: { label: string; count: number; done?: boolean }) {
  return <View style={styles.sectionHeading}><AppText style={styles.sectionLabel}>{label}</AppText><View style={[styles.countBadge, done && styles.countBadgeDone]}><AppText style={[styles.countText, done && styles.countTextDone]}>{count}</AppText></View><View style={styles.sectionRule} /></View>;
}

function TaskScreen({ installationId }: { installationId: string }) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const colors = getDaymarkPalette(scheme);
  const utils = trpc.useUtils();
  const inputRef = useRef<TextInput>(null);
  const addFlowRef = useRef(false);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState<TaskFilter>("active");
  const [advancedFilter, setAdvancedFilter] = useState<AdvancedFilter>({ priority: "all", tag: null, due: "all" });
  const [draftReminderAt, setDraftReminderAt] = useState<Date | null>(null);
  const [isReminderSheetOpen, setIsReminderSheetOpen] = useState(false);
  const [reminderNow, setReminderNow] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionInfo, setActionInfo] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskRecord | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsMode, setDetailsMode] = useState<"create" | "edit">("create");
  const [detailsTask, setDetailsTask] = useState<TaskRecord | null>(null);
  const [detailsDraft, setDetailsDraft] = useState<TaskDraft>(() => emptyDraft());
  const [snackbar, setSnackbar] = useState<{ message: string; onAction?: () => void } | null>(null);
  const [diagnostics, setDiagnostics] = useState<ReminderDiagnostics | null>(null);
  const [isSyncingReminders, setIsSyncingReminders] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const queryInput = useMemo(() => ({ installationId }), [installationId]);
  const todayLabel = useMemo(() => formatHeaderDate(), []);
  const listQuery = trpc.tasks.list.useQuery(queryInput, { staleTime: 20_000 });
  const addMutation = trpc.tasks.create.useMutation();
  const updateMutation = trpc.tasks.update.useMutation();
  const toggleMutation = trpc.tasks.setCompleted.useMutation();
  const removeMutation = trpc.tasks.remove.useMutation();
  const subtaskMutation = trpc.tasks.toggleSubtask.useMutation();

  const tasks = useMemo(() => (listQuery.data ?? []) as TaskRecord[], [listQuery.data]);
  const tags = useMemo(() => [...new Set(tasks.flatMap((task) => task.tags))].sort(), [tasks]);
  const matchesAdvancedFilter = useCallback((task: TaskRecord) => {
    if (advancedFilter.priority !== "all" && task.priority !== advancedFilter.priority) return false;
    if (advancedFilter.tag && !task.tags.includes(advancedFilter.tag)) return false;
    if (advancedFilter.due !== "all") {
      if (!task.dueDate) return false;
      const timestamp = new Date(task.dueDate).getTime() - Date.now();
      if (advancedFilter.due === "overdue" && timestamp >= 0) return false;
      if (advancedFilter.due === "soon" && (timestamp < 0 || timestamp > 24 * 60 * 60 * 1000)) return false;
    }
    return true;
  }, [advancedFilter]);
  const filteredTasks = useMemo(() => tasks.filter(matchesAdvancedFilter), [matchesAdvancedFilter, tasks]);
  const activeTasks = useMemo(() => filteredTasks.filter((task) => !task.completed), [filteredTasks]);
  const completedTasks = useMemo(() => filteredTasks.filter((task) => task.completed).sort((left, right) => new Date(right.completedAt ?? right.createdAt).getTime() - new Date(left.completedAt ?? left.createdAt).getTime()), [filteredTasks]);
  const counts = useMemo(() => ({ all: tasks.length, active: tasks.filter((task) => !task.completed).length, completed: tasks.filter((task) => task.completed).length }), [tasks]);

  const syncReminders = useCallback(() => {
    if (Platform.OS !== "web" && listQuery.data) void syncTaskReminders(listQuery.data as TaskRecord[]);
  }, [listQuery.data]);
  useEffect(() => { syncReminders(); }, [syncReminders]);
  useEffect(() => {
    if (Platform.OS === "web") return;
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") syncReminders(); });
    return () => subscription.remove();
  }, [syncReminders]);

  useEffect(() => {
    let cancelled = false;
    void getReminderDiagnostics(tasks).then((result) => {
      if (!cancelled) setDiagnostics(result);
    });
    return () => { cancelled = true; };
  }, [tasks]);

  const handleResyncReminders = useCallback(async () => {
    if (isSyncingReminders) return;
    setIsSyncingReminders(true);
    setActionError(null);
    setActionInfo(null);
    try {
      if (Platform.OS !== "web") await syncTaskReminders(tasks);
      setDiagnostics(await getReminderDiagnostics(tasks));
      setActionInfo(Platform.OS === "web" ? "Web 预览不支持系统通知，提醒需在手机端生效。" : "提醒已重新同步。");
    } catch {
      setActionError("提醒同步没有完成，请再试一次。");
    } finally {
      setIsSyncingReminders(false);
    }
  }, [isSyncingReminders, tasks]);

  const handleExportBackup = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    setActionError(null);
    setActionInfo(null);
    try {
      const payload = {
        app: "Daymark",
        version: "1.0.1",
        exportedAt: new Date().toISOString(),
        tasks: tasks.map((task) => ({
          id: task.id,
          title: task.title,
          completed: task.completed,
          createdAt: task.createdAt,
          completedAt: task.completedAt,
          reminderAt: task.reminderAt,
          dueDate: task.dueDate,
          priority: task.priority,
          tags: task.tags,
          note: task.note,
          repeatRule: task.repeatRule,
          sortOrder: task.sortOrder,
          subtasks: task.subtasks.map((subtask) => ({ id: subtask.id, title: subtask.title, completed: subtask.completed, sortOrder: subtask.sortOrder })),
        })),
      };
      const json = JSON.stringify(payload, null, 2);
      if (Platform.OS === "web") {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `daymark-backup-${new Date().toISOString().slice(0, 10)}.json`;
        anchor.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ message: json, title: "Daymark 备份" });
      }
      setActionInfo("备份已导出，记得保存好这个文件。");
    } catch {
      setActionError("导出没有成功，请再试一次。");
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, tasks]);

  const reportReminderIssue = useCallback((result: Awaited<ReturnType<typeof scheduleTaskReminder>>) => {
    if (result === "blocked") setActionInfo("提醒没有开启：系统通知已关闭，任务仍会保留。");
    else if (result === "past") setActionInfo("提醒时间已经过去，没有安排新的通知。");
    else if (result === "permission-denied") setActionInfo("提醒没有开启：系统通知权限未启用，任务仍会保留。");
    else if (result === "failed") setActionError("提醒暂时没有排上，请稍后再试一次。");
  }, []);
  const queueTaskReminder = useCallback((task: TaskRecord) => {
    if (task.reminderAt && new Date(task.reminderAt).getTime() > Date.now() && !task.completed) void scheduleTaskReminder(task).then(reportReminderIssue);
  }, [reportReminderIssue]);

  const initialLoadFailed = listQuery.isError && listQuery.data === undefined;
  const isInitialLoading = listQuery.isLoading;
  const isFilterEmpty = !isInitialLoading && !initialLoadFailed && filteredTasks.length > 0 && ((filter === "active" && activeTasks.length === 0) || (filter === "completed" && completedTasks.length === 0));
  const showFirstRunEmpty = !isInitialLoading && !initialLoadFailed && tasks.length === 0;

  const openDetailsForCreate = useCallback(() => {
    setDetailsMode("create");
    setDetailsTask(null);
    setDetailsDraft({ ...emptyDraft(draft), reminderAt: draftReminderAt });
    setDetailsOpen(true);
  }, [draft, draftReminderAt]);
  const openDetailsForEdit = useCallback((task: TaskRecord) => {
    setDetailsMode("edit");
    setDetailsTask(task);
    setDetailsDraft(draftFromTask(task));
    setDetailsOpen(true);
  }, []);

  const handleReminderConfirm = useCallback((date: Date) => { setDraftReminderAt(date); setIsReminderSheetOpen(false); setActionError(null); setActionInfo(null); }, []);
  const openReminderSheet = useCallback(() => { setReminderNow(Date.now()); setActionError(null); setActionInfo(null); setIsReminderSheetOpen(true); }, []);
  const handleClearReminder = useCallback(() => { setDraftReminderAt(null); setActionInfo(null); }, []);
  const handleSkipReminder = useCallback(() => { setDraftReminderAt(null); setIsReminderSheetOpen(false); setActionInfo(null); }, []);

  const persistCreate = useCallback(async (input: TaskDraft, closeDetails = false) => {
    if (addFlowRef.current || addMutation.isPending) return;
    addFlowRef.current = true;
    let reminderAt = input.reminderAt;
    setActionError(null);
    setActionInfo(null);
    if (reminderAt && Platform.OS !== "web") {
      const permission = await requestReminderPermissionWithTimeout();
      if (permission !== "granted") {
        reminderAt = null;
        setActionInfo(permission === "timeout" ? "通知权限确认超时，任务会先保存，但没有设置提醒。" : "通知权限未开启，任务仍会保存，但这次没有设置提醒。");
      }
    }
    if (reminderAt && reminderAt.getTime() <= Date.now()) { reminderAt = null; setActionInfo("提醒时间已经过去，任务仍会保存，但没有设置提醒。"); }
    const payload = { installationId, title: input.title.trim(), reminderAt, dueDate: input.dueDate, priority: input.priority, tags: input.tags, note: input.note || null, repeatRule: input.repeatRule, subtasks: input.subtasks };
    addMutation.mutate(payload, {
      onSuccess: (created) => {
        utils.tasks.list.setData(queryInput, (current) => [created as never, ...(current ?? []).filter((task) => task.id !== created.id)]);
        setDraft(""); setDraftReminderAt(null); setFilter("active");
        if (Platform.OS === "web" && reminderAt) setActionInfo("任务已保存。Web 预览不会发送系统通知；在手机端创建的任务会按时提醒。");
        else if (created.reminderAt) void scheduleTaskReminder(created as TaskRecord).then(reportReminderIssue);
        if (closeDetails) setDetailsOpen(false);
        tapFeedback("success");
        inputRef.current?.focus();
      },
      onError: () => { setActionError("没有记下来。请检查网络后再试一次。 "); tapFeedback("warning"); },
      onSettled: () => { addFlowRef.current = false; void utils.tasks.list.invalidate(queryInput); },
    });
  }, [addMutation, installationId, queryInput, reportReminderIssue, utils]);

  const handleAdd = useCallback(() => {
    const title = draft.trim();
    if (!title) return;
    void persistCreate({ ...emptyDraft(title), reminderAt: draftReminderAt });
  }, [draft, draftReminderAt, persistCreate]);

  const handleDetailsSave = useCallback(async (nextDraft: TaskDraft) => {
    if (detailsMode === "create") { await persistCreate(nextDraft, true); return; }
    if (!detailsTask || updateMutation.isPending) return;
    let reminderAt = nextDraft.reminderAt;
    if (reminderAt && Platform.OS !== "web") {
      const permission = await requestReminderPermissionWithTimeout();
      if (permission !== "granted") { reminderAt = null; setActionInfo("通知权限未开启，修改仍会保存，但这次没有设置提醒。"); }
    }
    updateMutation.mutate({ installationId, id: detailsTask.id, title: nextDraft.title.trim(), reminderAt, dueDate: nextDraft.dueDate, priority: nextDraft.priority, tags: nextDraft.tags, note: nextDraft.note || null, repeatRule: nextDraft.repeatRule, subtasks: nextDraft.subtasks }, {
      onSuccess: (updated) => { utils.tasks.list.setData(queryInput, (current) => current?.map((task) => task.id === updated.id ? updated as never : task)); setDetailsOpen(false); setActionInfo("任务属性已更新。"); if (updated.completed || !updated.reminderAt) void cancelTaskReminder(updated.id); else void scheduleTaskReminder(updated as TaskRecord).then(reportReminderIssue); },
      onError: () => setActionError("修改没有保存成功，请稍后再试一次。"),
      onSettled: () => void utils.tasks.list.invalidate(queryInput),
    });
  }, [detailsMode, detailsTask, installationId, queryInput, reportReminderIssue, persistCreate, updateMutation, utils]);

  const setPending = useCallback((id: string, value: boolean) => setPendingIds((current) => { const next = new Set(current); if (value) next.add(id); else next.delete(id); return next; }), []);
  const handleToggle = useCallback((task: TaskRecord, showUndo = true) => {
    if (pendingIds.has(task.id)) return;
    const nextCompleted = !task.completed;
    setPending(task.id, true); setActionError(null); setActionInfo(null);
    if (nextCompleted) void cancelTaskReminder(task.id);
    utils.tasks.list.setData(queryInput, (current) => current?.map((item) => item.id === task.id ? { ...item, completed: nextCompleted, completedAt: nextCompleted ? new Date() : null } as never : item));
    toggleMutation.mutate({ installationId, id: task.id, completed: nextCompleted }, {
      onSuccess: (updated) => {
        utils.tasks.list.setData(queryInput, (current) => current?.map((item) => item.id === updated.id ? updated as never : item));
        if (!nextCompleted) queueTaskReminder(updated as TaskRecord);
        if (showUndo) setSnackbar({ message: nextCompleted ? "任务已完成" : "已恢复为待办", onAction: () => {
          const restored = updated as TaskRecord;
          setSnackbar(null);
          toggleMutation.mutate({ installationId, id: restored.id, completed: !restored.completed }, {
            onSuccess: (undoUpdated) => {
              utils.tasks.list.setData(queryInput, (current) => current?.map((item) => item.id === undoUpdated.id ? undoUpdated as never : item));
              if (!undoUpdated.completed) queueTaskReminder(undoUpdated as TaskRecord);
              setActionInfo("已撤销刚才的状态变化");
              void utils.tasks.list.invalidate(queryInput);
            },
            onError: () => setActionError("撤销没有保存成功，请再试一次。"),
          });
        } });
        tapFeedback(nextCompleted ? "success" : "light");
      },
      onError: () => { utils.tasks.list.setData(queryInput, (current) => current?.map((item) => item.id === task.id ? task as never : item)); setActionError("状态没有保存成功，任务已恢复原样。请再试一次。"); if (!task.completed) queueTaskReminder(task); tapFeedback("warning"); },
      onSettled: () => { setPending(task.id, false); void utils.tasks.list.invalidate(queryInput); },
    });
  }, [installationId, pendingIds, queryInput, queueTaskReminder, setPending, toggleMutation, utils]);

  const handleDefer = useCallback((task: TaskRecord) => {
    const nextDue = new Date(Date.now() + 24 * 60 * 60 * 1000); nextDue.setHours(18, 0, 0, 0);
    updateMutation.mutate({ installationId, id: task.id, dueDate: nextDue }, { onSuccess: (updated) => { utils.tasks.list.setData(queryInput, (current) => current?.map((item) => item.id === updated.id ? updated as never : item)); setSnackbar({ message: "已延期到明天 18:00" }); }, onError: () => setActionError("延期没有保存成功，请稍后再试一次。"), onSettled: () => void utils.tasks.list.invalidate(queryInput) });
  }, [installationId, queryInput, updateMutation, utils]);

  const handleToggleSubtask = useCallback((task: TaskRecord, subtask: SubtaskRecord) => {
    subtaskMutation.mutate({ installationId, id: subtask.id, completed: !subtask.completed }, { onSuccess: (updated) => utils.tasks.list.setData(queryInput, (current) => current?.map((item) => item.id === updated.id ? updated as never : item)), onError: () => setActionError("子任务状态没有保存成功，请再试一次。"), onSettled: () => void utils.tasks.list.invalidate(queryInput) });
  }, [installationId, queryInput, subtaskMutation, utils]);

  const restoreDeleted = useCallback((task: TaskRecord) => {
    const restoreDraft = draftFromTask(task);
    addMutation.mutate({ installationId, title: restoreDraft.title, reminderAt: restoreDraft.reminderAt, dueDate: restoreDraft.dueDate, priority: restoreDraft.priority, tags: restoreDraft.tags, note: restoreDraft.note || null, repeatRule: restoreDraft.repeatRule, subtasks: restoreDraft.subtasks }, { onSuccess: (created) => { utils.tasks.list.setData(queryInput, (current) => [created as never, ...(current ?? [])]); if (task.completed) handleToggle(created as TaskRecord, false); else if (created.reminderAt) void scheduleTaskReminder(created as TaskRecord).then(reportReminderIssue); setActionInfo("任务已撤销删除"); }, onError: () => setActionError("撤销失败，请刷新后确认清单状态。"), onSettled: () => void utils.tasks.list.invalidate(queryInput) });
  }, [addMutation, handleToggle, installationId, queryInput, reportReminderIssue, utils]);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget || removeMutation.isPending) return;
    const target = deleteTarget; setDeleteTarget(null); setActionError(null); setActionInfo(null);
    if (target.reminderAt) void cancelTaskReminder(target.id);
    utils.tasks.list.setData(queryInput, (current) => current?.filter((task) => task.id !== target.id));
    removeMutation.mutate({ installationId, id: target.id }, { onSuccess: () => { setSnackbar({ message: "任务已删除", onAction: () => { setSnackbar(null); restoreDeleted(target); } }); tapFeedback("success"); }, onError: () => { utils.tasks.list.setData(queryInput, (current) => current?.some((task) => task.id === target.id) ? current : [target as never, ...(current ?? [])]); setActionError("没有删除成功，任务已为你放回清单。"); queueTaskReminder(target); tapFeedback("warning"); }, onSettled: () => void utils.tasks.list.invalidate(queryInput) });
  }, [deleteTarget, installationId, queryInput, queueTaskReminder, removeMutation, restoreDeleted, utils]);

  const renderTaskRows = (items: TaskRecord[]) => items.map((task) => <TaskRow key={task.id} busy={pendingIds.has(task.id)} onDefer={handleDefer} onEdit={openDetailsForEdit} onRequestDelete={setDeleteTarget} onToggle={handleToggle} onToggleSubtask={handleToggleSubtask} task={task} />);
  const showActiveSection = filter !== "completed" && activeTasks.length > 0;
  const showCompletedSection = filter !== "active" && completedTasks.length > 0;
  const detailsSummary = `${detailsDraft.priority === "high" ? "高优先" : detailsDraft.priority === "low" ? "低优先" : "中优先"}${detailsDraft.tags.length ? ` · ${detailsDraft.tags.length} 个标签` : ""}${detailsDraft.dueDate ? " · 有截止" : ""}`;
  const diagnosticsSummary = useMemo(() => {
    if (!diagnostics) return "正在查看提醒状态…";
    if (diagnostics.permission === "unsupported") return "Web 预览不支持系统通知，提醒需在手机端生效。";
    if (diagnostics.permission === "denied") return "通知权限未开启，提醒不会响起。";
    if (diagnostics.channelBlocked) return "提醒渠道已被系统静音，请在系统设置里打开。";
    if (diagnostics.scheduledCount === 0) return "通知权限已开启，暂无已排期的提醒。";
    return `通知权限已开启，已排期 ${diagnostics.scheduledCount} 条。`;
  }, [diagnostics]);
  const nextReminder = diagnostics?.upcoming[0] ?? null;
  const nextReminderText = nextReminder
    ? `下一条：${nextReminder.title}${nextReminder.triggerAt ? ` · ${formatReminderShort(nextReminder.triggerAt)}` : ""}`
    : null;

  return <View style={[styles.root, { backgroundColor: colors.paper }]}><View pointerEvents="none" style={styles.orb} /><View pointerEvents="none" style={styles.orbSmall} /><SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}><KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}><ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 40, 48) }]} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl colors={[palette.amber]} onRefresh={() => { setActionError(null); setActionInfo(null); void listQuery.refetch().then((result) => { if (result.isError) setActionError("清单没有刷新成功，当前显示的是上次保存的内容。"); }); }} progressBackgroundColor={palette.surface} refreshing={listQuery.isRefetching && !listQuery.isLoading} tintColor={palette.amberDeep} />} showsVerticalScrollIndicator={false} style={styles.flex}><View style={styles.inner}><View style={styles.topRow}><BrandWordmark /><View style={styles.datePill}><Ionicons name="calendar-outline" size={13} color={palette.amberDeep} /><AppText style={styles.dateText}>{todayLabel}</AppText></View></View><AppText accessibilityRole="header" style={styles.headline}>把今天，{"\n"}轻轻安放。</AppText><AppText style={styles.lede}>清单不必很长，先做好眼前这一件。</AppText><View style={styles.progressWrap}><ProgressCard completed={tasks.filter((task) => task.completed).length} total={tasks.length} /></View><View style={styles.addWrap}><AddTaskCard detailsSummary={detailsSummary} inputRef={inputRef} isSubmitting={addMutation.isPending} onChangeText={setDraft} onClearReminder={handleClearReminder} onPressDetails={openDetailsForCreate} onPressReminder={openReminderSheet} onSubmit={handleAdd} reminderAt={draftReminderAt} value={draft} /></View><View style={styles.detailActions}><Pressable accessibilityRole="button" onPress={openDetailsForCreate} style={styles.detailActionButton}><Ionicons name="options-outline" size={14} color={palette.amberDeep} /><AppText style={styles.detailActionLabel}>打开高级属性</AppText></Pressable><AppText style={styles.detailActionHint}>高/中/低 · 标签 · 截止 · 重复 · 子任务</AppText></View>{actionError ? <InlineNotice message={actionError} onDismiss={() => setActionError(null)} /> : null}{actionInfo ? <InlineNotice message={actionInfo} onDismiss={() => setActionInfo(null)} tone="info" /> : null}<View style={styles.filterWrap}><FilterBar counts={counts} onChange={(nextFilter) => { setActionError(null); setActionInfo(null); setFilter(nextFilter); }} value={filter} /></View><AdvancedFilterBar onChange={setAdvancedFilter} tags={tags} value={advancedFilter} /><View style={styles.toolsCard}><View style={styles.toolsHeader}><View style={styles.toolsIcon}><Ionicons name="notifications-outline" size={16} color={palette.amberDeep} /></View><View style={styles.toolsText}><AppText style={styles.toolsTitle}>提醒自检</AppText><AppText style={styles.toolsBody}>{diagnosticsSummary}</AppText>{nextReminderText ? <AppText style={styles.toolsBody}>{nextReminderText}</AppText> : null}</View></View><View style={styles.toolsButtons}><Pressable accessibilityRole="button" disabled={isSyncingReminders} onPress={() => { void handleResyncReminders(); }} style={[styles.toolsButton, styles.toolsButtonPrimary, isSyncingReminders && styles.toolsButtonDisabled]}><Ionicons name="refresh-outline" size={14} color={palette.surface} /><AppText style={styles.toolsButtonPrimaryLabel}>{isSyncingReminders ? "同步中…" : "重新同步提醒"}</AppText></Pressable><Pressable accessibilityRole="button" disabled={isExporting} onPress={() => { void handleExportBackup(); }} style={[styles.toolsButton, styles.toolsButtonSecondary, isExporting && styles.toolsButtonDisabled]}><Ionicons name="share-outline" size={14} color={palette.amberDeep} /><AppText style={styles.toolsButtonSecondaryLabel}>{isExporting ? "导出中…" : "导出备份"}</AppText></Pressable></View></View><View style={styles.listArea}>{isInitialLoading ? <View style={styles.loadingCard}><ActivityIndicator color={palette.amber} size="small" /><AppText style={styles.loadingText}>正在展开今天的清单…</AppText></View> : null}{initialLoadFailed ? <View style={styles.errorCard}><View style={styles.errorIcon}><Ionicons name="cloud-offline-outline" size={22} color={palette.error} /></View><AppText style={styles.errorTitle}>清单暂时没有翻开</AppText><AppText style={styles.errorBody}>网络像是打了个盹。你的任务还在，稍后再试一次就好。</AppText><Pressable accessibilityRole="button" onPress={() => { setActionError(null); void listQuery.refetch(); }} style={styles.retryButton}><Ionicons name="refresh-outline" size={15} color={palette.surface} /><AppText style={styles.retryLabel}>再试一次</AppText></Pressable></View> : null}{showFirstRunEmpty ? <EmptyState kind="all" onAdd={() => { setFilter("active"); inputRef.current?.focus(); }} /> : null}{isFilterEmpty ? <EmptyState kind={filter === "completed" ? "completed" : "active"} onAdd={() => { setFilter("active"); inputRef.current?.focus(); }} /> : null}{showActiveSection ? <View style={styles.sectionBlock}><SectionHeading count={activeTasks.length} label="进行中" /><View style={styles.taskList}>{renderTaskRows(activeTasks)}</View></View> : null}{showCompletedSection ? <View style={styles.sectionBlock}><SectionHeading count={completedTasks.length} done label="已完成" /><View style={styles.taskList}>{renderTaskRows(completedTasks)}</View></View> : null}{!isInitialLoading && !initialLoadFailed && tasks.length > 0 ? <View style={styles.footer}><View style={styles.footerRule} /><View style={styles.footerRow}><Ionicons name="cloud-done-outline" size={14} color={palette.faint} /><AppText style={styles.footerText}>已自动保存 · 只属于这台设备</AppText></View></View> : null}</View></View></ScrollView></KeyboardAvoidingView></SafeAreaView><DeleteTaskSheet isDeleting={removeMutation.isPending} onCancel={() => { if (!removeMutation.isPending) setDeleteTarget(null); }} onConfirm={handleDeleteConfirm} taskTitle={deleteTarget?.title ?? ""} visible={deleteTarget !== null} /><TaskDetailsSheet key={`${detailsMode}-${detailsTask?.id ?? "new"}-${detailsOpen ? "open" : "closed"}`} initialDraft={detailsDraft} isSaving={detailsMode === "create" ? addMutation.isPending : updateMutation.isPending} mode={detailsMode} onCancel={() => setDetailsOpen(false)} onSave={handleDetailsSave} task={detailsTask} visible={detailsOpen} />{isReminderSheetOpen ? <ReminderSheet initialDate={draftReminderAt} now={reminderNow} onCancel={() => setIsReminderSheetOpen(false)} onConfirm={handleReminderConfirm} onSkip={handleSkipReminder} visible /> : null}<Snackbar actionLabel="撤销" message={snackbar?.message ?? ""} onAction={snackbar?.onAction} onDismiss={() => setSnackbar(null)} visible={snackbar !== null} /></View>;
}

const styles = StyleSheet.create({
  root: { backgroundColor: palette.paper, flex: 1, overflow: "hidden" }, safeArea: { flex: 1 }, flex: { flex: 1 }, content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 18 }, inner: { alignSelf: "center", maxWidth: 560, width: "100%" }, orb: { backgroundColor: "#FDE5BC", borderRadius: 150, height: 300, opacity: 0.48, position: "absolute", right: -112, top: -128, width: 300 }, orbSmall: { backgroundColor: "#FBE8CB", borderRadius: 90, height: 180, left: -116, opacity: 0.36, position: "absolute", top: 430, width: 180 }, topRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" }, datePill: { alignItems: "center", backgroundColor: "rgba(255, 253, 249, 0.78)", borderColor: "rgba(236, 220, 200, 0.86)", borderRadius: 18, borderWidth: 1, flexDirection: "row", gap: 6, minHeight: 34, paddingHorizontal: 11 }, dateText: { color: palette.inkSoft, fontSize: 10, fontWeight: "600", letterSpacing: 0.2 }, headline: { color: palette.ink, fontSize: 34, fontWeight: "800", letterSpacing: -1.1, lineHeight: 46, marginTop: 25 }, lede: { color: palette.muted, fontSize: 13, lineHeight: 22, marginTop: 9 }, progressWrap: { marginTop: 22 }, addWrap: { marginTop: 14 }, detailActions: { alignItems: "center", flexDirection: "row", gap: 7, marginTop: 5, paddingLeft: 44 }, detailActionButton: { alignItems: "center", borderRadius: 10, flexDirection: "row", gap: 5, minHeight: 32, paddingHorizontal: 4 }, detailActionLabel: { color: palette.amberDeep, fontSize: 10, fontWeight: "700" }, detailActionHint: { color: palette.faint, flex: 1, fontSize: 9 }, filterWrap: { marginTop: 18 }, toolsCard: { backgroundColor: "rgba(255, 253, 249, 0.78)", borderColor: palette.line, borderRadius: 22, borderWidth: 1, marginTop: 14, paddingHorizontal: 16, paddingVertical: 14, ...paperShadow, shadowOpacity: 0.03 }, toolsHeader: { alignItems: "flex-start", flexDirection: "row", gap: 10 }, toolsIcon: { alignItems: "center", backgroundColor: palette.amberSoft, borderRadius: 14, height: 32, justifyContent: "center", width: 32 }, toolsText: { flex: 1, gap: 2 }, toolsTitle: { color: palette.ink, fontSize: 13, fontWeight: "700" }, toolsBody: { color: palette.muted, fontSize: 11, lineHeight: 17 }, toolsButtons: { flexDirection: "row", gap: 8, marginTop: 12 }, toolsButton: { alignItems: "center", borderRadius: 13, flex: 1, flexDirection: "row", gap: 5, height: 38, justifyContent: "center", paddingHorizontal: 10 }, toolsButtonPrimary: { backgroundColor: palette.espresso }, toolsButtonSecondary: { backgroundColor: palette.amberSoft }, toolsButtonDisabled: { opacity: 0.6 }, toolsButtonPrimaryLabel: { color: palette.surface, fontSize: 11, fontWeight: "700" }, toolsButtonSecondaryLabel: { color: palette.amberDeep, fontSize: 11, fontWeight: "700" }, listArea: { marginTop: 18 }, sectionBlock: { marginBottom: 22 }, sectionHeading: { alignItems: "center", flexDirection: "row", gap: 8, marginBottom: 11 }, sectionLabel: { color: palette.inkSoft, fontSize: 13, fontWeight: "700", letterSpacing: 0.3 }, countBadge: { alignItems: "center", backgroundColor: palette.amberSoft, borderRadius: 8, height: 20, justifyContent: "center", minWidth: 22, paddingHorizontal: 5 }, countBadgeDone: { backgroundColor: palette.paperDeep }, countText: { color: palette.amberDeep, fontSize: 9, fontWeight: "700" }, countTextDone: { color: palette.muted }, sectionRule: { backgroundColor: palette.lineSoft, flex: 1, height: 1 }, taskList: { width: "100%" }, loadingCard: { alignItems: "center", backgroundColor: "rgba(255, 253, 249, 0.7)", borderColor: palette.line, borderRadius: 22, borderWidth: 1, gap: 12, justifyContent: "center", minHeight: 160, ...paperShadow, shadowOpacity: 0.03 }, loadingText: { color: palette.muted, fontSize: 11, fontWeight: "500" }, errorCard: { alignItems: "center", backgroundColor: palette.surface, borderColor: palette.line, borderRadius: 22, borderWidth: 1, paddingHorizontal: 22, paddingVertical: 24, ...paperShadow, shadowOpacity: 0.035 }, errorIcon: { alignItems: "center", backgroundColor: palette.errorSoft, borderRadius: 18, height: 46, justifyContent: "center", marginBottom: 12, width: 46 }, errorTitle: { color: palette.ink, fontSize: 16, fontWeight: "700", lineHeight: 24 }, errorBody: { color: palette.muted, fontSize: 11, lineHeight: 19, marginTop: 5, maxWidth: 270, textAlign: "center" }, retryButton: { alignItems: "center", backgroundColor: palette.espresso, borderRadius: 14, flexDirection: "row", gap: 5, height: 40, justifyContent: "center", marginTop: 16, paddingHorizontal: 17 }, retryLabel: { color: palette.surface, fontSize: 11, fontWeight: "700" }, footer: { alignItems: "center", marginTop: 2, paddingBottom: 4 }, footerRule: { backgroundColor: palette.lineSoft, height: 1, marginBottom: 14, width: "100%" }, footerRow: { alignItems: "center", flexDirection: "row", gap: 6 }, footerText: { color: palette.faint, fontSize: 10, fontWeight: "500", letterSpacing: 0.15 }, bootstrapInner: { alignItems: "center", flex: 1, justifyContent: "center", paddingHorizontal: 24 }, bootstrapWordmark: { color: palette.ink, fontSize: 12, fontWeight: "800", letterSpacing: 3.2, marginTop: 15 }, bootstrapTagline: { color: palette.inkSoft, fontSize: 22, fontWeight: "700", letterSpacing: -0.4, marginTop: 20 }, bootstrapSpinner: { marginTop: 28 }, bootstrapStatus: { color: palette.muted, fontSize: 11, fontWeight: "500", marginTop: 12 },
});
