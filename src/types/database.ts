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