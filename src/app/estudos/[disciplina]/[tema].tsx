import { BackLink } from "@/features/estudos/components/BackLink";
import { estudosStyles as styles } from "@/features/estudos/components/estudos.styles";
import { useEstudos } from "@/features/estudos/useEstudos";
import { usePalette } from "@/hooks/use-palette";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function EstudosTema() {
  const { concursoId, cargo, nivel, disciplina, tema } = useLocalSearchParams<{
    concursoId: string;
    cargo?: string;
    nivel?: string;
    disciplina: string;
    tema: string;
  }>();
  const router = useRouter();
  const palette = usePalette();
  const { estudos, loading } = useEstudos(concursoId, cargo, nivel);

  const estudoSel = useMemo(
    () => estudos.find((e) => e.id === tema && e.disciplina === disciplina),
    [estudos, tema, disciplina]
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
      {/* <Stack.Screen options={{ title: estudoSel?.tema ?? "Estudos avulsos" }} /> */}
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <BackLink label={disciplina ?? "Estudos Avulsos"} />
        <Text style={[styles.title, { color: palette.text }]}>{estudoSel?.tema}</Text>
        {!estudoSel && (
          <Text style={{ color: palette.textSecondary }}>Tema não encontrado.</Text>
        )}
        {estudoSel?.topicos.map((top) => (
          <TouchableOpacity
            key={top.id}
            onPress={() =>
              router.push({
                pathname: "/estudos/[disciplina]/[tema]/[topico]",
                params: {
                  disciplina: disciplina ?? "",
                  tema: tema ?? "",
                  topico: top.id,
                  concursoId: concursoId ?? "",
                  ...(cargo ? { cargo } : {}),
                  ...(nivel ? { nivel } : {}),
                },
              })
            }
            style={[styles.card, { backgroundColor: palette.backgroundElement }]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>{top.titulo}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  );
}
