import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initFirebase } from './lib/firebase.js';
import { makeId, refDoc, upsertMany } from './lib/upsert.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Args: <concursoId> <relPath>
// ex.: yarn seed:conteudo receita-federal-2026 portugues/compreensao-interpretacao
const [, , concursoId, relPath] = process.argv;
if (!concursoId || !relPath) {
  console.error('Uso: node scripts/seed-conteudo.js <concursoId> <relPath>');
  console.error('Ex.: node scripts/seed-conteudo.js receita-federal-2026 portugues/compreensao-interpretacao');
  process.exit(1);
}

const caminho = resolve(__dirname, 'data', `${relPath}.json`);
const conteudo = JSON.parse(readFileSync(caminho, 'utf8'));

async function main() {
  const { db } = await initFirebase();
  const { disciplina, tema, ordem, perguntas = [], flashcards = [], estudos = [] } = conteudo;

  console.log(`\n📚 Semeando: ${disciplina} › ${tema}`);
  console.log(`   concursoId: ${concursoId}`);

  const items = [];

  // --- Perguntas ---
  perguntas.forEach((p) => {
    const id = makeId(concursoId, disciplina, tema, 'q', p.id);
    items.push({
      ref: refDoc(db, 'perguntas', id),
      data: {
        id,
        concursoId,
        disciplina,
        materia: tema,
        cargo: p.cargo,
        nivel: p.nivel,
        enunciado: p.enunciado,
        alternativas: p.alternativas,
        respostaCorreta: p.respostaCorreta,
        explicacao: p.explicacao ?? '',
      },
    });
  });

  // --- Flashcards ---
  flashcards.forEach((f) => {
    const id = makeId(concursoId, disciplina, tema, 'f', f.id);
    items.push({
      ref: refDoc(db, 'flashcards', id),
      data: {
        id,
        concursoId,
        disciplina,
        materia: tema,
        cargo: f.cargo,
        nivel: f.nivel,
        frente: f.frente,
        verso: f.verso,
      },
    });
  });

  // --- Estudos (1 doc por tema, com tópicos) ---
  estudos.forEach((e, i) => {
    const id = makeId(concursoId, disciplina, tema, 'e', String(e.ordem ?? ordem ?? i + 1));
    items.push({
      ref: refDoc(db, 'estudos', id),
      data: {
        id,
        concursoId,
        disciplina,
        tema,
        ordem: e.ordem ?? ordem ?? i + 1,
        cargo: e.cargo,
        nivel: e.nivel,
        topicos: e.topicos,
      },
    });
  });

  if (items.length === 0) {
    console.warn('⚠️  Nada para semear nesse arquivo.');
    return;
  }

  await upsertMany(db, items);

  console.log(`\n✅ Conteúdo semeado:`);
  console.log(`   ${perguntas.length} pergunta(s)`);
  console.log(`   ${flashcards.length} flashcard(s)`);
  console.log(`   ${estudos.length} tema(s) de estudo`);
}

main().catch((e) => { console.error('❌', e); process.exit(1); });