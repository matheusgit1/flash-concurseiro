import { StyleSheet } from "react-native";
import { Fonts, Spacing } from "@/constants/theme";

export const estudosStyles = StyleSheet.create({
  container: { padding: Spacing.four, paddingBottom: Spacing.six },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  backLink: { marginBottom: Spacing.two },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: Spacing.three, fontFamily: Fonts?.sans },
  card: { padding: Spacing.three, borderRadius: 12, marginBottom: Spacing.two },
  cardTitle: { fontSize: 16, fontWeight: "600", fontFamily: Fonts?.sans },
});
