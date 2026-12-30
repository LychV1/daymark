import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { palette } from "@/constants/daymark";
import type { TaskPriority } from "@/lib/task-types";

export type DueFilter = "all" | "soon" | "overdue";

export type AdvancedFilter = {
  priority: TaskPriority | "all";
  tag: string | null;
  due: DueFilter;
};

type Props = { value: AdvancedFilter; tags: string[]; onChange: (value: AdvancedFilter) => void };

function Chip({ label, active, onPress, icon }: { label: string; active: boolean; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={({ pressed }) => [styles.chip, active && styles.active, pressed && styles.pressed]}>{icon ? <Ionicons name={icon} size={13} color={active ? palette.surface : palette.muted} /> : null}<AppText style={[styles.label, active && styles.activeLabel]}>{label}</AppText></Pressable>;
}

export function AdvancedFilterBar({ value, tags, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}><Ionicons name="funnel-outline" size={14} color={palette.amberDeep} /><AppText style={styles.headingText}>多维筛选</AppText><AppText style={styles.hint}>点选后立即过滤</AppText></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Chip label="全部优先级" active={value.priority === "all"} onPress={() => onChange({ ...value, priority: "all" })} />
        <Chip label="高优先" active={value.priority === "high"} onPress={() => onChange({ ...value, priority: "high" })} />
        <Chip label="中优先" active={value.priority === "medium"} onPress={() => onChange({ ...value, priority: "medium" })} />
        <Chip label="低优先" active={value.priority === "low"} onPress={() => onChange({ ...value, priority: "low" })} />
        <Chip label="全部日期" active={value.due === "all"} onPress={() => onChange({ ...value, due: "all" })} icon="calendar-outline" />
        <Chip label="24 小时内" active={value.due === "soon"} onPress={() => onChange({ ...value, due: "soon" })} />
        <Chip label="已逾期" active={value.due === "overdue"} onPress={() => onChange({ ...value, due: "overdue" })} />
        {tags.map((tag) => <Chip key={tag} label={`#${tag}`} active={value.tag === tag} onPress={() => onChange({ ...value, tag: value.tag === tag ? null : tag })} />)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: palette.surfaceWarm, borderColor: palette.lineSoft, borderRadius: 15, borderWidth: 1, paddingVertical: 9 },
  heading: { alignItems: "center", flexDirection: "row", gap: 5, paddingHorizontal: 11 },
  headingText: { color: palette.inkSoft, fontSize: 10, fontWeight: "700" },
  hint: { color: palette.faint, fontSize: 9, marginLeft: 2 },
  row: { gap: 7, paddingHorizontal: 9, paddingTop: 8 },
  chip: { alignItems: "center", borderColor: palette.line, borderRadius: 10, borderWidth: 1, flexDirection: "row", gap: 4, minHeight: 30, paddingHorizontal: 9 },
  active: { backgroundColor: palette.ink, borderColor: palette.ink },
  pressed: { opacity: 0.72 },
  label: { color: palette.muted, fontSize: 10, fontWeight: "600" },
  activeLabel: { color: palette.surface },
});
