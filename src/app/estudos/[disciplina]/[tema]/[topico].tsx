import { BackLink } from "@/features/estudos/components/BackLink";
import { estudosStyles as styles } from "@/features/estudos/components/estudos.styles";
import { useEstudos } from "@/features/estudos/useEstudos";
import { useMarkdownStyles } from "@/features/estudos/useMarkdownStyles";
import { usePalette } from "@/hooks/use-palette";
import Markdown from "@ronradtke/react-native-markdown-display";
import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

export default function EstudosTopico() {
  const { concursoId, cargo, nivel, disciplina, tema, topico } = useLocalSearchParams<{
    concursoId: string;
    cargo?: string;
    nivel?: string;
    disciplina: string;
    tema: string;
    topico: string;
  }>();
  const palette = usePalette();
  const { markdownStyles, colorScheme } = useMarkdownStyles();
  const { estudos, loading } = useEstudos(concursoId, cargo, nivel);

  const conteudo = useMemo(() => {
    const estudo = estudos.find((e) => e.id === tema && e.disciplina === disciplina);
    return estudo?.topicos.find((t) => t.id === topico);
  }, [estudos, tema, disciplina, topico]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.text} />
      </View>
    );
  }

  return (
    <>
      {/* <Stack.Screen options={{ title: conteudo?.titulo ?? "Estudos avulsos" }} /> */}
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <BackLink />
        {!conteudo && (
          <Text style={{ color: palette.textSecondary }}>Tópico não encontrado.</Text>
        )}
        {conteudo && (
          <>
            <Text style={[styles.title, { color: palette.text }]}>{conteudo.titulo}</Text>
            <Markdown colorScheme={colorScheme === "dark" ? "dark" : "light"} style={markdownStyles}>
              {conteudo.conteudo}
            </Markdown>
          </>
        )}
      </ScrollView>
    </>
  );
}
