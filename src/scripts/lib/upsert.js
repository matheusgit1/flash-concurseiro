import { doc, writeBatch } from 'firebase/firestore';

export const slug = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();

/** Gera ID determinístico a partir de partes. */
export const makeId = (...partes) => partes.map(slug).join('__');

/**
 * Faz upsert de vários docs em batches de até 450.
 * @param {Firestore} db
 * @param {{ ref: DocumentReference, data: object }[]} items
 */
export async function upsertMany(db, items) {
  const CHUNK = 450;
  let total = 0;
  for (let i = 0; i < items.length; i += CHUNK) {
    const batch = writeBatch(db);
    items.slice(i, i + CHUNK).forEach(({ ref, data }) => batch.set(ref, data, { merge: true }));
    await batch.commit();
    total += Math.min(CHUNK, items.length - i);
    console.log(`   · ${total}/${items.length} gravados`);
  }
  return total;
}

export const refDoc = (db, col, id) => doc(db, col, id);