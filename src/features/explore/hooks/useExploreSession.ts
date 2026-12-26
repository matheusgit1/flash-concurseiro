import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { buscarConcursoPorId, listarFlashcardsPorConcursoECargo, listarPerguntasDoConcurso } from "@/services/firestoreService";
import type { Flashcard, Pergunta, RespostaUsuario } from "@/types";
import { exportarRelatorioPdf } from "../services/reportPdfService";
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

  const [nivelSelecionado] = useState<string>("");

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

  const iniciar = (tipo: "quiz" | "flashcard") => {
    if (!cargoSelecionado) {
      Alert.alert("Selecione um cargo");
      return;
    }
    if (tipo === "flashcard") {
      void iniciarFlashcards(cargoSelecionado);
      return;
    }
    const filtradas = perguntasBase.filter((p) => p.cargo === cargoSelecionado);
    if (filtradas.length === 0) {
      Alert.alert("Nenhuma pergunta para esse cargo");
      return;
    }
    setPerguntas(embaralhar(filtradas));
    setIndice(0);
    setRespostas([]);
    setSelecionada(null);
    setRespondida(false);
    setMostrarRespostaFlash(false);
    setModo(tipo);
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

  const baixarRelatorio = async () => {
    await exportarRelatorioPdf({
      relatorio,
      concursoId,
      cargoSelecionado,
    });
  };

  return {
    cargos,
    cargoSelecionado,
    setCargoSelecionado,
    nivelSelecionado,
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
    responderQuiz,
    proxima,
    proximoFlashcard,
    irParaRelatorio,
    voltarParaMenu,
    baixarRelatorio,
  };
};
