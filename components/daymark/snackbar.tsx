import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";

import { AppText } from "@/components/ui/app-text";
import { palette } from "@/constants/daymark";

export type SnackbarProps = {
  visible: boolean;
  message: string;
  actionLabel?: string;
  duration?: number;
  onAction?: () => void;
  onDismiss: () => void;
};

export function Snackbar({ visible, message, actionLabel = "撤销", duration = 4000, onAction, onDismiss }: SnackbarProps) {
  useEffect(() => {
    if (!visible) return;
    const timeout = setTimeout(onDismiss, duration);
    return () => clearTimeout(timeout);
  }, [duration, onDismiss, visible]);

  if (!visible) return null;
  return (
    <Animated.View entering={FadeInDown.duration(180)} exiting={FadeOutDown.duration(150)} style={styles.wrap}>
      <View style={styles.snackbar}>
        <Ionicons name="checkmark-circle-outline" size={19} color={palette.amber} />
        <AppText numberOfLines={2} style={styles.message}>{message}</AppText>
        {onAction ? <Pressable accessibilityRole="button" onPress={onAction} style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}><AppText style={styles.actionText}>{actionLabel}</AppText></Pressable> : null}
        <Pressable accessibilityLabel="关闭撤销提示" hitSlop={7} onPress={onDismiss} style={styles.close}><Ionicons name="close" size={16} color={palette.faint} /></Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", bottom: 14, left: 12, position: "absolute", right: 12, zIndex: 40 },
  snackbar: { alignItems: "center", backgroundColor: palette.espresso, borderRadius: 16, flexDirection: "row", gap: 9, maxWidth: 560, minHeight: 52, paddingHorizontal: 13, paddingVertical: 8, width: "100%" },
  message: { color: palette.surface, flex: 1, fontSize: 11, lineHeight: 17 },
  action: { alignItems: "center", borderRadius: 9, minHeight: 34, justifyContent: "center", paddingHorizontal: 9 },
  actionPressed: { backgroundColor: "rgba(255,255,255,0.12)" },
  actionText: { color: palette.amber, fontSize: 12, fontWeight: "800" },
  close: { alignItems: "center", height: 28, justifyContent: "center", width: 28 },
});
