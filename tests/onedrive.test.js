import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOneDriveSource } from '../src/sources/onedrive.js';
import { authorizeUrl, pkceChallenge, scopes, sessionFromTokens } from '../src/sources/onedrive-auth.js';
import { ConflictError, FolderNotFoundError, OfflineError, PermissionError, SharedFolderError } from '../src/sources/errors.js';
import { classifyPath } from '../src/library/library.js';
import { fakeDrive } from './helpers/fake-drive.js';

const G = 'https://graph.microsoft.com/v1.0';

const make = (drive, layout = { root: 'Cancionero', voces: 'Voces', bateria: 'Bateria', metales: 'Metales', enlaces: 'Enlaces' }, extra = {}) =>
  createOneDriveSource({ getLayout: () => layout, fetchFn: drive.fetchFn, token: async () => 'TOKEN', isOnline: () => true, ...extra });

test('lista la biblioteca y las listas de la carpeta de la app', async () => {
  const d = fakeDrive(
    { 'Cancionero/Voces/Castillo.cho': '{title: Castillo}', 'Cancionero/Voces/Navidad/Noche.cho': 'x', 'Cancionero/Bateria/Castillo.pdf': 'pdf', 'Cancionero/Listas/Vieja.txt': 'no', 'Otra/x.cho': 'no' },
    { app: { 'Listas/2026-11-29 Domingo.txt': 'nombre: Domingo', 'ajustes-lider.json': '{}' } },
  );
  const src = make(d);
  const files = (await src.list()).map((f) => f.path).sort();
  assert.deepEqual(files, ['Bateria/Castillo.pdf', 'Listas/2026-11-29 Domingo.txt', 'Voces/Castillo.cho', 'Voces/Navidad/Noche.cho', 'ajustes-lider.json']);
  assert.ok(d.calls.filter((c) => c.url.startsWith(G)).every((c) => c.headers.Authorization === 'Bearer TOKEN'));
  // Se clasifican con la estructura de carpetas
  const layout = src.layout();
  assert.equal(classifyPath('Listas/2026-11-29 Domingo.txt', layout).section, 'listas');
  assert.equal(classifyPath('Voces/Navidad/Noche.cho', layout).section, 'voces');
  assert.equal(classifyPath('ajustes-lider.json', layout).section, 'config');
  // Descarga por la dirección temporal, sin token
  const buf = await src.getBuffer('Voces/Castillo.cho');
  assert.equal(new TextDecoder().decode(buf), '{title: Castillo}');
});

test('carpeta raíz de SongBook: toda la carpeta es «Voces»', async () => {
  const d = fakeDrive({ 'SongBook/Himnos/Santo.cho': 'a', 'SongBook/Partituras batería/Santo.pdf': 'b' });
  const layout = { root: 'SongBook', voces: '', bateria: 'Partituras batería', metales: 'Metales', enlaces: 'Enlaces' };
  const src = make(d, layout);
  const files = await src.list();
  const l = src.layout();
  assert.deepEqual(files.map((f) => [f.path, classifyPath(f.path, l)?.section]).sort(), [['Himnos/Santo.cho', 'voces'], ['Partituras batería/Santo.pdf', 'bateria']]);
});

test('si no existe la carpeta, propone las que hay', async () => {
  const d = fakeDrive({ 'Documentos/a.txt': 'a', 'SongBook/x.cho': 'b' });
  await assert.rejects(make(d).list(), (e) => e instanceof FolderNotFoundError && e.folder === 'Cancionero' && e.folders.sort().join() === 'Documentos,SongBook');
});

test('escribe listas con control de versiones (en la carpeta compartida, extensión .lista)', async () => {
  const d = fakeDrive({ 'Cancionero/Voces/a.cho': 'a', 'Cancionero/Cancionero Bethel/Listas/Domingo.lista': 'v1' });
  const src = make(d);
  assert.ok((await src.list()).some((f) => f.path === 'Listas/Domingo.txt'));
  const cur = await src.readText('Listas/Domingo.txt');
  assert.equal(cur.text, 'v1');
  const { etag } = await src.writeText('Listas/Domingo.txt', 'v2', { ifMatch: cur.etag });
  assert.equal(d.all['root/Cancionero/Cancionero Bethel/Listas/Domingo.lista'], 'v2');
  await assert.rejects(src.writeText('Listas/Domingo.txt', 'v3', { ifMatch: cur.etag }), (e) => e instanceof ConflictError && e.reason === 'changed');
  await assert.rejects(src.writeText('Listas/Domingo.txt', 'v3', { ifNoneMatch: '*' }), (e) => e instanceof ConflictError && e.reason === 'exists');
  await src.writeText('Listas/Nueva.txt', 'n', { ifNoneMatch: '*' });
  assert.equal(d.all['root/Cancionero/Cancionero Bethel/Listas/Nueva.lista'], 'n');
  await src.writeText('ajustes-lider.json', '{}', { ifNoneMatch: '*' });
  assert.equal(d.all['root/Cancionero/Cancionero Bethel/ajustes-lider.json'], '{}');
  await assert.rejects(src.remove('Listas/Domingo.txt', { ifMatch: cur.etag }), (e) => e.reason === 'changed');
  await src.remove('Listas/Domingo.txt', { ifMatch: etag });
  assert.ok(!('root/Cancionero/Cancionero Bethel/Listas/Domingo.lista' in d.all));
  await src.remove('Listas/Domingo.txt'); // ya no existe: sin error
  assert.equal(await src.readText('Listas/Domingo.txt'), null);
  await assert.rejects(src.writeText('Listas/Otra.txt', 'x', { ifMatch: '"{E1},1"' }), (e) => e.reason === 'deleted');
});

test('plan B: un músico abre la carpeta compartida por el líder (solo lectura)', async () => {
  const d = fakeDrive(
    { 'Cancionero/Himnos/Santo.pro': '{title: Santo}', 'Cancionero/Partituras batería/Santo.pdf': 'pdf', 'Cancionero/Cancionero Bethel/Listas/Domingo.lista': 'l', 'Cancionero/Cancionero Bethel/ajustes-lider.json': '{}', 'Mio/x.pro': 'no' },
    { readonly: true },
  );
  const shared = { driveId: 'D1', itemId: d.idFor('root/Cancionero'), name: 'Cancionero' };
  const layout = { root: 'Cancionero', voces: '', bateria: 'Partituras batería', metales: 'Metales', enlaces: 'Enlaces' };
  const src = make(d, layout, { getShared: () => shared });
  const files = (await src.list()).map((f) => f.path).sort();
  assert.deepEqual(files, ['Himnos/Santo.pro', 'Listas/Domingo.txt', 'Partituras batería/Santo.pdf', 'ajustes-lider.json']);
  // Todo por la carpeta compartida (/drives/…), nunca por «me/drive/root:/Cancionero»
  assert.ok(!d.calls.some((c) => c.url.includes('/me/drive/root:/')));
  assert.equal(new TextDecoder().decode(await src.getBuffer('Himnos/Santo.pro')), '{title: Santo}');
  const info = await src.folderInfo();
  assert.equal(info.own, false);
  assert.equal(info.name, 'Cancionero');
  // Con «Puede ver», escribir da PermissionError (la app lo explica)
  await assert.rejects(src.writeText('Listas/Domingo.txt', 'x'), PermissionError);
  await assert.rejects(src.removeSong('Himnos/Santo.pro'), PermissionError);
  // Si no está compartida con esta cuenta
  const otra = make(d, layout, { getShared: () => ({ driveId: 'D1', itemId: 'NO!x', name: 'Cancionero' }) });
  await assert.rejects(otra.list(), (e) => e instanceof SharedFolderError && /Cancionero/.test(e.message));
});

test('plan B: acceso directo «Añadir a Mis archivos» y enlace de OneDrive', async () => {
  const d = fakeDrive({ 'Compartida/Himnos/Santo.pro': 'a' }, { shortcuts: { Cancionero: 'Compartida' }, shareLinks: { 'https://1drv.ms/f/abc': 'Compartida' } });
  const src = make(d, { root: 'Cancionero', voces: '', bateria: 'Partituras batería', metales: 'Metales', enlaces: 'Enlaces' });
  assert.deepEqual((await src.list()).map((f) => f.path), ['Himnos/Santo.pro']);
  assert.equal((await src.folderInfo()).own, false);
  assert.ok((await src.rootFolders()).includes('Cancionero'));
  const f = await src.folderFromShareLink('https://1drv.ms/f/abc');
  assert.deepEqual(f, { driveId: 'D1', itemId: d.idFor('root/Compartida'), name: 'Compartida' });
  await assert.rejects(src.folderFromShareLink('https://1drv.ms/f/otro'), SharedFolderError);
});

test('plan B: las listas y el PIN de la carpeta de la app se copian una vez a la compartida', async () => {
  const d = fakeDrive({ 'Cancionero/Voces/a.cho': 'a' }, { app: { 'Listas/Domingo.txt': 'lista', 'ajustes-lider.json': '{"pin":1}', 'otra.txt': 'no' } });
  const src = make(d);
  const files = (await src.list()).map((f) => f.path).sort();
  assert.deepEqual(files, ['Listas/Domingo.txt', 'Voces/a.cho', 'ajustes-lider.json']);
  assert.equal(d.all['root/Cancionero/Cancionero Bethel/Listas/Domingo.lista'], 'lista');
  assert.equal(d.all['root/Cancionero/Cancionero Bethel/ajustes-lider.json'], '{"pin":1}');
  assert.equal(d.all['app/Listas/Domingo.txt'], 'lista'); // el original no se toca
  const puts = d.calls.filter((c) => c.method === 'PUT').length;
  await src.list();
  assert.equal(d.calls.filter((c) => c.method === 'PUT').length, puts); // no se repite
  // Sin permiso de escritura no se copia, y se reintenta otro día
  const ro = fakeDrive({ 'Cancionero/Voces/a.cho': 'a' }, { app: { 'ajustes-lider.json': '{}' }, readonly: true });
  assert.deepEqual((await make(ro).list()).map((f) => f.path), ['Voces/a.cho']);
});

test('enlace para los músicos', async () => {
  const { sharedFolderLink, parseSharedFolderLink } = await import('../src/sources/shared-link.js');
  const url = sharedFolderLink('https://musicos-bethel.github.io/cancionero/', { driveId: 'D1', itemId: 'ABC!12', name: 'Cancionero' });
  assert.equal(url, 'https://musicos-bethel.github.io/cancionero/#/ajustes?unidad=D1&carpeta=ABC%2112&nombre=Cancionero');
  assert.deepEqual(parseSharedFolderLink(url), { driveId: 'D1', itemId: 'ABC!12', name: 'Cancionero' });
  assert.equal(parseSharedFolderLink('https://1drv.ms/f/s!abc?e=xyz'), null);
  assert.equal(parseSharedFolderLink(''), null);
});

test('nunca escribe en la carpeta de canciones', async () => {
  const d = fakeDrive({ 'Cancionero/Voces/a.cho': 'a' });
  const src = make(d);
  await assert.rejects(src.writeText('Voces/a.cho', 'x'), /no puede escribir/);
  await assert.rejects(src.remove('Voces/a.cho'), /no puede borrar/);
  assert.equal(d.all['root/Cancionero/Voces/a.cho'], 'a');
});

test('sin conexión', async () => {
  const d = fakeDrive({});
  await assert.rejects(make(d, undefined, { isOnline: () => false }).list(), OfflineError);
  const broken = createOneDriveSource({ fetchFn: async () => { throw new TypeError('Failed to fetch'); }, token: async () => 't', isOnline: () => true });
  await assert.rejects(broken.readText('Listas/x.txt'), OfflineError);
});

test('inicio de sesión: PKCE y permisos', async () => {
  // Ejemplo del RFC 7636
  assert.equal(await pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  // Plan B: los músicos solo leen; el modo líder pide escribir.
  assert.deepEqual(scopes(), ['Files.Read.All', 'offline_access', 'User.Read']);
  assert.deepEqual(scopes({ write: true }), ['Files.ReadWrite.All', 'offline_access', 'User.Read']);
  assert.equal(new URL(authorizeUrl({ challenge: 'C', state: 'S', redirect: 'https://x/', write: true })).searchParams.get('scope'), 'Files.ReadWrite.All offline_access User.Read');
  const u = new URL(authorizeUrl({ challenge: 'C', state: 'S', redirect: 'https://musicos-bethel.github.io/cancionero/' }));
  assert.equal(u.origin + u.pathname, 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize');
  assert.equal(u.searchParams.get('client_id'), '837f9cf6-8578-477d-bf55-952a19779d8c');
  assert.equal(u.searchParams.get('redirect_uri'), 'https://musicos-bethel.github.io/cancionero/');
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  const s1 = sessionFromTokens({ access_token: 'a', refresh_token: 'r', expires_in: 3600 }, 1000);
  assert.deepEqual(s1, { write: false, accessToken: 'a', refreshToken: 'r', expiresAt: 3601000, startedAt: 1000, account: null });
  // Permiso de escritura según lo que concede Microsoft; los permisos antiguos (Files.ReadWrite) no cuentan
  assert.equal(sessionFromTokens({ access_token: 'a', scope: 'Files.ReadWrite.All User.Read' }).write, true);
  assert.equal(sessionFromTokens({ access_token: 'a', scope: 'Files.ReadWrite User.Read' }).write, false);
  assert.equal(sessionFromTokens({ access_token: 'a' }, 0, { write: true }).write, true);
  const s2 = sessionFromTokens({ access_token: 'b', expires_in: 60 }, 5000, { ...s1, account: { name: 'X' } });
  assert.equal(s2.refreshToken, 'r');
  assert.equal(s2.startedAt, 1000);
  assert.deepEqual(s2.account, { name: 'X' });
});

test('volver a entrar: sin selector de cuenta y en silencio', () => {
  const base = { challenge: 'C', state: 'S', redirect: 'https://musicos-bethel.github.io/cancionero/', loginHint: 'cuenta@example.com' };
  const silent = new URL(authorizeUrl({ ...base, prompt: 'none' }));
  assert.equal(silent.searchParams.get('prompt'), 'none');
  assert.equal(silent.searchParams.get('login_hint'), 'cuenta@example.com');
  const normal = new URL(authorizeUrl({ ...base, prompt: null }));
  assert.equal(normal.searchParams.has('prompt'), false);
  assert.equal(new URL(authorizeUrl({ challenge: 'C', state: 'S', redirect: base.redirect })).searchParams.get('prompt'), 'select_account');
});

test('borrar canciones de la carpeta del cancionero', async () => {
  const d = fakeDrive({ 'Cancionero/Alabanzas/Te alabaré.pro': 'a', 'Cancionero/Partituras batería/Santo/1.png': 'p', 'Cancionero/Partituras batería/Santo/2.png': 'p' }, { app: { 'Listas/Domingo.txt': 'l' } });
  const target = { location: 'appFolder', listsFolder: 'Listas', leaderFile: 'ajustes-lider.json', songs: true };
  const src = make(d, undefined, { target });
  assert.equal(src.canDeleteSongs, true);
  await src.list();
  const etag = d.etags.get('root/Cancionero/Alabanzas/Te alabaré.pro');
  await assert.rejects(src.removeSong('Alabanzas/Te alabaré.pro', { ifMatch: '"{otra},1"' }), (e) => e instanceof ConflictError);
  await src.removeSong('Alabanzas/Te alabaré.pro', { ifMatch: etag });
  assert.ok(!('root/Cancionero/Alabanzas/Te alabaré.pro' in d.all));
  await src.removeSong('Alabanzas/Te alabaré.pro'); // ya no existe: sin error
  // Nunca la carpeta de la app por este camino
  await assert.rejects(src.removeSong('Listas/Domingo.txt'), /no puede borrar/);
  assert.equal(d.all['app/Listas/Domingo.txt'], 'l');
  // Sin el permiso: no se ofrece
  const sinPermiso = make(d, undefined, { target: { ...target, songs: false } });
  assert.equal(sinPermiso.canDeleteSongs, false);
  await assert.rejects(sinPermiso.removeSong('Partituras batería/Santo'), /no puede borrar/);
});

test('permiso insuficiente (sesión de solo lectura o carpeta con «Puede ver»)', async () => {
  const d = fakeDrive({ 'Cancionero/Himnos/x.cho': 'x' }, { readonly: true });
  const src = make(d);
  await assert.rejects(src.removeSong('Himnos/x.cho'), PermissionError);
  await assert.rejects(src.writeSong('Himnos/x.cho', 'x'), PermissionError);
});

test('borrar una canción de varias imágenes borra su carpeta', async () => {
  const { deletionPaths } = await import('../src/library/library.js');
  assert.deepEqual(deletionPaths({ kind: 'imageset', paths: ['Partituras batería/Santo/1.png', 'Partituras batería/Santo/2.png'] }), ['Partituras batería/Santo']);
  assert.deepEqual(deletionPaths({ kind: 'pdf', paths: ['Partituras batería/Santo.pdf'] }), ['Partituras batería/Santo.pdf']);
});

test('crear y guardar canciones en la carpeta del cancionero (editores)', async () => {
  const d = fakeDrive({ 'Cancionero/Himnos/Viejo.pro': '{title: Viejo}' }, { app: { 'Listas/Domingo.txt': 'l' } });
  const target = { location: 'appFolder', listsFolder: 'Listas', leaderFile: 'ajustes-lider.json', songs: true };
  const layout = { root: 'Cancionero', voces: '', bateria: 'Partituras batería', metales: 'Metales', enlaces: 'Enlaces' };
  const src = make(d, layout, { target });
  assert.equal(src.canWriteSongs, true);
  // Nueva: en la carpeta elegida, sin sobrescribir otra con el mismo nombre
  const { etag } = await src.writeSong('Himnos/Nueva.pro', '{title: Nueva}', { ifNoneMatch: '*' });
  assert.equal(d.all['root/Cancionero/Himnos/Nueva.pro'], '{title: Nueva}');
  assert.equal(etag, d.etags.get('root/Cancionero/Himnos/Nueva.pro'));
  await assert.rejects(src.writeSong('Himnos/Nueva.pro', 'otra', { ifNoneMatch: '*' }), (e) => e instanceof ConflictError && e.reason === 'exists');
  await src.writeSong('Partituras batería/Ritmo.pro', 'b', { ifNoneMatch: '*' });
  assert.equal(d.all['root/Cancionero/Partituras batería/Ritmo.pro'], 'b');
  // Editar: solo si nadie la ha cambiado desde la última actualización
  const v1 = d.etags.get('root/Cancionero/Himnos/Viejo.pro');
  await src.writeSong('Himnos/Viejo.pro', 'v2', { ifMatch: v1 });
  await assert.rejects(src.writeSong('Himnos/Viejo.pro', 'v3', { ifMatch: v1 }), (e) => e instanceof ConflictError && e.reason === 'changed');
  assert.equal(d.all['root/Cancionero/Himnos/Viejo.pro'], 'v2');
  // Ni listas ni archivos que no sean de texto por este camino
  await assert.rejects(src.writeSong('Listas/Domingo.txt', 'x'), /no puede escribir/);
  await assert.rejects(src.writeSong('Himnos/a.pdf', 'x'), /no puede escribir/);
  assert.equal(d.all['app/Listas/Domingo.txt'], 'l');
  // Sin el permiso: no se ofrece
  const sinPermiso = make(d, layout, { target: { ...target, songs: false } });
  assert.equal(sinPermiso.canWriteSongs, false);
  await assert.rejects(sinPermiso.writeSong('Himnos/b.pro', 'x'), /no puede escribir/);
});

test('la sesión se guarda al renovar el token (sin bucle de inicio de sesión)', async () => {
  const auth = await import('../src/sources/onedrive-auth.js');
  const mem = new Map([['onedrive-sesion', { accessToken: 'viejo', refreshToken: 'R', expiresAt: 0, startedAt: 1, account: { user: 'a@b.c' }, write: false }]]);
  auth._setStoreForTests({ get: async (k) => mem.get(k) ?? null, set: async (k, v) => void mem.set(k, v), del: async (k) => void mem.delete(k) });
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ access_token: 'nuevo', refresh_token: 'R2', expires_in: 3600, scope: 'Files.Read.All User.Read' }) });
  try {
    assert.equal(await auth.getAccessToken(), 'nuevo');
    assert.equal(mem.get('onedrive-sesion').accessToken, 'nuevo');
    assert.equal(mem.get('onedrive-sesion').refreshToken, 'R2');
    assert.equal(await auth.getAccessToken(), 'nuevo'); // ya no pide otro
    assert.ok(await auth.sessionInfo());
    await auth.signOut();
    assert.equal(mem.has('onedrive-sesion'), false);
  } finally {
    globalThis.fetch = realFetch;
  }
});
