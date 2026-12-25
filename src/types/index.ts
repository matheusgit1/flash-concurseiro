export interface Concurso {
  id?: string;
  nome: string;
  ano: number;
  aberto: boolean;
  descricao: string;
  cargos: string[];
}

export interface Pergunta {
  id: string;
  concursoId: string;
  cargo: string;
  nivel: string;
  disciplina: string;   // macro: "Português", "Direito Penal"...
  materia: string;      // micro: "Acentuação", "Furto"...
  enunciado: string;
  alternativas: { A: string; B: string; C: string; D: string; E?: string };
  respostaCorreta: "A" | "B" | "C" | "D" | "E";
  explicacao?: string;
}

export interface RespostaUsuario {
  id: string;              // gerado local (timestamp + random)
  perguntaId: string;
  concursoId: string;
  disciplina: string;
  materia: string;
  cargo: string;
  nivel: string;
  correta: boolean;
  respondidaEm: number;    // Date.now()
}

export type RelatorioQuiz = {
  total: number;
  acertos: number;
  erros: number;
  percentualAcerto: number;
  porNatureza: Record<string, { acertos: number; erros: number; total: number }>;
  porMateria: Record<string, { acertos: number; erros: number; total: number }>;
};