import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { AppText } from "@/components/ui/app-text";
import { palette } from "@/constants/daymark";

type InlineNoticeProps = {
  message: string;
  onDismiss: () => void;
  tone?: "error" | "info";
};

export function InlineNotice({ message, onDismiss, tone = "error" }: InlineNoticeProps) {
  const info = tone === "info";

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(120)}
      style={[styles.notice, info && styles.noticeInfo]}
    >
      <Ionicons
        name={info ? "information-circle-outline" : "alert-circle-outline"}
        size={18}
        color={info ? palette.amberDeep : palette.error}
      />
      <AppText style={[styles.message, info && styles.messageInfo]}>{message}</AppText>
      <Pressable
        accessibilityLabel="关闭提示"
        accessibilityRole="button"
        hitSlop={8}
        onPress={onDismiss}
        style={({ pressed }) => [
          styles.close,
          pressed && (info ? styles.closeInfoPressed : styles.closePressed),
        ]}
      >
        <Ionicons name="close" size={16} color={info ? palette.amberDeep : palette.error} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  notice: {
    alignItems: "center",
    backgroundColor: palette.errorSoft,
    borderColor: palette.errorLine,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  noticeInfo: {
    backgroundColor: palette.amberWash,
    borderColor: palette.amberSoft,
  },
  message: {
    color: palette.error,
    flex: 1,
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 18,
  },
  messageInfo: {
    color: palette.amberDeep,
  },
  close: {
    alignItems: "center",
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  closePressed: {
    backgroundColor: palette.errorLine,
  },
  closeInfoPressed: {
    backgroundColor: palette.amberSoft,
  },
});
