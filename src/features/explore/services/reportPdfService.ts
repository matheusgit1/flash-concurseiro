import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Alert } from "react-native";
import type { RelatorioQuiz } from "@/types";
import { buildReportHtml } from "../utils/relatorioHtml";

type ExportarRelatorioPdfParams = {
  relatorio: RelatorioQuiz;
  concursoId?: string;
  cargoSelecionado: string;
};

export const exportarRelatorioPdf = async ({
  relatorio,
  concursoId,
  cargoSelecionado,
}: ExportarRelatorioPdfParams) => {
  const html = buildReportHtml(relatorio, { concursoId, cargoSelecionado });
  const { base64 } = await Print.printToFileAsync({
    html,
    base64: true,
  });

  if (!base64) {
    Alert.alert("Erro", "Não foi possível gerar o PDF.");
    return;
  }

  const nomeArquivo = `relatorio-flash-concurseiro-${new Date().toISOString().slice(0, 10)}.pdf`;
  const arquivo = new File(Paths.cache, nomeArquivo);
  arquivo.create({ overwrite: true });
  arquivo.write(base64, { encoding: "base64" });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(arquivo.uri, {
      mimeType: "application/pdf",
      dialogTitle: "Compartilhar relatório",
      UTI: "com.adobe.pdf",
    });
  } else {
    Alert.alert("PDF gerado", `Arquivo salvo em: ${arquivo.uri}`);
  }
};
