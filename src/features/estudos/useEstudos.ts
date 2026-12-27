import { useEffect, useState } from "react";
import type { Estudo } from "@/types";
import { filtrarEstudos, listarEstudosDoConcurso } from "@/services/estudoService";

export const useEstudos = (concursoId?: string, cargo?: string, nivel?: string) => {
  const [estudos, setEstudos] = useState<Estudo[]>([]);
  const [loading, setLoading] = useState(() => Boolean(concursoId));

  useEffect(() => {
    if (!concursoId) return;
    let ativo = true;
    listarEstudosDoConcurso(concursoId)
      .then((todos) => {
        if (ativo) setEstudos(filtrarEstudos(todos, cargo, nivel));
      })
      .catch((e) => {
        if (ativo) console.error("Erro ao carregar estudos:", e);
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });
    return () => {
      ativo = false;
    };
  }, [concursoId, cargo, nivel]);

  return { estudos, loading };
};
