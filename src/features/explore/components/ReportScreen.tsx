import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import type { RelatorioQuiz } from "@/types";
import { usePalette } from "@/hooks/use-palette";
import { corTaxa } from "../utils/relatorio";
import { exploreStyles as styles } from "./explore.styles";

type ReportScreenProps = {
  relatorio: RelatorioQuiz;
  onBaixarRelatorio: () => void;
  onVoltarParaMenu: () => void;
};

export const ReportScreen = ({
  relatorio,
  onBaixarRelatorio,
  onVoltarParaMenu,
}: ReportScreenProps) => {
  const palette = usePalette();
  const secoes = [
    { titulo: "Por disciplina", dados: relatorio.porNatureza },
    { titulo: "Por matéria", dados: relatorio.porMateria ?? {} },
  ];

  return (
    <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.title, { color: palette.text }]}>Relatório</Text>
      <Text style={{ color: palette.text }}>
        Total: {relatorio.total} · Acertos: {relatorio.acertos} · Erros: {relatorio.erros} ·{" "}
        {relatorio.percentualAcerto.toFixed(1)}%
      </Text>

      {secoes.map((secao) => (
        <View key={secao.titulo}>
          <Text style={[styles.subtitle, { color: palette.text }]}>{secao.titulo}</Text>
          {Object.entries(secao.dados).length === 0 && (
            <Text style={{ color: palette.textSecondary }}>Sem dados.</Text>
          )}
          {Object.entries(secao.dados).map(([nome, dados]) => {
            const pct = dados.total ? Math.round((dados.acertos / dados.total) * 100) : 0;
            return (
              <View
                key={nome}
                style={[styles.statRow, { backgroundColor: palette.backgroundElement }]}
              >
                <Text style={{ color: palette.text, flex: 1 }}>{nome}</Text>
                <Text style={{ color: corTaxa(pct / 100), fontWeight: "bold" }}>{pct}%</Text>
              </View>
            );
          })}
        </View>
      ))}

      <TouchableOpacity
        style={[styles.startBtn, { backgroundColor: palette.primary }]}
        onPress={onBaixarRelatorio}
      >
        <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
          📄 Baixar Relatório (PDF)
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.finishBtn} onPress={onVoltarParaMenu}>
        <Text style={{ color: palette.textSecondary }}>Voltar ao menu</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};
