// src/services/estudoService.ts
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";
import { Estudo } from "@/types";

export const listarEstudosDoConcurso = async (
  concursoId: string
): Promise<Estudo[]> => {
  const ref = collection(db, "estudos");
  const q = query(ref, where("concursoId", "==", concursoId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Estudo));
};

/** Filtra em memória por cargo e nível (mesma estratégia das perguntas). */
export const filtrarEstudos = (
  estudos: Estudo[],
  cargo?: string,
  nivel?: string
): Estudo[] =>
  estudos.filter(
    (e) =>
      (!cargo || e.cargo === cargo) &&
      (!nivel || e.nivel === nivel)
  );