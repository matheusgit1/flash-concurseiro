// src/app/estudos.tsx
import { useLocalSearchParams } from "expo-router";
import Markdown, { type MarkdownStyleMap } from "@ronradtke/react-native-markdown-display";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View
} from "react-native";
import { Colors, Fonts, Spacing } from "../constants/theme";
import { Estudo, TopicoEstudo } from "@/types";
import { filtrarEstudos, listarEstudosDoConcurso } from "../services/estudoService";

type Nivel = "disciplinas" | "temas" | "topicos" | "conteudo";

export default function EstudosScreen() {
  const { concursoId, cargo, nivel } = useLocalSearchParams<{
    concursoId: string; cargo?: string; nivel?: string;
  }>();
  const scheme = useColorScheme() ?? "light";
  const palette = Colors[scheme];

  const markdownStyles = useMemo<MarkdownStyleMap>(
    () => ({
      body: {
        color: palette.text,
        fontSize: 15,
        lineHeight: 24,
        fontFamily: Fonts?.sans,
      },
      heading1: { color: palette.text, fontSize: 24, fontWeight: "700", marginBottom: Spacing.two },
      heading2: { color: palette.text, fontSize: 20, fontWeight: "700", marginBottom: Spacing.two },
      heading3: { color: palette.text, fontSize: 17, fontWeight: "700", marginBottom: Spacing.two },
      paragraph: { marginBottom: Spacing.two },
      strong: { fontWeight: "700" },
      em: { fontStyle: "italic" },
      link: { color: palette.primary },
      blockquote: {
        backgroundColor: palette.backgroundElement,
        borderLeftColor: palette.backgroundSelected,
        borderLeftWidth: 3,
        paddingHorizontal: Spacing.two,
        marginBottom: Spacing.two,
      },
      bullet_list: { marginBottom: Spacing.two },
      ordered_list: { marginBottom: Spacing.two },
      list_item: { marginBottom: Spacing.one },
      bullet_list_icon: { color: palette.textSecondary },
      ordered_list_icon: { color: palette.textSecondary },
      code_inline: {
        backgroundColor: palette.backgroundElement,
        color: palette.text,
        borderRadius: 4,
        paddingHorizontal: Spacing.one,
      },
      code_block: {
        backgroundColor: palette.backgroundElement,
        color: palette.text,
        borderColor: palette.backgroundSelected,
        borderRadius: 8,
      },
      fence: {
        backgroundColor: palette.backgroundElement,
        borderColor: palette.backgroundSelected,
        borderRadius: 8,
        overflow: "hidden",
      },
      fence_code: { backgroundColor: palette.backgroundElement, color: palette.text },
      fence_token: { color: palette.text },
      table: { borderColor: palette.backgroundSelected },
      th: { color: palette.text },
      td: { color: palette.text },
      tr: { borderBottomColor: palette.backgroundSelected },
      hr: { backgroundColor: palette.backgroundSelected },
    }),
    [palette]
  );

  const [estudos, setEstudos] = useState<Estudo[]>([]);
  const [loading, setLoading] = useState(true);
  const [nivelNav, setNivelNav] = useState<Nivel>("disciplinas");
  const [disciplinaSel, setDisciplinaSel] = useState<string | null>(null);
  const [temaSel, setTemaSel] = useState<Estudo | null>(null);
  const [topicoSel, setTopicoSel] = useState<TopicoEstudo | null>(null);

  useEffect(() => {
    if (!concursoId) return;
    listarEstudosDoConcurso(concursoId)
      .then((todos) => setEstudos(filtrarEstudos(todos, cargo, nivel)))
      .catch((e) => console.error("Erro ao carregar estudos:", e))
      .finally(() => setLoading(false));
  }, [concursoId, cargo, nivel]);

  const disciplinas = useMemo(
    () => Array.from(new Set(estudos.map((e) => e.disciplina))),
    [estudos]
  );

  const temasDaDisciplina = useMemo(
    () =>
      estudos
        .filter((e) => e.disciplina === disciplinaSel)
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)),
    [estudos, disciplinaSel]
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.text} />
      </View>
    );
  }

  // ---- Nível 1: disciplinas ----
  if (nivelNav === "disciplinas") {
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: palette.text }]}>Estudos Avulsos</Text>
        {disciplinas.length === 0 && (
          <Text style={{ color: palette.textSecondary }}>Nenhum estudo disponível para esse filtro.</Text>
        )}
        {disciplinas.map((d) => (
          <TouchableOpacity
            key={d}
            onPress={() => { setDisciplinaSel(d); setNivelNav("temas"); }}
            style={[styles.card, { backgroundColor: palette.backgroundElement }]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>{d}</Text>
            <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
              {estudos.filter((e) => e.disciplina === d).length} tema(s)
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  // ---- Nível 2: temas da disciplina ----
  if (nivelNav === "temas" && disciplinaSel) {
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <TouchableOpacity onPress={() => setNivelNav("disciplinas")} style={styles.backLink}>
          <Text style={{ color: palette.textSecondary }}>← Disciplinas</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: palette.text }]}>{disciplinaSel}</Text>
        {temasDaDisciplina.map((t) => (
          <TouchableOpacity
            key={t.id}
            onPress={() => { setTemaSel(t); setNivelNav("topicos"); }}
            style={[styles.card, { backgroundColor: palette.backgroundElement }]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>{t.tema}</Text>
            <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
              {t.topicos.length} tópico(s)
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  // ---- Nível 3: tópicos do tema ----
  if (nivelNav === "topicos" && temaSel) {
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <TouchableOpacity onPress={() => setNivelNav("temas")} style={styles.backLink}>
          <Text style={{ color: palette.textSecondary }}>← {disciplinaSel}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: palette.text }]}>{temaSel.tema}</Text>
        {temaSel.topicos.map((top) => (
          <TouchableOpacity
            key={top.id}
            onPress={() => { setTopicoSel(top); setNivelNav("conteudo"); }}
            style={[styles.card, { backgroundColor: palette.backgroundElement }]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>{top.titulo}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  // ---- Nível 4: conteúdo do tópico ----
  if (nivelNav === "conteudo" && topicoSel) {
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
        <TouchableOpacity onPress={() => setNivelNav("topicos")} style={styles.backLink}>
          <Text style={{ color: palette.textSecondary }}>← {temaSel?.tema}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: palette.text }]}>{topicoSel.titulo}</Text>
        <Markdown colorScheme={scheme === "dark" ? "dark" : "light"} style={markdownStyles}>
          {topicoSel.conteudo}
        </Markdown>
      </ScrollView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, paddingBottom: Spacing.six },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  backLink: { marginBottom: Spacing.two },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: Spacing.three, fontFamily: Fonts?.sans },
  card: { padding: Spacing.three, borderRadius: 12, marginBottom: Spacing.two },
  cardTitle: { fontSize: 16, fontWeight: "600", fontFamily: Fonts?.sans },
});