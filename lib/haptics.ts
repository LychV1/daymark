import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

type Feedback = "light" | "success" | "warning";

/** Keep interactions tactile on native, without noisy behavior on web. */
export function tapFeedback(feedback: Feedback = "light") {
  if (Platform.OS === "web") return;

  const request =
    feedback === "success"
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : feedback === "warning"
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

  void request.catch(() => undefined);
}
