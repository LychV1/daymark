import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { palette } from "@/constants/daymark";

type BrandMarkProps = {
  size?: number;
  inverted?: boolean;
};

/** A small amber tile with a checkmark and a rising-sun dot. */
export function BrandMark({ size = 32, inverted = false }: BrandMarkProps) {
  const tileColor = inverted ? palette.surface : palette.amber;
  const checkColor = inverted ? palette.amberDeep : palette.surface;

  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          backgroundColor: tileColor,
        },
      ]}
    >
      <Ionicons name="checkmark" size={Math.round(size * 0.58)} color={checkColor} />
      <View
        style={[
          styles.sunDot,
          {
            width: Math.max(4, Math.round(size * 0.16)),
            height: Math.max(4, Math.round(size * 0.16)),
            borderRadius: size,
            backgroundColor: inverted ? palette.amber : palette.espresso,
          },
        ]}
      />
    </View>
  );
}

export function BrandWordmark() {
  return (
    <View style={styles.wordmarkRow}>
      <BrandMark size={32} />
      <View style={styles.wordmarkCopy}>
        <AppText style={styles.wordmark}>DAYMARK</AppText>
        <AppText style={styles.wordmarkNote}>每日小事</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
  },
  sunDot: {
    position: "absolute",
    top: 6,
    right: 6,
  },
  wordmarkRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
  },
  wordmarkCopy: {
    gap: 1,
  },
  wordmark: {
    color: palette.ink,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2.3,
    lineHeight: 14,
  },
  wordmarkNote: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: "500",
    letterSpacing: 1.2,
    lineHeight: 13,
  },
});
