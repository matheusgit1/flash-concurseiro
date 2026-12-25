import * as dotenv from 'dotenv';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
  writeBatch,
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



// Formato de cada pergunta (somente múltipla escolha):
// cargo, nivel, disciplina (macro), materia (micro), enunciado,
// alternativas { A, B, C, D }, respostaCorreta ('A'..'D'), explicacao
/**
 * @typedef {Object} PerguntaSeed
 * @property {string} cargo
 * @property {string} nivel
 * @property {string} disciplina
 * @property {string} materia
 * @property {string} enunciado
 * @property {{ A: string, B: string, C: string, D: string }} alternativas
 * @property {'A' | 'B' | 'C' | 'D'} respostaCorreta
 * @property {string} explicacao
 */
/** @type {PerguntaSeed[]} */
const PERGUNTAS = [
  // ---------- ANALISTA ----------
  {
    cargo: 'Analista',
    nivel: 'Superior',
    disciplina: 'Direito Constitucional',
    materia: 'Soberania popular',
    enunciado:
      'Segundo a Constituição Federal de 1988, a soberania popular será exercida pelo sufrágio universal e pelo voto direto e secreto, com valor igual para todos, mediante:',
    alternativas: {
      A: 'Plebescito, referendo e iniciativa popular.',
      B: 'Plebescito, referendo, iniciativa popular e ação popular.',
      C: 'Referendo, iniciativa popular e mandado de segurança.',
      D: 'Plebescito, referendo, iniciativa popular e veto popular.',
    },
    respostaCorreta: 'A',
    explicacao:
      'O art. 14, §1º da CF/88 prevê três instrumentos de participação popular: plebiscito, referendo e iniciativa popular.',
  },
  {
    cargo: 'Analista',
    nivel: 'Superior',
    disciplina: 'Direito Constitucional',
    materia: 'Direitos sociais',
    enunciado: 'São direitos sociais previstos no art. 6º da CF/88, EXCETO:',
    alternativas: {
      A: 'Educação, saúde, alimentação.',
      B: 'Trabalho, moradia, transporte.',
      C: 'Lazer, segurança, previdência social.',
      D: 'Propriedade privada, livre iniciativa, defesa do consumidor.',
    },
    respostaCorreta: 'D',
    explicacao:
      'Propriedade privada, livre iniciativa e defesa do consumidor são fundamentos da ordem econômica (art. 170), não direitos sociais do art. 6º.',
  },
  {
    cargo: 'Analista',
    nivel: 'Superior',
    disciplina: 'Português',
    materia: 'Orações subordinadas adjetivas',
    enunciado:
      'Em "O aluno que estudou passou", o termo "que estudou" exerce função de:',
    alternativas: {
      A: 'Adjunto adnominal.',
      B: 'Oração subordinada adjetiva restritiva.',
      C: 'Oração subordinada adjetiva explicativa.',
      D: 'Aposto.',
    },
    respostaCorreta: 'B',
    explicacao:
      '"Que estudou" é uma oração subordinada adjetiva que restringe o substantivo "aluno" (sem vírgulas, portanto restritiva).',
  },
  {
    cargo: 'Analista',
    nivel: 'Superior',
    disciplina: 'Raciocínio Lógico',
    materia: 'Silogismos',
    enunciado: 'Se todo A é B e algum B é C, é correto afirmar que:',
    alternativas: {
      A: 'Todo A é C.',
      B: 'Algum A é C.',
      C: 'Nenhum A é C.',
      D: 'Não é possível afirmar que algum A é C.',
    },
    respostaCorreta: 'D',
    explicacao:
      'O "algum B" que é C pode não ser nenhum dos A, pois a interseção entre A e C não é garantida.',
  },
  {
    cargo: 'Analista',
    nivel: 'Superior',
    disciplina: 'Direito Administrativo',
    materia: 'Princípios da Administração',
    enunciado:
      'Sobre os princípios da Administração Pública previstos no art. 37 da CF/88, assinale a alternativa correta:',
    alternativas: {
      A: 'Legalidade, impessoalidade, moralidade, publicidade e eficiência.',
      B: 'Legalidade, impessoalidade, moralidade, publicidade e economicidade.',
      C: 'Legalidade, pessoalidade, moralidade, publicidade e eficiência.',
      D: 'Legalidade, impessoalidade, razoabilidade, publicidade e eficiência.',
    },
    respostaCorreta: 'A',
    explicacao:
      'O art. 37, caput, da CF/88 lista expressamente: legalidade, impessoalidade, moralidade, publicidade e eficiência.',
  },

  // ---------- TÉCNICO ----------
  {
    cargo: 'Técnico',
    nivel: 'Técnico',
    disciplina: 'Informática',
    materia: 'Planilhas — Excel',
    enunciado:
      'No Excel, qual função retorna a média aritmética de um intervalo de células?',
    alternativas: {
      A: 'SOMA()',
      B: 'MED()',
      C: 'MÉDIA()',
      D: 'CONT.SE()',
    },
    respostaCorreta: 'C',
    explicacao:
      'MÉDIA() calcula a média aritmética. SOMA() soma, MED() é a mediana e CONT.SE() conta células conforme um critério.',
  },
  {
    cargo: 'Técnico',
    nivel: 'Técnico',
    disciplina: 'Informática',
    materia: 'Redes — Protocolos',
    enunciado:
      'Qual protocolo é utilizado para transferência de arquivos entre cliente e servidor?',
    alternativas: {
      A: 'HTTP',
      B: 'FTP',
      C: 'SMTP',
      D: 'SSH',
    },
    respostaCorreta: 'B',
    explicacao:
      'FTP (File Transfer Protocol) foi criado para transferência de arquivos. HTTP serve páginas web, SMTP envia e-mails e SSH acessa sistemas remotamente.',
  },
  {
    cargo: 'Técnico',
    nivel: 'Técnico',
    disciplina: 'Português',
    materia: 'Acentuação',
    enunciado:
      'Assinale a alternativa em que todas as palavras estão corretamente acentuadas:',
    alternativas: {
      A: 'Herói, heróico, jóvem.',
      B: 'Herói, heroico, jovem.',
      C: 'Herói, heróico, jovem.',
      D: 'Heroi, heroico, jóvem.',
    },
    respostaCorreta: 'B',
    explicacao:
      '"Heroico" e "jovem" são paroxítonas terminadas em ditongo (sem acento); "herói" é paroxítona terminada em ditongo tônico.',
  },
  {
    cargo: 'Técnico',
    nivel: 'Técnico',
    disciplina: 'Matemática',
    materia: 'Juros simples',
    enunciado:
      'Um investimento de R$ 1.000,00 a juros simples de 2% ao mês, após 5 meses, rende:',
    alternativas: {
      A: 'R$ 100,00',
      B: 'R$ 102,00',
      C: 'R$ 110,00',
      D: 'R$ 120,00',
    },
    respostaCorreta: 'A',
    explicacao:
      'J = C × i × t = 1000 × 0,02 × 5 = R$ 100,00.',
  },

  // ---------- NÍVEL MÉDIO ----------
  {
    cargo: 'Nível Médio',
    nivel: 'Médio',
    disciplina: 'Atualidades',
    materia: 'Meio ambiente e clima',
    enunciado:
      'Qual país sediou a COP28, conferência da ONU sobre mudanças climáticas, em 2023?',
    alternativas: {
      A: 'Egito',
      B: 'Emirados Árabes Unidos',
      C: 'Escócia',
      D: 'Brasil',
    },
    respostaCorreta: 'B',
    explicacao:
      'A COP28 foi realizada em Dubai, nos Emirados Árabes Unidos, em novembro–dezembro de 2023.',
  },
  {
    cargo: 'Nível Médio',
    nivel: 'Médio',
    disciplina: 'Português',
    materia: 'Conjunções',
    enunciado:
      'Em "Ele chegou cedo, mas saiu tarde", a conjunção "mas" introduz ideia de:',
    alternativas: {
      A: 'Adição',
      B: 'Oposição',
      C: 'Conclusão',
      D: 'Explicação',
    },
    respostaCorreta: 'B',
    explicacao:
      '"Mas" é conjunção adversativa e introduz ideia de oposição/contraste entre as orações.',
  },
  {
    cargo: 'Nível Médio',
    nivel: 'Médio',
    disciplina: 'Matemática',
    materia: 'Porcentagem',
    enunciado: 'Qual o resultado de 15% de 200?',
    alternativas: {
      A: '15',
      B: '20',
      C: '30',
      D: '45',
    },
    respostaCorreta: 'C',
    explicacao: '15% de 200 = 0,15 × 200 = 30.',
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

  // 1) Cria/atualiza o concurso
  const concursoRef = doc(db, 'concursos', CONCURSO_ID);
  console.log('📚 Criando/atualizando concurso:', CONCURSO_ID);
  await setDoc(concursoRef, { ...CONCURSO, id: CONCURSO_ID }, { merge: true });
  console.log('✅ Concurso salvo.');

  // 2) Apaga perguntas antigas desse concurso (idempotência)
  console.log('🧹 Limpando perguntas antigas do concurso...');
  const qAntigas = query(
    collection(db, 'perguntas'),
    where('concursoId', '==', CONCURSO_ID)
  );
  const snapAntigas = await getDocs(qAntigas);
  if (!snapAntigas.empty) {
    const batchDel = writeBatch(db);
    snapAntigas.docs.forEach((d) => batchDel.delete(d.ref));
    await batchDel.commit();
    console.log(`🗑️  ${snapAntigas.size} pergunta(s) antiga(s) removida(s).`);
  } else {
    console.log('   Nenhuma pergunta antiga encontrada.');
  }

  // 3) Insere as perguntas em lote (batch)
  console.log(`📝 Inserindo ${PERGUNTAS.length} perguntas...`);
  const batch = writeBatch(db);
  const perguntasCol = collection(db, 'perguntas');

  PERGUNTAS.forEach((p) => {
    const ref = doc(perguntasCol); // ID automático
    batch.set(ref, {
      ...p,
      concursoId: CONCURSO_ID,
      createdAt: new Date().toISOString(),
    });
  });

  await batch.commit();
  console.log(`✅ ${PERGUNTAS.length} perguntas inseridas com sucesso.`);

  // 4) Resumo
  const porCargo = PERGUNTAS.reduce((acc, p) => {
    acc[p.cargo] = (acc[p.cargo] ?? 0) + 1;
    return acc;
  }, {});

  console.log('\n📊 Resumo do seed:');
  console.log('   Concurso:', CONCURSO.nome, `(${CONCURSO.ano})`);
  console.log('   Cargos:', CONCURSO.cargos.join(', '));
  console.log('   Perguntas por cargo:');
  Object.entries(porCargo).forEach(([cargo, total]) => {
    console.log(`     - ${cargo}: ${total} pergunta(s)`);
  });
  console.log('\n🎉 Seed concluído!');
}

seed().catch((err) => {
  console.error('❌ Erro no seed:', err);
  process.exit(1);
});