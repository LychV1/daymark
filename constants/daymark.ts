import { Platform } from "react-native";

export type DaymarkPalette = {
  paper: string;
  paperDeep: string;
  surface: string;
  surfaceWarm: string;
  ink: string;
  inkSoft: string;
  muted: string;
  faint: string;
  line: string;
  lineSoft: string;
  amber: string;
  amberDeep: string;
  amberSoft: string;
  amberWash: string;
  espresso: string;
  espressoSoft: string;
  success: string;
  error: string;
  errorSoft: string;
  errorLine: string;
  white: string;
};

export const lightPalette: DaymarkPalette = {
  paper: "#FFF7ED",
  paperDeep: "#F8EDDD",
  surface: "#FFFDF9",
  surfaceWarm: "#FFF9F0",
  ink: "#241E18",
  inkSoft: "#5F5043",
  muted: "#6F5D4D",
  faint: "#756252",
  line: "#ECDCC8",
  lineSoft: "#F4E8D9",
  amber: "#F59E0B",
  amberDeep: "#9A5A00",
  amberSoft: "#FCEBC7",
  amberWash: "#FFF2D9",
  espresso: "#2B2119",
  espressoSoft: "#4B3A2C",
  success: "#5F7A4D",
  error: "#9A4636",
  errorSoft: "#FCE9E2",
  errorLine: "#F3C9BE",
  white: "#FFFFFF",
} as const;

export const darkPalette: DaymarkPalette = {
  paper: "#171310",
  paperDeep: "#252019",
  surface: "#211B16",
  surfaceWarm: "#2A2118",
  ink: "#FFF7ED",
  inkSoft: "#E2D2BF",
  muted: "#B6A28D",
  faint: "#8B7867",
  line: "#49392D",
  lineSoft: "#382C23",
  amber: "#FBBF24",
  amberDeep: "#F6B83F",
  amberSoft: "#5B421D",
  amberWash: "#382918",
  espresso: "#F7E9D5",
  espressoSoft: "#E5C69D",
  success: "#9DB985",
  error: "#F09A82",
  errorSoft: "#4C2C24",
  errorLine: "#713D31",
  white: "#FFFFFF",
} as const;

export const palette = lightPalette;
export function getDaymarkPalette(scheme: "light" | "dark"): DaymarkPalette {
  return scheme === "dark" ? darkPalette : lightPalette;
}

export const FONT_SANS = Platform.select({
  web: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif",
  ios: "PingFang SC",
  android: "sans-serif",
  default: "sans-serif",
}) ?? "sans-serif";

export const paperShadow = {
  shadowColor: "#6B4A2F",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.07,
  shadowRadius: 20,
  elevation: 2,
};
