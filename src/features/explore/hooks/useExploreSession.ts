import { useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import { buscarConcursoPorId, listarFlashcardsPorConcursoECargo, listarPerguntasDoConcurso } from "@/services/firestoreService";
import type { Flashcard, Pergunta, RespostaUsuario } from "@/types";
import { gerarRelatorioPdfArquivo } from "../services/reportPdfService";
import { embaralhar } from "../utils/embaralhar";
import { calcularRelatorio } from "../utils/relatorio";
import type { ExploreMode } from "../types";

export const useExploreSession = (concursoId?: string) => {
  const [cargos, setCargos] = useState<string[]>([]);
  const [cargoSelecionado, setCargoSelecionado] = useState<string>("");
  const [perguntasBase, setPerguntasBase] = useState<Pergunta[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);

  const [perguntas, setPerguntas] = useState<Pergunta[]>([]);
  const [indice, setIndice] = useState(0);
  const [modo, setModo] = useState<ExploreMode>("menu");

  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [respondida, setRespondida] = useState(false);
  const [respostas, setRespostas] = useState<RespostaUsuario[]>([]);
  const [mostrarRespostaFlash, setMostrarRespostaFlash] = useState(false);

  const [nivelSelecionado, setNivelSelecionado] = useState<string>("");
  const [disciplinaSelecionada, setDisciplinaSelecionada] = useState<string>("");
  const [materiaSelecionada, setMateriaSelecionada] = useState<string>("");

  useEffect(() => {
    if (!concursoId) return;
    Promise.all([
      buscarConcursoPorId(concursoId),
      listarPerguntasDoConcurso(concursoId),
    ])
      .then(([concurso, perguntas]) => {
        setPerguntasBase(perguntas);
        const doConcurso = concurso?.cargos ?? [];
        const dasPerguntas = Array.from(new Set(perguntas.map((p) => p.cargo)));
        const uniao = Array.from(new Set([...doConcurso, ...dasPerguntas]));
        setCargos(uniao);
      })
      .catch((e) => console.error("Erro ao carregar:", e));
  }, [concursoId]);

  const niveisDoCargo = useMemo(
    () =>
      Array.from(
        new Set(perguntasBase.filter((p) => p.cargo === cargoSelecionado).map((p) => p.nivel))
      ),
    [perguntasBase, cargoSelecionado]
  );

  const disciplinasDoCargo = useMemo(
    () =>
      Array.from(
        new Set(
          perguntasBase
            .filter(
              (p) =>
                p.cargo === cargoSelecionado &&
                (!nivelSelecionado || p.nivel === nivelSelecionado)
            )
            .map((p) => p.disciplina)
        )
      ),
    [perguntasBase, cargoSelecionado, nivelSelecionado]
  );

  const materiasDaSelecao = useMemo(
    () =>
      Array.from(
        new Set(
          perguntasBase
            .filter(
              (p) =>
                p.cargo === cargoSelecionado &&
                p.disciplina === disciplinaSelecionada &&
                (!nivelSelecionado || p.nivel === nivelSelecionado)
            )
            .map((p) => p.materia)
        )
      ),
    [perguntasBase, cargoSelecionado, disciplinaSelecionada, nivelSelecionado]
  );

  const selecionarCargo = (cargo: string) => {
    setCargoSelecionado(cargo);
    setNivelSelecionado("");
    setDisciplinaSelecionada("");
    setMateriaSelecionada("");
  };

  const selecionarNivel = (nivel: string) =>
    setNivelSelecionado((prev) => (prev === nivel ? "" : nivel));

  const selecionarDisciplina = (disciplina: string) => {
    setDisciplinaSelecionada((prev) => (prev === disciplina ? "" : disciplina));
    setMateriaSelecionada("");
  };

  const selecionarMateria = (materia: string) =>
    setMateriaSelecionada((prev) => (prev === materia ? "" : materia));

  const iniciarFlashcards = async (cargo: string) => {
    if (!concursoId) return;
    try {
      const cards = await listarFlashcardsPorConcursoECargo(concursoId, cargo);
      if (cards.length === 0) {
        Alert.alert("Nenhum flashcard para esse cargo");
        return;
      }
      setFlashcards(embaralhar(cards));
      setIndice(0);
      setRespostas([]);
      setSelecionada(null);
      setRespondida(false);
      setMostrarRespostaFlash(false);
      setModo("flashcard");
    } catch (e) {
      console.error("Erro ao carregar flashcards:", e);
    }
  };

  const iniciarQuiz = (filtro?: {
    nivel?: string;
    disciplina?: string;
    materia?: string;
  }) => {
    const filtradas = perguntasBase.filter(
      (p) =>
        p.cargo === cargoSelecionado &&
        (!filtro?.nivel || p.nivel === filtro.nivel) &&
        (!filtro?.disciplina || p.disciplina === filtro.disciplina) &&
        (!filtro?.materia || p.materia === filtro.materia)
    );
    if (filtradas.length === 0) {
      Alert.alert("Nenhuma pergunta para esse filtro");
      return;
    }
    setPerguntas(embaralhar(filtradas));
    setIndice(0);
    setRespostas([]);
    setSelecionada(null);
    setRespondida(false);
    setMostrarRespostaFlash(false);
    setModo("quiz");
  };

  const iniciar = (tipo: "quiz" | "flashcard") => {
    if (!cargoSelecionado) {
      Alert.alert("Selecione um cargo");
      return;
    }
    if (tipo === "flashcard") {
      void iniciarFlashcards(cargoSelecionado);
      return;
    }
    iniciarQuiz();
  };

  const iniciarQuizPorDisciplina = () => {
    if (!cargoSelecionado) {
      Alert.alert("Selecione um cargo");
      return;
    }
    if (!disciplinaSelecionada) {
      Alert.alert("Selecione uma disciplina");
      return;
    }
    iniciarQuiz({
      nivel: nivelSelecionado || undefined,
      disciplina: disciplinaSelecionada,
      materia: materiaSelecionada || undefined,
    });
  };

  const responderQuiz = (pergunta: Pergunta, letra: string) => {
    if (respondida) return;
    const acertou = letra === pergunta.respostaCorreta;
    setSelecionada(letra);
    setRespondida(true);
    setRespostas((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        perguntaId: pergunta.id,
        concursoId: concursoId!,
        disciplina: pergunta.disciplina,
        materia: pergunta.materia,
        cargo: pergunta.cargo,
        nivel: pergunta.nivel,
        correta: acertou,
        respondidaEm: Date.now(),
      },
    ]);
  };

  const proxima = () => {
    setSelecionada(null);
    setRespondida(false);
    if (indice + 1 < perguntas.length) setIndice(indice + 1);
    else setModo("relatorio");
  };

  const proximoFlashcard = () => {
    setMostrarRespostaFlash(false);
    if (indice + 1 < flashcards.length) setIndice(indice + 1);
    else setModo("menu");
  };

  const irParaRelatorio = () => setModo("relatorio");
  const voltarParaMenu = () => setModo("menu");

  const relatorio = calcularRelatorio(respostas);

  const gerarRelatorioPdf = () =>
    gerarRelatorioPdfArquivo({
      relatorio,
      concursoId,
      cargoSelecionado,
    });

  return {
    cargos,
    cargoSelecionado,
    setCargoSelecionado: selecionarCargo,
    nivelSelecionado,
    setNivelSelecionado: selecionarNivel,
    disciplinaSelecionada,
    setDisciplinaSelecionada: selecionarDisciplina,
    materiaSelecionada,
    setMateriaSelecionada: selecionarMateria,
    niveisDoCargo,
    disciplinasDoCargo,
    materiasDaSelecao,
    perguntas,
    flashcards,
    indice,
    modo,
    selecionada,
    respondida,
    mostrarRespostaFlash,
    setMostrarRespostaFlash,
    relatorio,
    iniciar,
    iniciarQuizPorDisciplina,
    responderQuiz,
    proxima,
    proximoFlashcard,
    irParaRelatorio,
    voltarParaMenu,
    gerarRelatorioPdf,
  };
};
