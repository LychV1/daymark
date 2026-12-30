import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { AppText } from "@/components/ui/app-text";
import { palette, paperShadow } from "@/constants/daymark";

type ProgressCardProps = {
  completed: number;
  total: number;
};

const RING_SIZE = 74;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function ProgressCard({ completed, total }: ProgressCardProps) {
  const pending = Math.max(0, total - completed);
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const message =
    total === 0
      ? "从一件小事开始，今天就有了方向。"
      : pending === 0
        ? "清单已经收好，给自己一点掌声。"
        : `还有 ${pending} 件，慢慢来就好。`;

  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={styles.decorativeCircle} />
      <View pointerEvents="none" style={styles.decorativeDot} />

      <View style={styles.copy}>
        <View style={styles.eyebrowRow}>
          <View style={styles.accent} />
          <AppText style={styles.eyebrow}>清单进度</AppText>
        </View>

        <View style={styles.countRow}>
          <AppText style={styles.completedCount}>{completed}</AppText>
          <AppText style={styles.totalCount}> / {total} 件</AppText>
        </View>

        <AppText style={styles.message}>{message}</AppText>
      </View>

      <View style={styles.ringWrap}>
        <Svg width={RING_SIZE} height={RING_SIZE}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={palette.espressoSoft}
            strokeWidth={RING_STROKE}
            fill="none"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={palette.amber}
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
            strokeDashoffset={RING_CIRCUMFERENCE * (1 - percent / 100)}
            fill="none"
            transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          />
        </Svg>
        <View style={styles.ringLabel}>
          <AppText style={styles.percent}>{percent}%</AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.espresso,
    borderRadius: 26,
    flexDirection: "row",
    minHeight: 146,
    overflow: "hidden",
    paddingHorizontal: 20,
    paddingVertical: 20,
    ...paperShadow,
    shadowColor: "#2B2119",
    shadowOpacity: 0.14,
  },
  decorativeCircle: {
    backgroundColor: "#3A2D23",
    borderRadius: 120,
    height: 214,
    position: "absolute",
    right: -82,
    top: -96,
    width: 214,
  },
  decorativeDot: {
    backgroundColor: palette.amber,
    borderRadius: 5,
    height: 9,
    opacity: 0.85,
    position: "absolute",
    right: 108,
    top: 26,
    width: 9,
  },
  copy: {
    flex: 1,
    justifyContent: "center",
    paddingRight: 10,
  },
  eyebrowRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
    marginBottom: 10,
  },
  accent: {
    backgroundColor: palette.amber,
    borderRadius: 2,
    height: 3,
    width: 18,
  },
  eyebrow: {
    color: "#D8C8B8",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.5,
  },
  countRow: {
    alignItems: "baseline",
    flexDirection: "row",
    marginBottom: 8,
  },
  completedCount: {
    color: palette.surface,
    fontSize: 38,
    fontWeight: "800",
    letterSpacing: -1.2,
    lineHeight: 43,
  },
  totalCount: {
    color: "#C9B8A6",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 21,
  },
  message: {
    color: "#C9B8A6",
    fontSize: 12,
    lineHeight: 19,
  },
  ringWrap: {
    alignItems: "center",
    alignSelf: "center",
    height: RING_SIZE,
    justifyContent: "center",
    width: RING_SIZE,
  },
  ringLabel: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  percent: {
    color: palette.surface,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
});
