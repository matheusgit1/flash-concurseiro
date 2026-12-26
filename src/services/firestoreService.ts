import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Concurso, Flashcard, Pergunta } from '../types';

export const getConcursos = async (): Promise<Concurso[]> => {
  const q = query(collection(db, 'concursos'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Concurso));
};

export const getPerguntasPorConcursoECargo = async (
  concursoId: string, 
  cargo: string
): Promise<Pergunta[]> => {
  const q = query(
    collection(db, 'perguntas'),
    where('concursoId', '==', concursoId),
    where('cargo', '==', cargo)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Pergunta));
};


// buscarConcursoPorId, listarPerguntasDoConcurso 
export const buscarConcursoPorId = async (id: string): Promise<Concurso | null> => {
  const doc = await getDocs(query(collection(db, 'concursos'), where('id', '==', id)));
  return doc.empty ? null : ({ id: doc.docs[0].id, ...doc.docs[0].data() } as Concurso);
};

export const listarPerguntasDoConcurso = async (concursoId: string): Promise<Pergunta[]> => {
  const q = query(collection(db, 'perguntas'), where('concursoId', '==', concursoId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Pergunta));
};

export const listarFlashcardsPorConcursoECargo = async (
  concursoId: string,
  cargo: string
): Promise<Flashcard[]> => {
  const q = query(
    collection(db, 'flashcards'),
    where('concursoId', '==', concursoId),
    where('cargo', '==', cargo)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Flashcard));
};