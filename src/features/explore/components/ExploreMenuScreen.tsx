import { useRouter } from "expo-router";
import { ScrollView, Text, TouchableOpacity } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import { exploreStyles as styles } from "./explore.styles";

type ExploreMenuScreenProps = {
  concursoId?: string;
  cargos: string[];
  cargoSelecionado: string;
  nivelSelecionado: string;
  onSelectCargo: (cargo: string) => void;
  onStartQuiz: () => void;
  onStartFlashcards: () => void;
};

export const ExploreMenuScreen = ({
  concursoId,
  cargos,
  cargoSelecionado,
  nivelSelecionado,
  onSelectCargo,
  onStartQuiz,
  onStartFlashcards,
}: ExploreMenuScreenProps) => {
  const router = useRouter();
  const palette = usePalette();

  const abrirEstudos = () => {
    console.log("params: ", {
      concursoId: concursoId!,
      cargo: cargoSelecionado || "",
      nivel: nivelSelecionado || "",
    });

    router.push({
      pathname: "/estudos",
      params: {
        concursoId: concursoId!,
        cargo: cargoSelecionado || "",
        nivel: nivelSelecionado || "",
      },
    });
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
    >
      <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
        <Text style={{ color: palette.textSecondary }}>← Voltar</Text>
      </TouchableOpacity>

      <Text style={[styles.title, { color: palette.text }]}>Escolha o Cargo</Text>

      {cargos.map((cargo) => (
        <TouchableOpacity
          key={cargo}
          onPress={() => onSelectCargo(cargo)}
          style={[
            styles.btn,
            { borderColor: palette.backgroundSelected },
            cargoSelecionado === cargo && {
              backgroundColor: palette.backgroundSelected,
              borderColor: palette.text,
            },
          ]}
        >
          <Text style={{ color: palette.text }}>{cargo}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        disabled={!cargoSelecionado}
        style={[styles.startBtn, { opacity: cargoSelecionado ? 1 : 0.5, backgroundColor: "#1f9d55" }]}
        onPress={abrirEstudos}
      >
        <Text style={styles.startBtnText}>📚 Estudos Avulsos</Text>
      </TouchableOpacity>

      <TouchableOpacity
        disabled={!cargoSelecionado}
        style={[
          styles.startBtn,
          { backgroundColor: palette.primary, opacity: cargoSelecionado ? 1 : 0.5 },
        ]}
        onPress={onStartQuiz}
      >
        <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
          Iniciar Quiz
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        disabled={!cargoSelecionado}
        style={[
          styles.startBtn,
          { backgroundColor: palette.primary, opacity: cargoSelecionado ? 1 : 0.5 },
        ]}
        onPress={onStartFlashcards}
      >
        <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
          Iniciar Flashcards
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};
