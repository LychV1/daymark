import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { palette } from "@/constants/daymark";

type DeleteTaskSheetProps = {
  visible: boolean;
  taskTitle: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteTaskSheet({
  visible,
  taskTitle,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteTaskSheetProps) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      Keyboard.dismiss();
    }
  }, [visible]);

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
          accessibilityLabel="关闭删除确认"
          disabled={isDeleting}
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />

        <Animated.View
          entering={SlideInDown.duration(220)}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) + 16 }]}
        >
          <View style={styles.grabber} />

          <View style={styles.headerRow}>
            <View style={styles.trashBadge}>
              <Ionicons name="trash-outline" size={22} color={palette.error} />
            </View>
            <Pressable
              accessibilityLabel="取消删除"
              disabled={isDeleting}
              hitSlop={10}
              onPress={onCancel}
              style={({ pressed }) => [styles.closeButton, pressed && styles.closeButtonPressed]}
            >
              <Ionicons name="close" size={20} color={palette.muted} />
            </Pressable>
          </View>

          <AppText style={styles.title}>要把这件小事删掉吗？</AppText>
          <View style={styles.quote}>
            <View style={styles.quoteBar} />
            <AppText numberOfLines={4} style={styles.quoteText}>
              {taskTitle}
            </AppText>
          </View>
          <AppText style={styles.body}>删除后无法恢复。想好了，再轻轻放手。</AppText>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={isDeleting}
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
            >
              <AppText style={styles.cancelLabel}>再想想</AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isDeleting, busy: isDeleting }}
              disabled={isDeleting}
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.deleteButton,
                pressed && styles.buttonPressed,
                isDeleting && styles.deleteButtonBusy,
              ]}
            >
              {isDeleting ? (
                <ActivityIndicator color={palette.surface} size="small" />
              ) : (
                <Ionicons name="trash-outline" size={16} color={palette.surface} />
              )}
              <AppText style={styles.deleteLabel}>
                {isDeleting ? "正在删除" : "删除任务"}
              </AppText>
            </Pressable>
          </View>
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
    maxWidth: 560,
    paddingHorizontal: 22,
    paddingTop: 10,
    width: "100%",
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
    marginBottom: 16,
  },
  trashBadge: {
    alignItems: "center",
    backgroundColor: palette.errorSoft,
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
    marginBottom: 14,
  },
  quote: {
    alignItems: "stretch",
    backgroundColor: palette.surfaceWarm,
    borderRadius: 14,
    flexDirection: "row",
    overflow: "hidden",
    paddingRight: 14,
  },
  quoteBar: {
    backgroundColor: palette.amber,
    marginRight: 12,
    width: 3,
  },
  quoteText: {
    color: palette.inkSoft,
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 22,
    paddingVertical: 12,
  },
  body: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 20,
    marginTop: 12,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 24,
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
  deleteButton: {
    alignItems: "center",
    backgroundColor: palette.error,
    borderRadius: 16,
    flex: 1.25,
    flexDirection: "row",
    gap: 7,
    height: 50,
    justifyContent: "center",
  },
  deleteButtonBusy: {
    opacity: 0.75,
  },
  deleteLabel: {
    color: palette.surface,
    fontSize: 14,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
