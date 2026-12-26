import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Spacing } from "@/constants/theme";
import { usePalette } from "@/hooks/use-palette";
import type { Pergunta } from "@/types";
import { exploreStyles as styles } from "./explore.styles";

type QuizScreenProps = {
  pergunta: Pergunta;
  indice: number;
  totalPerguntas: number;
  selecionada: string | null;
  respondida: boolean;
  onResponder: (pergunta: Pergunta, letra: string) => void;
  onProxima: () => void;
  onFinalizar: () => void;
};

export const QuizScreen = ({
  pergunta,
  indice,
  totalPerguntas,
  selecionada,
  respondida,
  onResponder,
  onProxima,
  onFinalizar,
}: QuizScreenProps) => {
  const palette = usePalette();

  return (
    <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.progresso, { color: palette.textSecondary }]}>
        {indice + 1} / {totalPerguntas} · {pergunta.disciplina} › {pergunta.materia}
      </Text>
      <Text style={[styles.enunciado, { color: palette.text }]}>{pergunta.enunciado}</Text>

      {Object.entries(pergunta.alternativas).map(([letra, texto]) => {
        const isSel = selecionada === letra;
        const isCorreta = letra === pergunta.respostaCorreta;

        let bg: string = palette.backgroundElement;
        let fg: string = palette.text;
        if (respondida) {
          if (isCorreta) { bg = palette.success; fg = palette.onPrimary; }
          else if (isSel) { bg = palette.error; fg = palette.onPrimary; }
        }

        return (
          <TouchableOpacity
            key={letra}
            disabled={respondida}
            onPress={() => onResponder(pergunta, letra)}
            style={[styles.altBtn, { backgroundColor: bg, borderColor: palette.backgroundSelected }]}
          >
            <Text style={{ color: fg }}>
              <Text style={{ fontWeight: "bold" }}>{letra})</Text> {texto}
            </Text>
          </TouchableOpacity>
        );
      })}

      {respondida && (
        <View style={[styles.feedback, { backgroundColor: palette.backgroundElement }]}>
          <Text
            style={{
              color: selecionada === pergunta.respostaCorreta ? palette.success : palette.error,
              fontWeight: "bold",
              marginBottom: Spacing.one,
            }}
          >
            {selecionada === pergunta.respostaCorreta
              ? "✅ Acertou!"
              : `❌ Correta: ${pergunta.respostaCorreta}`}
          </Text>
          {pergunta.explicacao ? (
            <Text style={{ color: palette.textSecondary }}>{pergunta.explicacao}</Text>
          ) : null}
        </View>
      )}

      <TouchableOpacity
        disabled={!respondida}
        onPress={onProxima}
        style={[
          styles.startBtn,
          { backgroundColor: palette.primary, opacity: respondida ? 1 : 0.5 },
        ]}
      >
        <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
          {indice + 1 < totalPerguntas ? "Próxima" : "Ver relatório"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={onFinalizar} style={styles.finishBtn}>
        <Text style={{ color: palette.textSecondary }}>Finalizar agora</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};
