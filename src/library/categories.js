import { classifyPath, SECTIONS } from './library.js';
import { sortCategories, isUnused } from './category-order.js';
import { sectionFolder } from './song-paths.js';
import { TAG_KEYS, parseDirective, splitTags } from '../chordpro/parser.js';
import { normalize } from '../util/text.js';
import { WRITE_TARGET, DEFAULT_LAYOUT } from '../config.js';

/**
 * Gestión de categorías del modo líder: lo que se calcula sin tocar OneDrive
 * (puro, para poder probarlo). Las acciones están en category-actions.js.
 *
 * Una categoría es un nombre: el de una o varias carpetas (la de las voces y,
 * si la hay, la de batería o metales) y el de las etiquetas {tag: …}.
 */

/**
 * Nombres de carpeta que en la biblioteca ya significan otra cosa («Listas»,
 * «Metales», «Partituras batería»…): no pueden ser categorías.
 */
export function isSpecialName(name, layout = null) {
  if (normalize(name) === normalize(WRITE_TARGET.appDir)) return true;
  return [layout, { ...DEFAULT_LAYOUT, listas: WRITE_TARGET.listsFolder }].some(
    (l) => classifyPath([sectionFolder('voces', l), name, 'x.pro'].filter(Boolean).join('/'), l)?.section !== 'voces',
  );
}

/**
 * Todas las categorías, también las vacías, en su orden:
 * [{ id, label, count, others }] — count: canciones de voces; others: partituras
 * de batería y metales de esa categoría. Sin contar etiquetas como «Partituras
 * batería», que llevan algunas hojas y no son una categoría de verdad.
 */
export function allCategories(lib) {
  const found = new Map();
  const get = (label) => {
    const id = normalize(label);
    if (!found.has(id)) found.set(id, { id, label, count: 0, others: 0 });
    return found.get(id);
  };
  for (const section of SECTIONS) {
    for (const s of lib.songs[section]) {
      for (const id of new Set(s.categories.map(normalize))) {
        const c = get(s.categories.find((x) => normalize(x) === id));
        if (section === 'voces') c.count++;
        else c.others++;
      }
    }
  }
  for (const name of lib.categoryOrder) get(name);
  return sortCategories([...found.values()].filter((c) => c.id && !isSpecialName(c.label)), lib.categoryOrder);
}

/** Sitio de una categoría nueva: la última, pero antes de «No usadas». */
export function insertCategory(names, name) {
  let at = names.length;
  while (at > 0 && isUnused(normalize(names[at - 1]))) at--;
  return [...names.slice(0, at), name, ...names.slice(at)];
}

export const cleanName = (name) => String(name ?? '').replace(/\s+/g, ' ').trim();

/**
 * Error de un nombre de categoría, o null si vale. `existing`: las que ya hay;
 * `own`: id de la que se está renombrando.
 */
export function nameError(name, existing, { own = null, layout = null } = {}) {
  const n = cleanName(name);
  const id = normalize(n);
  if (!n) return 'Escribe un nombre.';
  if (!id) return 'El nombre necesita alguna letra o número.';
  if (n.length > 60) return 'El nombre es demasiado largo.';
  if (/[\\/:*?"<>|#%{}[\],;]/.test(n) || /^[.~]/.test(n) || /\.$/.test(n)) return 'El nombre no puede llevar signos como / : ? " , ; ni empezar o acabar en punto.';
  if (['todas', 'sin categoria'].includes(id)) return `«${n}» ya la usa la app. Elige otro nombre.`;
  if (id !== own && existing.some((c) => c.id === id)) return 'Ya hay una categoría con ese nombre.';
  if (isSpecialName(n, layout)) return `«${n}» es el nombre de una carpeta especial de la app. Elige otro.`;
  return null;
}

const dirOf = (p) => p.split('/').slice(0, -1).join('/');

/**
 * Carpetas de una categoría, sacadas de los archivos del dispositivo:
 * [{ path, section, origin }], las más profundas primero (así se pueden
 * renombrar una a una sin que cambie la ruta de las siguientes). La carpeta de
 * una canción hecha de imágenes no es una categoría.
 */
export function categoryFolders(files, id) {
  const songs = files.filter((f) => SECTIONS.includes(f.section) || f.section === 'metales');
  const mixed = new Set(songs.filter((f) => f.kind !== 'image').map((f) => dirOf(f.path)));
  const out = new Map();
  for (const f of songs) {
    const dirs = f.path.split('/').slice(0, -1);
    const start = (f.origin === 'local' ? 1 : 0) + (f.depth ?? 1);
    const end = mixed.has(dirs.join('/')) ? dirs.length : dirs.length - 1;
    for (let i = start; i < end; i++) {
      if (normalize(dirs[i]) !== id) continue;
      const path = dirs.slice(0, i + 1).join('/');
      out.set(path, { path, section: f.section, origin: f.origin });
    }
  }
  return [...out.values()].sort((a, b) => b.path.split('/').length - a.path.split('/').length);
}

/** Carpeta donde van las canciones de voces de una categoría (la que ya existe o la que se creará). */
export function targetFolder(files, label, layout = null) {
  const own = categoryFolders(files, normalize(label)).filter((f) => f.origin === 'remote' && f.section === 'voces');
  return own.at(-1)?.path ?? [sectionFolder('voces', layout), label].filter(Boolean).join('/');
}

/**
 * Cambia una etiqueta por otra en el texto de una canción (`to` null: la quita).
 * El resto del archivo queda exactamente igual.
 */
export function replaceTag(text, id, to) {
  const out = [];
  for (const line of String(text ?? '').split('\n')) {
    const d = /^\s*\{/.test(line) ? parseDirective(line) : null;
    const meta = d?.name === 'meta' ? /^keywords?[\s:]+(.*)$/i.exec(d.value) : null;
    const value = d && TAG_KEYS.has(d.name) ? d.value : meta?.[1];
    const tags = value === undefined ? [] : splitTags(value);
    if (!tags.some((t) => normalize(t) === id)) {
      out.push(line);
      continue;
    }
    const next = [];
    for (const t of tags) {
      const v = normalize(t) === id ? to : t;
      if (v && !next.some((x) => normalize(x) === normalize(v))) next.push(v);
    }
    if (next.length) out.push(`{${meta ? 'meta: keywords ' : `${d.name}: `}${next.join(', ')}}${line.endsWith('\r') ? '\r' : ''}`);
  }
  return out.join('\n');
}

/** Archivos de texto que llevan la etiqueta de una categoría. */
export const filesWithTag = (files, id) => files.filter((f) => f.kind === 'text' && typeof f.text === 'string' && (f.meta?.tags ?? []).some((t) => normalize(t) === id));

/**
 * De qué categorías sale una canción al moverla: de la de su carpeta o, si está
 * suelta, de su primera etiqueta. Las demás etiquetas las puso alguien a
 * propósito para tenerla en varias categorías, y se respetan.
 */
export function leavesOnMove(song, file) {
  const dirs = song.path.split('/').slice(file?.depth ?? 1, song.kind === 'imageset' ? -2 : -1);
  return dirs.length ? dirs : song.categories.slice(0, 1);
}
