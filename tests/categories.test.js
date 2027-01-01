// Gestión de categorías en modo líder (letra inventada).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLibrary, classifyPath, categoriesOf } from '../src/library/library.js';
import { parseOrder, serializeOrder, mergeOrder } from '../src/library/category-order.js';
import { allCategories, insertCategory, nameError, categoryFolders, targetFolder, replaceTag, leavesOnMove } from '../src/library/categories.js';
import { songMeta } from '../src/chordpro/song-doc.js';
import { applyOutbox } from '../src/lists/outbox.js';
import { createOneDriveSource } from '../src/sources/onedrive.js';
import { ConflictError, FolderNotEmptyError, PermissionError } from '../src/sources/errors.js';
import { fakeDrive } from './helpers/fake-drive.js';

const REAL = { root: 'Cancionero', voces: '', bateria: 'Partituras batería', metales: 'Metales', enlaces: 'Enlaces', listas: 'Listas' };
const file = (path, text = '', layout = REAL, origin = 'remote') => {
  const info = classifyPath(path, layout);
  return { path, origin, ...info, text, meta: info.kind === 'text' ? songMeta(text, info.ext) : {} };
};
const files = [
  file('Alabanzas/Uno.pro'),
  file('Himnos/Dos.pro', '{title: Dos}\n{tag: Lentas}'),
  file('Himnos/Con imágenes/1.png'),
  file('No Usadas/Tres.pro'),
  file('Suelta.pro', '{tag: Himnos}'),
  file('Partituras batería/Himnos/Dos.pdf'),
  file('Partituras batería/Navidad/Cuatro.pdf'),
  file('Partituras batería/Cinco.pro', '{tag: Partituras batería}'), // no es una categoría de verdad
];
const order = (names) => file('categorias.json', serializeOrder(names));
const labels = (lib, section = 'voces') => categoriesOf(lib, section).map((c) => c.label);

test('sin orden guardado, alfabético como siempre', () => {
  assert.deepEqual(labels(buildLibrary(files)), ['Todas', 'Alabanzas', 'Himnos', 'Lentas', 'No Usadas', 'Sin categoría']);
});

test('orden del líder: igual en todas las secciones; las nuevas, antes de «No usadas»', () => {
  const lib = buildLibrary([...files, order(['Himnos', 'Bodas', 'Alabanzas', 'No Usadas'])]);
  assert.deepEqual(labels(lib), ['Todas', 'Himnos', 'Bodas', 'Alabanzas', 'Lentas', 'No Usadas', 'Sin categoría']);
  assert.equal(categoriesOf(lib, 'voces').find((c) => c.label === 'Bodas').count, 0);
  assert.deepEqual(categoriesOf(lib, 'bateria').filter((c) => c.count).map((c) => c.label), ['Todas', 'Himnos', 'Lentas', 'Navidad', 'Partituras batería']);
  assert.deepEqual(
    allCategories(lib).map((c) => [c.label, c.count, c.others]),
    [['Himnos', 3, 1], ['Bodas', 0, 0], ['Alabanzas', 1, 0], ['Lentas', 1, 1], ['Navidad', 0, 1], ['No Usadas', 1, 0]],
  );
  // Si el líder sube «No usadas», se respeta.
  assert.equal(labels(buildLibrary([...files, order(['No Usadas', 'Himnos'])]))[1], 'No Usadas');
});

test('archivo del orden: dañado o raro no rompe nada', () => {
  assert.deepEqual(parseOrder('no es json'), []);
  assert.deepEqual(parseOrder('{"categorias": ["A", 3, "a", " B "]}'), ['A', 'B']);
  assert.deepEqual(parseOrder(undefined), []);
  assert.deepEqual(insertCategory(['Himnos', 'No Usadas'], 'Bodas'), ['Himnos', 'Bodas', 'No Usadas']);
});

test('dos líderes a la vez: manda mi orden, sin perder lo que añadió o quitó el otro', () => {
  assert.deepEqual(mergeOrder(['A', 'B', 'C'], ['C', 'B', 'A', 'Mía'], ['A', 'B', 'Suya']), ['B', 'A', 'Mía', 'Suya']);
});

test('el orden pendiente de subir se ve al momento', () => {
  const entry = { key: 'categorias', kind: 'categorias', op: 'save', path: 'categorias.json', text: serializeOrder(['No Usadas', 'Himnos']), status: 'pending', updatedAt: 1 };
  const lib = buildLibrary(applyOutbox(files, [entry]));
  assert.equal(labels(lib)[1], 'No Usadas');
  assert.equal(lib.lists.length, 0);
});

test('nombres que no valen', () => {
  const cats = allCategories(buildLibrary(files));
  const err = (n, o) => nameError(n, cats, { layout: REAL, ...o });
  assert.equal(err('Santa cena'), null);
  assert.match(err('  '), /Escribe/);
  assert.match(err('himnos'), /Ya hay/);
  assert.equal(err('HIMNOS', { own: 'himnos' }), null); // solo cambiar mayúsculas
  for (const n of ['a/b', 'Lentas, suaves', '.oculta', 'x{y}', 'fin.']) assert.match(err(n), /signos/);
  for (const n of ['Listas', 'Metales', 'partituras bateria', 'Enlaces', 'Cancionero Bethel']) assert.match(err(n), /especial/);
  for (const n of ['Todas', 'Sin categoría']) assert.match(err(n), /ya la usa/);
});

test('carpetas de una categoría', () => {
  assert.deepEqual(categoryFolders(files, 'himnos').map((f) => f.path).sort(), ['Himnos', 'Partituras batería/Himnos']);
  assert.deepEqual(categoryFolders(files, 'con imagenes'), []); // canción de imágenes, no categoría
  assert.equal(targetFolder(files, 'himnos', REAL), 'Himnos');
  assert.equal(targetFolder(files, 'Bodas', REAL), 'Bodas');
  assert.equal(targetFolder(files, 'Navidad', REAL), 'Navidad'); // solo existe en batería
  assert.equal(targetFolder([], 'Bodas', null), 'Voces/Bodas'); // demostración
});

test('cambiar una etiqueta deja el resto del archivo intacto', () => {
  const t = '{title: X}\r\n{tag: Himnos}\r\n{tags: Lentas; Himnos, Pascua}\r\n{c: Himnos}\r\n[G]Himnos\r\n';
  assert.equal(replaceTag(t, 'himnos', 'Clásicos'), '{title: X}\r\n{tag: Clásicos}\r\n{tags: Lentas, Clásicos, Pascua}\r\n{c: Himnos}\r\n[G]Himnos\r\n');
  assert.equal(replaceTag(t, 'himnos', null), '{title: X}\r\n{tags: Lentas, Pascua}\r\n{c: Himnos}\r\n[G]Himnos\r\n');
  assert.equal(replaceTag('{meta: keywords Himnos}', 'himnos', 'B'), '{meta: keywords B}');
  assert.equal(replaceTag(t, 'otra', 'B'), t);
});

test('al mover sale de su carpeta (o de su etiqueta si está suelta); las demás etiquetas se quedan', () => {
  const lib = buildLibrary(files);
  const leaves = (id) => leavesOnMove(lib.byId.voces.get(id), files.find((f) => f.path === lib.byId.voces.get(id).path));
  assert.deepEqual(leaves('dos'), ['Himnos']);
  assert.deepEqual(leaves('suelta'), ['Himnos']);
  assert.deepEqual(leaves('con imagenes'), ['Himnos']);
});

test('OneDrive: crear, renombrar, mover y borrar carpetas', async () => {
  const d = fakeDrive({ 'Cancionero/Himnos/Dos.pro': 'dos', 'Cancionero/Suelta.pro': 's', 'Cancionero/Alabanzas/Dos.pro': 'otra', 'Cancionero/Cancionero Bethel/ajustes-lider.json': '{}' });
  const src = createOneDriveSource({ getLayout: () => REAL, fetchFn: d.fetchFn, token: async () => 'T', isOnline: () => true });
  const files = await src.list();
  await src.createFolder('Bodas');
  await src.createFolder('Bodas'); // ya existe: sin error
  assert.ok(d.folders.has('root/Cancionero/Bodas'));

  const old = files.find((f) => f.path === 'Suelta.pro').etag;
  const { etag } = await src.moveSong('Suelta.pro', 'Bodas', { ifMatch: old });
  assert.equal(d.all['root/Cancionero/Bodas/Suelta.pro'], 's');
  assert.ok(!('root/Cancionero/Suelta.pro' in d.all));
  assert.equal((await src.list()).find((f) => f.path === 'Bodas/Suelta.pro').etag, etag); // no hay que volver a descargarla
  await assert.rejects(src.moveSong('Bodas/Suelta.pro', 'Himnos', { ifMatch: old }), (e) => e instanceof ConflictError && e.reason === 'changed');
  await assert.rejects(src.moveSong('Himnos/Dos.pro', 'Alabanzas'), (e) => e instanceof ConflictError && e.reason === 'exists');
  assert.equal(d.all['root/Cancionero/Alabanzas/Dos.pro'], 'otra'); // nunca sobrescribe

  await src.renameFolder('Himnos', 'Clásicos');
  assert.equal(d.all['root/Cancionero/Clásicos/Dos.pro'], 'dos');
  await assert.rejects(src.renameFolder('Clásicos', 'Bodas'), (e) => e.reason === 'exists');

  await assert.rejects(src.removeEmptyFolder('Bodas'), FolderNotEmptyError);
  assert.equal(d.all['root/Cancionero/Bodas/Suelta.pro'], 's');
  await src.createFolder('Vacía');
  await src.removeEmptyFolder('Vacía');
  assert.ok(!d.folders.has('root/Cancionero/Vacía'));
  await src.removeEmptyFolder('Vacía'); // ya no existe: sin error

  // El orden va a la carpeta de la app y vuelve con su ruta lógica
  await src.writeText('categorias.json', serializeOrder(['A']), { ifNoneMatch: '*' });
  assert.ok('root/Cancionero/Cancionero Bethel/categorias.json' in d.all);
  assert.ok((await src.list()).some((f) => f.path === 'categorias.json'));
  // Ni la raíz, ni las listas, ni la carpeta de la app
  for (const p of ['', 'Listas', 'Cancionero Bethel', 'Cancionero Bethel/Listas']) {
    await assert.rejects(src.removeEmptyFolder(p), /no puede cambiar/);
    await assert.rejects(src.renameFolder(p, 'X'), /no puede cambiar/);
  }
});

test('con «Puede ver» no se cambian categorías', async () => {
  const d = fakeDrive({ 'Cancionero/Himnos/Dos.pro': 'dos' }, { readonly: true });
  const src = createOneDriveSource({ getLayout: () => REAL, fetchFn: d.fetchFn, token: async () => 'T', isOnline: () => true });
  await assert.rejects(src.createFolder('Bodas'), PermissionError);
  await assert.rejects(src.renameFolder('Himnos', 'B'), PermissionError);
});
