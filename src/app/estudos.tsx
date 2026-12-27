import { BackLink } from "@/features/estudos/components/BackLink";
import { estudosStyles as styles } from "@/features/estudos/components/estudos.styles";
import { useEstudos } from "@/features/estudos/useEstudos";
import { usePalette } from "@/hooks/use-palette";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function EstudosIndex() {
  const { concursoId, cargo, nivel } = useLocalSearchParams<{
    concursoId: string;
    cargo?: string;
    nivel?: string;
  }>();
  const router = useRouter();
  const palette = usePalette();
  const { estudos, loading } = useEstudos(concursoId, cargo, nivel);

  const disciplinas = useMemo(
    () => Array.from(new Set(estudos.map((e) => e.disciplina))),
    [estudos]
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
      {/* <Stack.Screen options={{ title: "Estudos avulsos" }} /> */}
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <BackLink />
        <Text style={[styles.title, { color: palette.text }]}>Estudos Avulsos</Text>
        {disciplinas.length === 0 && (
          <Text style={{ color: palette.textSecondary }}>Nenhum estudo disponível para esse filtro.</Text>
        )}
        {disciplinas.map((d) => (
          <TouchableOpacity
            key={d}
            onPress={() =>
              router.push({
                pathname: "/estudos/[disciplina]",
                params: {
                  disciplina: d,
                  concursoId: concursoId ?? "",
                  ...(cargo ? { cargo } : {}),
                  ...(nivel ? { nivel } : {}),
                },
              })
            }
            style={[styles.card, { backgroundColor: palette.backgroundElement }]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>{d}</Text>
            <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
              {estudos.filter((e) => e.disciplina === d).length} tema(s)
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  );
}
