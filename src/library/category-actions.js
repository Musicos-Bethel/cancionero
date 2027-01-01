import { state, currentSource, reloadLibrary, emitChange } from '../state.js';
import * as db from '../db.js';
import { saveCategoryOrder } from '../lists/outbox-runner.js';
import { songMeta } from '../chordpro/song-doc.js';
import { normalize, splitPath } from '../util/text.js';
import { allCategories, categoryFolders, targetFolder, replaceTag, filesWithTag, leavesOnMove, insertCategory } from './categories.js';
import { libraryErrorText } from './save-song.js';
import { ConflictError } from '../sources/errors.js';

/**
 * Cambios de categorías desde el modo líder (decidido por Nathanael el
 * 01/01/2027): son carpetas de verdad en OneDrive, así SongBook ve lo mismo.
 * Lo que cambia allí se cambia a la vez en el dispositivo, sin volver a
 * descargar nada. Ordenar funciona sin conexión; lo demás la necesita.
 */

/** ¿Permite el origen actual cambiar categorías? */
export const canManageCategories = (source = currentSource()) => !!source?.canManageFolders;

const layoutNow = () => currentSource().layout?.() ?? null;
const names = () => allCategories(state.library).map((c) => c.label);

/**
 * Ejecuta un cambio sin que se cruce con una sincronización ni con una
 * actualización de la app, y deja la biblioteca al día aunque falle a medias.
 */
async function exclusive(fn) {
  if (state.busy) throw new Error('Hay otro cambio en marcha. Espera a que termine.');
  state.busy = true;
  const wasDirty = state.editingDirty;
  state.editingDirty = true; // la app no se actualiza sola a mitad
  try {
    while (state.sync.running) await new Promise((r) => setTimeout(r, 100));
    return await fn();
  } finally {
    state.busy = false;
    state.editingDirty = wasDirty;
    await reloadLibrary();
    emitChange('editing');
  }
}

export const reorderCategories = (order) => saveCategoryOrder(order);

export async function createCategory(name) {
  const order = insertCategory(names(), name);
  await exclusive(() => currentSource().createFolder(targetFolder(state.files, name, layoutNow())));
  await saveCategoryOrder(order);
}

/** Guarda el texto nuevo de un archivo (en OneDrive si es compartido) y su copia del dispositivo. */
async function rewrite(file, text) {
  let etag = file.etag;
  if (file.origin === 'remote') ({ etag } = await currentSource().writeSong(file.path, text, { ifMatch: file.etag }));
  await db.putFiles([{ ...file, text, etag, size: text.length, meta: songMeta(text, file.ext) }]);
}

/**
 * Cambia el nombre de una categoría: sus carpetas (voces, batería, metales) y
 * las etiquetas de las canciones. Devuelve los títulos de las canciones cuya
 * etiqueta no se ha podido cambiar.
 */
export async function renameCategory(cat, name) {
  const order = names().map((n) => (normalize(n) === cat.id ? name : n));
  const failed = [];
  let changed = false;
  const work = async () => {
    const source = currentSource();
    const folders = categoryFolders(state.files, cat.id).filter((f) => f.path.split('/').pop() !== name);
    for (const f of folders) {
      if (f.origin === 'remote') await source.renameFolder(f.path, name);
      changed = true;
      const to = [...f.path.split('/').slice(0, -1), name].join('/');
      const inside = (await db.getAllFiles()).filter((x) => x.path.startsWith(f.path + '/'));
      await db.moveFiles(inside.map((x) => ({ from: x.path, record: { ...x, path: to + x.path.slice(f.path.length) } })));
    }
    // Una categoría vacía: su carpeta existe en OneDrive, pero la app no la ve.
    if (!categoryFolders(state.files, cat.id).some((f) => f.origin === 'remote') && !cat.count && !cat.others) {
      const old = targetFolder(state.files, cat.label, layoutNow());
      try {
        await source.renameFolder(old, name);
      } catch (e) {
        if (!(e instanceof ConflictError && e.reason === 'deleted')) throw e;
        await source.createFolder(targetFolder(state.files, name, layoutNow()));
      }
    }
    for (const f of filesWithTag(await db.getAllFiles(), cat.id)) {
      try {
        await rewrite(f, replaceTag(f.text, cat.id, name));
      } catch (e) {
        if (e.name === 'OfflineError' || e.name === 'PermissionError' || e.name === 'LoginRequiredError') throw e;
        failed.push(f.meta?.title || splitPath(f.path).base);
      }
    }
  };
  try {
    await exclusive(work);
  } catch (e) {
    // Si se quedó a medias, el nombre nuevo conserva al menos su sitio en el orden.
    if (changed) await saveCategoryOrder(order);
    throw e;
  }
  await saveCategoryOrder(order);
  return failed;
}

/** Elimina una categoría sin canciones (y su carpeta, si está vacía también en OneDrive). */
export async function deleteCategory(cat) {
  const order = names().filter((n) => normalize(n) !== cat.id);
  await exclusive(() => currentSource().removeEmptyFolder(targetFolder(state.files, cat.label, layoutNow())));
  await saveCategoryOrder(order);
}

/** ¿Se puede mover esta canción? (las «Local» aún no están en OneDrive) */
export const canMoveSong = (song) => song.origin === 'remote';

/**
 * Mueve canciones a una categoría. Si una falla, sigue con las demás.
 * Devuelve { moved, failed: [{ title, error }] }.
 */
export async function moveSongs(songs, cat, onProgress) {
  const order = names(); // incluye la categoría de la que salen, aunque se quede vacía
  const failed = [];
  let moved = 0;
  await exclusive(async () => {
    const source = currentSource();
    const folder = targetFolder(state.files, cat.label, layoutNow());
    for (const [i, song] of songs.entries()) {
      onProgress?.(i + 1, songs.length);
      try {
        await moveOne(source, song, folder, cat);
        moved++;
      } catch (e) {
        failed.push({ title: song.title, error: libraryErrorText(e) });
        // Sin conexión, sesión o permiso fallarían todas igual.
        if (['OfflineError', 'PermissionError', 'LoginRequiredError'].includes(e.name)) break;
      }
    }
  });
  await saveCategoryOrder(order);
  return { moved, failed };
}

async function moveOne(source, song, folder, cat) {
  const records = new Map((await db.getAllFiles()).map((f) => [f.path, f]));
  const first = records.get(song.path);
  if (!first) throw new ConflictError('deleted', song.path);
  const leaves = leavesOnMove(song, first).map(normalize);
  const set = song.kind === 'imageset';
  const from = set ? splitPath(song.path).dir : song.path;
  const to = `${folder}/${from.split('/').pop()}`;
  let file = first;
  if (from !== to) {
    const { etag } = await source.moveSong(from, folder, { ifMatch: set ? undefined : first.etag });
    const moves = song.paths
      .filter((p) => records.has(p))
      .map((p) => ({ from: p, record: { ...records.get(p), path: to + p.slice(from.length), etag: set ? records.get(p).etag : etag ?? records.get(p).etag } }));
    await db.moveFiles(moves);
    file = moves[0].record;
  }
  if (file.kind !== 'text') return;
  let text = file.text;
  for (const id of leaves) if (id !== cat.id) text = replaceTag(text, id, null);
  if (text !== file.text) await rewrite(file, text);
}
