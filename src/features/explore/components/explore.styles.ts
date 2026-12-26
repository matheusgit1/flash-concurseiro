import { StyleSheet } from "react-native";
import { Fonts, Spacing } from "@/constants/theme";

export const exploreStyles = StyleSheet.create({
  container: { padding: Spacing.four, paddingBottom: Spacing.six },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  backLink: { marginBottom: Spacing.two },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: Spacing.three, fontFamily: Fonts?.sans },
  subtitle: { fontSize: 16, fontWeight: "bold", marginTop: Spacing.four, marginBottom: Spacing.two },
  enunciado: { fontSize: 18, marginVertical: Spacing.three, fontFamily: Fonts?.sans },
  progresso: { fontSize: 13, fontFamily: Fonts?.sans },
  altBtn: { padding: Spacing.three, borderWidth: 1, borderRadius: 10, marginBottom: Spacing.two },
  btn: { padding: Spacing.three, borderWidth: 1, borderRadius: 10, marginBottom: Spacing.two },
  startBtn: { padding: Spacing.three, borderRadius: 10, alignItems: "center", marginTop: Spacing.three },
  startBtnText: { fontWeight: "bold" },
  finishBtn: { padding: Spacing.two, borderRadius: 8, alignItems: "center", marginTop: Spacing.two },
  resposta: { fontSize: 16, marginVertical: Spacing.three, fontWeight: "bold" },
  feedback: { padding: Spacing.three, borderRadius: 10, marginBottom: Spacing.two },
  statRow: { flexDirection: "row", padding: Spacing.three, borderRadius: 10, marginBottom: Spacing.two, alignItems: "center" },
});
