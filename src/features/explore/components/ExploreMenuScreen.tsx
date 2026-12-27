import { useRouter } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import { exploreStyles as styles } from "./explore.styles";

type ExploreMenuScreenProps = {
  concursoId?: string;
  cargos: string[];
  cargoSelecionado: string;
  nivelSelecionado: string;
  niveisDoCargo: string[];
  disciplinaSelecionada: string;
  disciplinasDoCargo: string[];
  materiaSelecionada: string;
  materiasDaSelecao: string[];
  onSelectCargo: (cargo: string) => void;
  onSelectNivel: (nivel: string) => void;
  onSelectDisciplina: (disciplina: string) => void;
  onSelectMateria: (materia: string) => void;
  onStartQuiz: () => void;
  onStartQuizPorDisciplina: () => void;
  onStartFlashcards: () => void;
};

export const ExploreMenuScreen = ({
  concursoId,
  cargos,
  cargoSelecionado,
  nivelSelecionado,
  niveisDoCargo,
  disciplinaSelecionada,
  disciplinasDoCargo,
  materiaSelecionada,
  materiasDaSelecao,
  onSelectCargo,
  onSelectNivel,
  onSelectDisciplina,
  onSelectMateria,
  onStartQuiz,
  onStartQuizPorDisciplina,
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

  const renderOpcoes = (
    titulo: string,
    opcoes: string[],
    selecionada: string,
    onSelect: (opcao: string) => void
  ) => {
    if (opcoes.length === 0) return null;
    return (
      <View>
        <Text style={[styles.subtitle, { color: palette.text }]}>{titulo}</Text>
        {opcoes.map((opcao) => (
          <TouchableOpacity
            key={opcao}
            onPress={() => onSelect(opcao)}
            style={[
              styles.btn,
              { borderColor: palette.backgroundSelected },
              selecionada === opcao && {
                backgroundColor: palette.backgroundSelected,
                borderColor: palette.text,
              },
            ]}
          >
            <Text style={{ color: palette.text }}>{opcao}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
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

      {cargoSelecionado && (
        <>
          {renderOpcoes("Nível", niveisDoCargo, nivelSelecionado, onSelectNivel)}
          {renderOpcoes(
            "Disciplina",
            disciplinasDoCargo,
            disciplinaSelecionada,
            onSelectDisciplina
          )}
          {disciplinaSelecionada &&
            renderOpcoes(
              "Matéria",
              materiasDaSelecao,
              materiaSelecionada,
              onSelectMateria
            )}
        </>
      )}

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
        disabled={!cargoSelecionado || !disciplinaSelecionada}
        style={[
          styles.startBtn,
          {
            backgroundColor: palette.primary,
            opacity: cargoSelecionado && disciplinaSelecionada ? 1 : 0.5,
          },
        ]}
        onPress={onStartQuizPorDisciplina}
      >
        <Text style={[styles.startBtnText, { color: palette.onPrimary }]}>
          Quiz por Disciplina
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
