import { File, Paths } from "expo-file-system";
import { StorageAccessFramework } from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Alert, Platform } from "react-native";
import type { RelatorioQuiz } from "@/types";
import { buildReportHtml } from "../utils/relatorioHtml";

type GerarRelatorioPdfParams = {
  relatorio: RelatorioQuiz;
  concursoId?: string;
  cargoSelecionado: string;
};

export const gerarRelatorioPdfArquivo = async ({
  relatorio,
  concursoId,
  cargoSelecionado,
}: GerarRelatorioPdfParams): Promise<File> => {
  const html = buildReportHtml(relatorio, { concursoId, cargoSelecionado });
  const { base64 } = await Print.printToFileAsync({
    html,
    base64: true,
  });

  if (!base64) {
    throw new Error("Não foi possível gerar o PDF.");
  }

  const nomeArquivo = `relatorio-flash-concurseiro-${new Date().toISOString().slice(0, 10)}.pdf`;
  const arquivo = new File(Paths.cache, nomeArquivo);
  arquivo.create({ overwrite: true });
  await arquivo.write(base64, { encoding: "base64" });
  return arquivo;
};

export const visualizarRelatorioPdf = async (arquivo: File) => {
  try {
    const podeVisualizar = await arquivo.canPreview({ mimeType: "application/pdf" });
    if (podeVisualizar) {
      await arquivo.preview({
        title: "Relatório de Desempenho",
        mimeType: "application/pdf",
      });
      return;
    }
  } catch (e) {
    console.error("Erro ao visualizar PDF:", e);
  }

  await compartilharRelatorioPdf(arquivo);
};

export const compartilharRelatorioPdf = async (arquivo: File) => {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(arquivo.uri, {
      mimeType: "application/pdf",
      dialogTitle: "Compartilhar relatório",
      UTI: "com.adobe.pdf",
    });
    return;
  }

  Alert.alert("PDF gerado", `Arquivo salvo em: ${arquivo.uri}`);
};

const salvarPdfNoAndroid = async (arquivo: File) => {
  const downloadUri = StorageAccessFramework.getUriForDirectoryInRoot("Download");
  const permissoes = await StorageAccessFramework.requestDirectoryPermissionsAsync(downloadUri);

  if (!permissoes.granted) {
    Alert.alert(
      "Permissão necessária",
      "Permita o acesso à pasta Download para salvar o PDF."
    );
    return;
  }

  const nomeSemExtensao = arquivo.name.replace(/\.pdf$/i, "");
  const destinoUri = await StorageAccessFramework.createFileAsync(
    permissoes.directoryUri,
    nomeSemExtensao,
    "application/pdf"
  );
  await StorageAccessFramework.writeAsStringAsync(destinoUri, await arquivo.base64(), {
    encoding: "base64",
  });

  Alert.alert("PDF salvo", "O relatório foi salvo na pasta Download.");
};

const salvarPdfNoIos = async (arquivo: File) => {
  const destino = new File(Paths.document, arquivo.name);
  if (destino.exists) destino.delete();
  await arquivo.copy(destino);

  Alert.alert("PDF salvo", `Arquivo salvo em Documentos: ${arquivo.name}`);
};

export const salvarRelatorioPdf = async (arquivo: File) => {
  try {
    if (Platform.OS === "android") {
      await salvarPdfNoAndroid(arquivo);
      return;
    }
    await salvarPdfNoIos(arquivo);
  } catch (e) {
    console.error("Erro ao salvar PDF:", e);
    Alert.alert("Erro", "Não foi possível salvar o PDF.");
  }
};
