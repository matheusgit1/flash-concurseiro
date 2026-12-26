import type { File } from "expo-file-system";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Spacing } from "@/constants/theme";
import { usePalette } from "@/hooks/use-palette";
import {
  compartilharRelatorioPdf,
  salvarRelatorioPdf,
  visualizarRelatorioPdf,
} from "../services/reportPdfService";

type AcaoPdf = "visualizar" | "salvar" | "compartilhar";

type ReportPdfModalProps = {
  arquivo: File | null;
  onClose: () => void;
};

export const ReportPdfModal = ({ arquivo, onClose }: ReportPdfModalProps) => {
  const palette = usePalette();
  const [processando, setProcessando] = useState<AcaoPdf | null>(null);

  if (!arquivo) return null;

  const executar = async (acao: AcaoPdf, fn: (file: File) => Promise<void>) => {
    if (processando) return;
    setProcessando(acao);
    try {
      await fn(arquivo);
    } catch (e) {
      console.error(`Erro ao ${acao} PDF:`, e);
    } finally {
      setProcessando(null);
    }
  };

  const botoes: { acao: AcaoPdf; titulo: string; onPress: () => void }[] = [
    {
      acao: "visualizar",
      titulo: "Visualizar PDF",
      onPress: () => void executar("visualizar", visualizarRelatorioPdf),
    },
    {
      acao: "salvar",
      titulo: "Baixar/Salvar",
      onPress: () => void executar("salvar", salvarRelatorioPdf),
    },
    {
      acao: "compartilhar",
      titulo: "Compartilhar",
      onPress: () => void executar("compartilhar", compartilharRelatorioPdf),
    },
  ];

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: palette.backgroundElement }]}>
          <Text style={[styles.title, { color: palette.text }]}>Relatório PDF</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]} numberOfLines={2}>
            {arquivo.name}
          </Text>

          <View style={styles.actions}>
            {botoes.map((botao) => (
              <TouchableOpacity
                key={botao.acao}
                disabled={!!processando}
                onPress={botao.onPress}
                style={[
                  styles.button,
                  { backgroundColor: palette.primary, opacity: processando && processando !== botao.acao ? 0.5 : 1 },
                ]}
              >
                {processando === botao.acao ? (
                  <ActivityIndicator color={palette.onPrimary} />
                ) : (
                  <Text style={[styles.buttonText, { color: palette.onPrimary }]}>{botao.titulo}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={onClose} style={styles.closeButton} disabled={!!processando}>
            <Text style={{ color: palette.textSecondary }}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 16,
    padding: Spacing.four,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: Spacing.one,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: Spacing.three,
  },
  actions: {
    gap: Spacing.two,
  },
  button: {
    borderRadius: 10,
    paddingVertical: Spacing.three,
    alignItems: "center",
  },
  buttonText: {
    fontWeight: "700",
  },
  closeButton: {
    marginTop: Spacing.two,
    alignItems: "center",
    padding: Spacing.two,
  },
});
