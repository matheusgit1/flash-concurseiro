import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initFirebase } from './lib/firebase.js';
import { refDoc, slug, upsertMany } from './lib/upsert.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const caminho = resolve(__dirname, 'data/concursos/receita-federal-2026.json');
const concurso = JSON.parse(readFileSync(caminho, 'utf8'));

async function main() {
  const { db } = await initFirebase();

  const id = concurso.id || slug(concurso.nome);
  const ref = refDoc(db, 'concursos', id);
  await upsertMany(db, [{ ref, data: { ...concurso, id } }]);

  console.log(`\n✅ Concurso cadastrado/atualizado:`);
  console.log(`   id:    ${id}`);
  console.log(`   nome:  ${concurso.nome}`);
  console.log(`   cargos: ${concurso.cargos.join(', ')}`);
  console.log(`\n📌 Use este id nos scripts de conteúdo:`);
  console.log(`   yarn seed:conteudo ${id} portugues/compreensao-interpretacao\n`);
}

main().catch((e) => { console.error('❌', e); process.exit(1); });