import { normalize, compareEs } from '../util/text.js';

/**
 * Orden de las categorías, común a toda la banda. Se guarda en
 * `Cancionero Bethel/categorias.json` (ruta lógica `categorias.json`):
 *   { "version": 1, "categorias": ["Alabanzas", "Himnos", …] }
 * También recuerda las categorías recién creadas que aún no tienen canciones.
 * Sin ese archivo, el orden es el de siempre (alfabético). Todo es puro.
 */
export const ORDER_FILE = 'categorias.json';

/** Nombres sin repetir (se comparan sin mayúsculas ni tildes). */
export function uniqueNames(names) {
  const seen = new Set();
  return names.filter((n) => {
    const id = normalize(n);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/** Nombres guardados en el archivo; [] si falta o no se entiende. */
export function parseOrder(text) {
  try {
    const list = JSON.parse(text)?.categorias;
    return Array.isArray(list) ? uniqueNames(list.filter((n) => typeof n === 'string').map((n) => n.trim())) : [];
  } catch {
    return [];
  }
}

export const serializeOrder = (names) => JSON.stringify({ version: 1, categorias: uniqueNames(names) }, null, 2) + '\n';

/** Categorías de canciones que no se usan («No usadas», «Sin usar»…). */
export const isUnused = (id) => /^(no usad|sin usar|no se usan|descartad)/.test(id);

/**
 * Ordena [{ id, label, … }]. Las que no están en el orden guardado (carpetas
 * nuevas creadas en OneDrive) van por orden alfabético detrás de las demás,
 * pero antes de «No usadas» si esta sigue al final.
 */
export function sortCategories(cats, order = []) {
  const alpha = (a, b) => isUnused(a.id) - isUnused(b.id) || compareEs(a.label, b.label);
  const pos = new Map(order.map((n, i) => [normalize(n), i]));
  const known = cats.filter((c) => pos.has(c.id)).sort((a, b) => pos.get(a.id) - pos.get(b.id));
  const fresh = cats.filter((c) => !pos.has(c.id)).sort(alpha);
  let at = known.length;
  while (at > 0 && isUnused(known[at - 1].id)) at--;
  return [...known.slice(0, at), ...fresh.filter((c) => !isUnused(c.id)), ...known.slice(at), ...fresh.filter((c) => isUnused(c.id))];
}

/**
 * Junta mi orden con el que haya guardado otra persona mientras tanto:
 * manda el mío, pero se respetan las categorías que ella añadió o quitó.
 *  base: lo que había cuando empecé; mine: el mío; theirs: lo que hay ahora
 */
export function mergeOrder(base, mine, theirs) {
  const ids = (l) => new Set(l.map(normalize));
  const [inBase, inTheirs] = [ids(base), ids(theirs)];
  const kept = mine.filter((n) => !inBase.has(normalize(n)) || inTheirs.has(normalize(n)));
  return uniqueNames([...kept, ...theirs.filter((n) => !inBase.has(normalize(n)))]);
}
