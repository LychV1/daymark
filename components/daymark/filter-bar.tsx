import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { palette } from "@/constants/daymark";

export type TaskFilter = "all" | "active" | "completed";

type FilterBarProps = {
  value: TaskFilter;
  onChange: (filter: TaskFilter) => void;
  counts: Record<TaskFilter, number>;
};

const FILTERS: { id: TaskFilter; label: string }[] = [
  { id: "active", label: "待办" },
  { id: "completed", label: "已完成" },
  { id: "all", label: "全部" },
];

export function FilterBar({ value, onChange, counts }: FilterBarProps) {
  return (
    <View style={styles.bar}>
      {FILTERS.map((filter) => {
        const active = value === filter.id;

        return (
          <Pressable
            key={filter.id}
            accessibilityLabel={`${filter.label}，${counts[filter.id]} 件`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(filter.id)}
            style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
          >
            <View style={styles.labelRow}>
              <AppText style={[styles.label, active && styles.labelActive]}>
                {filter.label}
              </AppText>
              <AppText style={[styles.count, active && styles.countActive]}>
                {counts[filter.id]}
              </AppText>
            </View>
            <View style={[styles.indicator, active && styles.indicatorActive]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomColor: palette.line,
    borderBottomWidth: 1,
    flexDirection: "row",
  },
  tab: {
    alignItems: "center",
    flex: 1,
    justifyContent: "flex-end",
    minHeight: 46,
    paddingBottom: 0,
  },
  tabPressed: {
    opacity: 0.65,
  },
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
  },
  label: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  labelActive: {
    color: palette.ink,
    fontWeight: "700",
  },
  count: {
    color: palette.faint,
    fontSize: 10,
    fontWeight: "600",
  },
  countActive: {
    color: palette.amberDeep,
  },
  indicator: {
    backgroundColor: "transparent",
    borderRadius: 2,
    height: 2,
    marginTop: 10,
    width: 20,
  },
  indicatorActive: {
    backgroundColor: palette.amber,
  },
});
