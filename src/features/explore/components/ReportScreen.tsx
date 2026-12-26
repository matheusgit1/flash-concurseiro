import type { File } from "expo-file-system";
import { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import type { RelatorioQuiz } from "@/types";
import { usePalette } from "@/hooks/use-palette";
import { corTaxa } from "../utils/relatorio";
import { exploreStyles as styles } from "./explore.styles";
import { ReportPdfModal } from "./ReportPdfModal";

type ReportScreenProps = {
  relatorio: RelatorioQuiz;
  onGerarRelatorioPdf: () => Promise<File>;
  onVoltarParaMenu: () => void;
};

export const ReportScreen = ({
  relatorio,
  onGerarRelatorioPdf,
  onVoltarParaMenu,
}: ReportScreenProps) => {
  const palette = usePalette();
  const [arquivoPdf, setArquivoPdf] = useState<File | null>(null);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const secoes = [
    { titulo: "Por disciplina", dados: relatorio.porNatureza },
    { titulo: "Por matéria", dados: relatorio.porMateria ?? {} },
  ];

  const gerarPdf = async () => {
    if (gerandoPdf) return;
    setGerandoPdf(true);
    try {
      setArquivoPdf(await onGerarRelatorioPdf());
    } catch (e) {
      console.error("Erro ao gerar PDF:", e);
      Alert.alert("Erro", "Não foi possível gerar o PDF.");
    } finally {
      setGerandoPdf(false);
    }
  };

  return (
    <>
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
        disabled={gerandoPdf}
        style={[
          styles.startBtn,
          { backgroundColor: palette.primary, opacity: gerandoPdf ? 0.6 : 1 },
        ]}
        onPress={() => void gerarPdf()}
      >
        {gerandoPdf ? (
          <ActivityIndicator color={palette.onPrimary} />
        ) : (
          <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
            📄 Gerar Relatório (PDF)
          </Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.finishBtn} onPress={onVoltarParaMenu}>
        <Text style={{ color: palette.textSecondary }}>Voltar ao menu</Text>
      </TouchableOpacity>
      </ScrollView>

      <ReportPdfModal arquivo={arquivoPdf} onClose={() => setArquivoPdf(null)} />
    </>
  );
};
