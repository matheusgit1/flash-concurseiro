import type { RelatorioQuiz, RespostaUsuario } from "@/types";

export const corTaxa = (taxa: number) =>
  taxa >= 0.8 ? "#1f9d55" : taxa >= 0.5 ? "#d68910" : "#c0392b";

export const calcularRelatorio = (respostas: RespostaUsuario[]): RelatorioQuiz => {
  const total = respostas.length;
  const acertos = respostas.filter((r) => r.correta).length;
  const erros = total - acertos;

  const agrupar = (campo: "disciplina" | "materia") => {
    const map: Record<string, { acertos: number; erros: number; total: number }> = {};
    respostas.forEach((r) => {
      const k = (r[campo] as string) || "Sem categoria";
      if (!map[k]) map[k] = { acertos: 0, erros: 0, total: 0 };
      map[k].total++;
      if (r.correta) map[k].acertos++;
      else map[k].erros++;
    });
    return Object.fromEntries(
      Object.entries(map).sort(
        (a, b) => a[1].acertos / a[1].total - b[1].acertos / b[1].total
      )
    );
  };

  return {
    total,
    acertos,
    erros,
    percentualAcerto: total ? (acertos / total) * 100 : 0,
    porNatureza: agrupar("disciplina"),
    porMateria: agrupar("materia"),
  };
};
