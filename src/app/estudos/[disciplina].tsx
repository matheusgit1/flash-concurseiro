import { BackLink } from "@/features/estudos/components/BackLink";
import { estudosStyles as styles } from "@/features/estudos/components/estudos.styles";
import { useEstudos } from "@/features/estudos/useEstudos";
import { usePalette } from "@/hooks/use-palette";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function EstudosDisciplina() {
  const { concursoId, cargo, nivel, disciplina } = useLocalSearchParams<{
    concursoId: string;
    cargo?: string;
    nivel?: string;
    disciplina: string;
  }>();
  const router = useRouter();
  const palette = usePalette();
  const { estudos, loading } = useEstudos(concursoId, cargo, nivel);

  const temasDaDisciplina = useMemo(
    () =>
      estudos
        .filter((e) => e.disciplina === disciplina)
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)),
    [estudos, disciplina]
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.text} />
      </View>
    );
  }

  return (
    <>
      {/* <Stack.Screen options={{ title: disciplina ?? "Estudos avulsos" }} /> */}
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <BackLink label="Estudos Avulsos" />
        <Text style={[styles.title, { color: palette.text }]}>{disciplina}</Text>
        {temasDaDisciplina.length === 0 && (
          <Text style={{ color: palette.textSecondary }}>Nenhum tema disponível.</Text>
        )}
        {temasDaDisciplina.map((t) => (
          <TouchableOpacity
            key={t.id}
            onPress={() =>
              router.push({
                pathname: "/estudos/[disciplina]/[tema]",
                params: {
                  disciplina: disciplina ?? "",
                  tema: t.id,
                  concursoId: concursoId ?? "",
                  ...(cargo ? { cargo } : {}),
                  ...(nivel ? { nivel } : {}),
                },
              })
            }
            style={[styles.card, { backgroundColor: palette.backgroundElement }]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>{t.tema}</Text>
            <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
              {t.topicos.length} tópico(s)
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  );
}
