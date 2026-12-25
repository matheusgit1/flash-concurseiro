import * as dotenv from 'dotenv';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  writeBatch
} from 'firebase/firestore';

dotenv.config();

// ============================================================
// CONFIG — variáveis EXPO_PUBLIC_FIREBASE_* do .env
// Requer autenticação anônima ATIVADA no console do Firebase
// (Authentication > Sign-in method > Anonymous) e regras do
// Firestore que aceitem request.auth != null para escrita.
// ============================================================
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Sanity check
const faltando = Object.entries(firebaseConfig)
  .filter(([, v]) => !v)
  .map(([k]) => k);
if (faltando.length) {
  console.error('❌ Envs faltando no .env:', faltando.join(', '));
  process.exit(1);
}

console.log('Firebase Config:', firebaseConfig);
console.log('projeto: ', firebaseConfig.projectId);

// ============================================================
// DADOS DO SEED
// ============================================================
const CONCURSO_ID = 'concurso-teste-2025';
const CONCURSO = {
  nome: 'Concurso Teste 2025',
  ano: 2025,
  aberto: true,
  descricao:
    'Concurso fictício para validação do app. Contém perguntas de múltipla escolha e flashcards de várias naturezas.',
  cargos: ['Analista', 'Técnico', 'Nível Médio'],
  createdAt: new Date().toISOString(),
};



// Formato de cada estudo (ver src/types/index.ts -> Estudo):
// cargo, nivel, disciplina (macro), tema (micro), ordem, topicos[]
/**
 * @typedef {Object} EstudoSeed
 * @property {string} cargo
 * @property {string} nivel
 * @property {string} disciplina
 * @property {string} tema
 * @property {number} ordem
 * @property {{ id: string, titulo: string, conteudo: string }[]} topicos
 */
/** @type {EstudoSeed[]} */
const ESTUDOS_TESTE = [
  {
    cargo: "Analista", nivel: "Médio",
    disciplina: "Português", tema: "Acentuação", ordem: 1,
    topicos: [
      {
        id: "t1", titulo: "Regra geral",
        conteudo: "Acentuam-se as proparoxítonas: lâmpada, médico, árvore.\n\nAs oxítonas terminadas em A, E, O, EM, ENS: café, jacaré, cipó, também, parabéns.",
      },
      {
        id: "t2", titulo: "Paroxítonas terminadas em L, N, R, X, I, U, PS, Ã, ÃO",
        conteudo: "Ex.: fácil, pólen, caráter, tórax, júri, vírus, lápis, ímã, órgão.\n\nDica: memorize o mnemônico 'LINRUX' — todas essas terminações atraem acento na paroxítona.",
      },
      {
        id: "t3", titulo: "Hiatos e ditongos",
        conteudo: "Acentuam-se I e U tônicos em hiato: saída, baú, país.\n\nDitongos abertos ÉI, ÉU, ÓI: herói, papéis, chapéu.",
      },
    ],
  },
  {
    cargo: "Analista", nivel: "Médio",
    disciplina: "Português", tema: "Ortografia", ordem: 2,
    topicos: [
      {
        id: "t1", titulo: "Uso de X e CH",
        conteudo: "Depois de ditongo: caixa, peixe.\n\nPalavras de origem tupi ou africana: xavante, xingar.\n\nDepois de ME: mexer, mexilhão.",
      },
      {
        id: "t2", titulo: "Uso de G e J",
        conteudo: "G antes de E/I: fugir, eleger.\n\nJ em palavras de origem árabe ou africana: jiló, jirau.\n\nTerminações -ÁGIO, -ÍGIO, -UGEM: estágio, vertigem.",
      },
    ],
  },
  {
    cargo: "Analista", nivel: "Superior",
    disciplina: "Direito Constitucional", tema: "Emenda Constitucional", ordem: 1,
    topicos: [
      {
        id: "t1", titulo: "Hipóteses de emenda",
        conteudo: "A Constituição pode ser emendada por:\n\n1. Proposta de um terço, no mínimo, dos membros da Câmara ou do Senado.\n2. Proposta do Presidente da República.\n3. Proposta de mais da metade das Assembleias Legislativas, manifestando-se cada uma pela maioria relativa de seus membros.\n4. Iniciativa popular: 1% do eleitorado nacional, distribuído por pelo menos 5 estados, com pelo menos 3 décimos dos eleitores de cada um deles.",
      },
      {
        id: "t2", titulo: "Limites materiais",
        conteudo: "Não será objeto de deliberação proposta de emenda tendente a abolir:\n\n- a forma federativa de Estado;\n- o voto direto, secreto, universal e periódico;\n- a separação dos Poderes;\n- os direitos e garantias individuais.",
      },
    ],
  },
  {
    cargo: "Escrivão", nivel: "Médio",
    disciplina: "Português", tema: "Conjunções", ordem: 1,
    topicos: [
      {
        id: "t1", titulo: "Coordenativas",
        conteudo: "Aditivas: e, nem, também.\nAdversativas: mas, porém, todavia, contudo.\nAlternativas: ou, ora... ora, quer... quer.\nConclusivas: logo, portanto, então.\nExplicativas: pois, porque, que.",
      },
    ],
  },
  {
    cargo: "Escrivão", nivel: "Superior",
    disciplina: "Direito Penal", tema: "Furto", ordem: 1,
    topicos: [
      {
        id: "t1", titulo: "Art. 155 do CP",
        conteudo: "Subtrair, para si ou para outrem, coisa alheia móvel.\n\nPena: reclusão, de 1 a 4 anos, e multa.\n\n§1º: a pena aumenta-se de um terço, se o crime é praticado durante o repouso noturno.",
      },
      {
        id: "t2", titulo: "Furto qualificado (§4º)",
        conteudo: "Pena: reclusão, de 2 a 8 anos, e multa, se:\n\nI - cometido com destruição ou rompimento de obstáculo;\nII - abuso de confiança;\nIII - fraude;\nIV - escalada ou destreza;\nV - concurso de duas ou mais pessoas.",
      },
    ],
  },
];

// ============================================================
// SEED
// ============================================================
async function seed() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log('🔐 Fazendo login anônimo...');
  await signInAnonymously(auth);
  console.log('✅ Login anônimo OK (uid:', auth.currentUser?.uid, ')');

  console.log('🚀 Iniciando seed no projeto:', firebaseConfig.projectId);

  const batch = writeBatch(db);

  // Concurso — o app busca por where('id', '==', concursoId),
  // então o campo `id` precisa existir dentro do documento.
  const concursoRef = doc(db, 'concursos', CONCURSO_ID);
  batch.set(concursoRef, { ...CONCURSO, id: CONCURSO_ID });

  // Estudos (flashcards/temas)
  ESTUDOS_TESTE.forEach((e) => {
    const ref = doc(collection(db, 'estudos'));
    batch.set(ref, { ...e, id: ref.id, concursoId: CONCURSO_ID });
  });

  await batch.commit();
  console.log(`✅ 1 concurso + ${ESTUDOS_TESTE.length} temas de estudo criados`);

  const porCargo = {};
  ESTUDOS_TESTE.forEach((e) => {
    porCargo[`${e.cargo} / ${e.nivel}`] = (porCargo[`${e.cargo} / ${e.nivel}`] || 0) + 1;
  });
  Object.entries(porCargo).forEach(([cargo, total]) => {
    console.log(`     - ${cargo}: ${total} estudos`);
  });
  console.log('\n🎉 Seed concluído!');
}

seed().catch((err) => {
  console.error('❌ Erro no seed:', err);
  process.exit(1);
});