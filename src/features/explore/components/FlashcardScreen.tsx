import { ScrollView, Text, TouchableOpacity } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import type { Flashcard } from "@/types";
import { exploreStyles as styles } from "./explore.styles";

type FlashcardScreenProps = {
  flashcard: Flashcard;
  indice: number;
  totalFlashcards: number;
  mostrarResposta: boolean;
  onMostrarResposta: () => void;
  onProximo: () => void;
};

export const FlashcardScreen = ({
  flashcard,
  indice,
  totalFlashcards,
  mostrarResposta,
  onMostrarResposta,
  onProximo,
}: FlashcardScreenProps) => {
  const palette = usePalette();

  return (
    <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.progresso, { color: palette.textSecondary }]}>
        Flashcard {indice + 1} / {totalFlashcards}
      </Text>
      <Text style={[styles.enunciado, { color: palette.text }]}>{flashcard.frente}</Text>

      {mostrarResposta ? (
        <Text style={[styles.resposta, { color: palette.success }]}>
          Resposta: {flashcard.verso}
        </Text>
      ) : (
        <TouchableOpacity
          onPress={onMostrarResposta}
          style={[
            styles.altBtn,
            { backgroundColor: palette.backgroundElement, borderColor: palette.backgroundSelected },
          ]}
        >
          <Text style={{ color: palette.text }}>Mostrar Resposta</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        disabled={!mostrarResposta}
        onPress={onProximo}
        style={[
          styles.startBtn,
          { backgroundColor: palette.primary, opacity: mostrarResposta ? 1 : 0.5 },
        ]}
      >
        <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>Próximo</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};
