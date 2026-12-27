import { useLocalSearchParams } from "expo-router";
import { FlashcardScreen } from "../features/explore/components/FlashcardScreen";
import { ExploreMenuScreen } from "../features/explore/components/ExploreMenuScreen";
import { QuizScreen } from "../features/explore/components/QuizScreen";
import { ReportScreen } from "../features/explore/components/ReportScreen";
import { useExploreSession } from "../features/explore/hooks/useExploreSession";

export default function Explore() {
  const { concursoId } = useLocalSearchParams<{ concursoId: string }>();
  const session = useExploreSession(concursoId);
  const perguntaAtual = session.perguntas[session.indice];
  const flashcardAtual = session.flashcards[session.indice];

  if (session.modo === "menu") {
    return (
      <ExploreMenuScreen
        concursoId={concursoId}
        cargos={session.cargos}
        cargoSelecionado={session.cargoSelecionado}
        onSelectCargo={session.setCargoSelecionado}
        nivelSelecionado={session.nivelSelecionado}
        niveisDoCargo={session.niveisDoCargo}
        disciplinaSelecionada={session.disciplinaSelecionada}
        disciplinasDoCargo={session.disciplinasDoCargo}
        materiaSelecionada={session.materiaSelecionada}
        materiasDaSelecao={session.materiasDaSelecao}
        onSelectNivel={session.setNivelSelecionado}
        onSelectDisciplina={session.setDisciplinaSelecionada}
        onSelectMateria={session.setMateriaSelecionada}
        onStartQuiz={() => session.iniciar("quiz")}
        onStartQuizPorDisciplina={session.iniciarQuizPorDisciplina}
        onStartFlashcards={() => session.iniciar("flashcard")}
      />
    );
  }

  if (session.modo === "quiz" && perguntaAtual) {
    return (
      <QuizScreen
        pergunta={perguntaAtual}
        indice={session.indice}
        totalPerguntas={session.perguntas.length}
        selecionada={session.selecionada}
        respondida={session.respondida}
        onResponder={session.responderQuiz}
        onProxima={session.proxima}
        onFinalizar={session.irParaRelatorio}
      />
    );
  }

  if (session.modo === "flashcard" && flashcardAtual) {
    return (
      <FlashcardScreen
        flashcard={flashcardAtual}
        indice={session.indice}
        totalFlashcards={session.flashcards.length}
        mostrarResposta={session.mostrarRespostaFlash}
        onMostrarResposta={() => session.setMostrarRespostaFlash(true)}
        onProximo={session.proximoFlashcard}
      />
    );
  }

  if (session.modo === "relatorio") {
    return (
      <ReportScreen
        relatorio={session.relatorio}
        onGerarRelatorioPdf={session.gerarRelatorioPdf}
        onVoltarParaMenu={session.voltarParaMenu}
      />
    );
  }

  return null;
}
