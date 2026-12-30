import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { palette, paperShadow } from "@/constants/daymark";

type EmptyStateProps = {
  kind: "all" | "active" | "completed";
  onAdd: () => void;
};

const CONTENT = {
  all: {
    icon: "sunny-outline" as const,
    title: "这里还很安静。",
    body: "写下一件小事，今天就有了起点。",
    action: "写下第一件事",
  },
  active: {
    icon: "leaf-outline" as const,
    title: "待办都收好了。",
    body: "给自己留一点空白，也是一种完成。",
    action: "再记一件",
  },
  completed: {
    icon: "checkmark-circle-outline" as const,
    title: "还没有完成记录。",
    body: "完成一件，就来这里留下一枚小印章。",
    action: "去写下第一件",
  },
};

export function EmptyState({ kind, onAdd }: EmptyStateProps) {
  const content = CONTENT[kind];

  return (
    <View style={styles.card}>
      <View style={styles.sunBadge}>
        <Ionicons name={content.icon} size={29} color={palette.amberDeep} />
      </View>

      <AppText style={styles.title}>{content.title}</AppText>
      <AppText style={styles.body}>{content.body}</AppText>

      <Pressable
        accessibilityRole="button"
        onPress={onAdd}
        style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
      >
        <Ionicons name="add" size={16} color={palette.surface} />
        <AppText style={styles.actionLabel}>{content.action}</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: "rgba(255, 253, 249, 0.82)",
    borderColor: palette.line,
    borderRadius: 24,
    borderStyle: "dashed",
    borderWidth: 1,
    marginTop: 22,
    paddingHorizontal: 24,
    paddingVertical: 28,
    ...paperShadow,
    shadowOpacity: 0.035,
  },
  sunBadge: {
    alignItems: "center",
    backgroundColor: palette.amberWash,
    borderRadius: 24,
    height: 58,
    justifyContent: "center",
    marginBottom: 16,
    transform: [{ rotate: "-5deg" }],
    width: 58,
  },
  title: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.2,
    lineHeight: 26,
    marginBottom: 7,
    textAlign: "center",
  },
  body: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 20,
    maxWidth: 250,
    textAlign: "center",
  },
  action: {
    alignItems: "center",
    backgroundColor: palette.espresso,
    borderRadius: 16,
    flexDirection: "row",
    gap: 4,
    height: 42,
    justifyContent: "center",
    marginTop: 18,
    paddingHorizontal: 18,
  },
  actionPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  actionLabel: {
    color: palette.surface,
    fontSize: 12,
    fontWeight: "700",
  },
});
