import { RespostaUsuario } from "@/types/database";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "respostas_usuario_v1";

export const registrarResposta = async (r: RespostaUsuario) => {
  const raw = await AsyncStorage.getItem(KEY);
  const lista: RespostaUsuario[] = raw ? JSON.parse(raw) : [];
  lista.push(r);
  await AsyncStorage.setItem(KEY, JSON.stringify(lista));
};

export const listarRespostas = async (): Promise<RespostaUsuario[]> => {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
};

export type StatItem = {
  chave: string;      // nome da disciplina ou matéria
  total: number;
  acertos: number;
  erros: number;
  taxaAcerto: number; // 0..1
};

const agrupar = (
  respostas: RespostaUsuario[],
  campo: "disciplina" | "materia"
): StatItem[] => {
  const map = new Map<string, { total: number; acertos: number }>();
  respostas.forEach((r) => {
    const k = r[campo] || "Sem categoria";
    const cur = map.get(k) ?? { total: 0, acertos: 0 };
    cur.total += 1;
    if (r.correta) cur.acertos += 1;
    map.set(k, cur);
  });
  return Array.from(map.entries())
    .map(([chave, v]) => ({
      chave,
      total: v.total,
      acertos: v.acertos,
      erros: v.total - v.acertos,
      taxaAcerto: v.acertos / v.total,
    }))
    .sort((a, b) => a.taxaAcerto - b.taxaAcerto); // piores primeiro
};

export const estatisticasPorDisciplina = async (): Promise<StatItem[]> =>
  agrupar(await listarRespostas(), "disciplina");

export const estatisticasPorMateria = async (): Promise<StatItem[]> =>
  agrupar(await listarRespostas(), "materia");