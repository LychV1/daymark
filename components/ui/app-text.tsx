import { StyleSheet, Text, type TextProps } from "react-native";

import { FONT_SANS, palette } from "@/constants/daymark";

/** Text with Daymark's typeface and ink color applied consistently. */
export function AppText({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.base, style]} />;
}

const styles = StyleSheet.create({
  base: {
    color: palette.ink,
    fontFamily: FONT_SANS,
  },
});
