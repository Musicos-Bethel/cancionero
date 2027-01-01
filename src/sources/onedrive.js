import { ONEDRIVE, WRITE_TARGET, DEFAULT_LAYOUT } from '../config.js';
import { normalize } from '../util/text.js';
import { ConflictError, OfflineError, FolderNotFoundError, PermissionError, SharedFolderError, FolderNotEmptyError } from './errors.js';
import { getAccessToken } from './onedrive-auth.js';

/**
 * Origen OneDrive (Microsoft Graph). Usa las mismas rutas «lógicas» que la
 * demostración, relativas a la carpeta del cancionero:
 *   Voces/…, Partituras batería/…, Metales/…   → canciones. Solo se escribe ahí desde el
 *       modo líder: crear/guardar con los editores (writeSong) y borrar (removeSong).
 *   Además, el modo líder crea, renombra y borra (si están vacías) carpetas de
 *       categorías y mueve canciones entre ellas (decidido por Nathanael el 01/01/2027).
 *   Listas/….txt, ajustes-lider.json, categorias.json → lo que escribe el modo líder. Se guarda
 *       en la subcarpeta WRITE_TARGET.appDir de la carpeta del cancionero, y las
 *       listas con la extensión WRITE_TARGET.listExt (SongBook no las ve como canciones).
 *
 * La carpeta del cancionero puede ser (plan B, 30/11/2026):
 *   - la carpeta compartida guardada en Ajustes (`getShared()`: { driveId, itemId }),
 *     que el líder comparte con la cuenta de cada músico;
 *   - o, si no, la carpeta `layout.root` de la propia OneDrive (la cuenta de la
 *     iglesia), o un acceso directo con ese nombre a una carpeta compartida.
 * Todas las direcciones van por /drives/{unidad}/items/{carpeta}, así funciona
 * igual con la carpeta propia y con la compartida.
 *
 * `deps` permite probarlo sin navegador (fetch y token simulados).
 */
export function createOneDriveSource({
  getLayout = () => DEFAULT_LAYOUT,
  getShared = () => null,
  target = WRITE_TARGET,
  fetchFn = (...a) => fetch(...a),
  token = getAccessToken,
  isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine),
  now = () => Date.now(),
} = {}) {
  const GRAPH = ONEDRIVE.graph;
  const enc = (p) => p.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  const join = (...p) => p.filter(Boolean).join('/');
  const rootPath = () => String(getLayout().root ?? '').replace(/^\/+|\/+$/g, '');
  const ext = (p) => /\.([^./]+)$/.exec(p)?.[1]?.toLowerCase() ?? '';

  /** ¿Es una ruta lógica del modo líder (Listas/…, ajustes-lider.json)? */
  const isWritePath = (path) => {
    const first = normalize(path.split('/')[0]);
    return first === normalize(target.listsFolder) || (!path.includes('/') && [target.leaderFile, target.orderFile].some((f) => f && normalize(f) === normalize(path)));
  };
  const isListPath = (path) => normalize(path.split('/')[0]) === normalize(target.listsFolder);

  /** Ruta lógica → ruta real dentro de la carpeta del cancionero. */
  function physical(path) {
    if (!isWritePath(path)) return path;
    const p = isListPath(path) && ext(path) === 'txt' ? path.replace(/\.txt$/i, '.' + target.listExt) : path;
    return join(target.appDir, p);
  }
  /** Ruta real (relativa a la carpeta del cancionero) → ruta lógica, o null si no es del modo líder. */
  function logical(path) {
    if (!path.includes('/') || normalize(path.split('/')[0]) !== normalize(target.appDir)) return null;
    let p = path.slice(target.appDir.length + 1);
    if (isListPath(p) && ext(p) === target.listExt) p = p.slice(0, -target.listExt.length) + 'txt';
    return isWritePath(p) ? p : null;
  }

  // ---------- Carpeta del cancionero
  let rootCache = null; // { key, value: { driveId, itemId, name, own, owner } }

  /** Encuentra la carpeta del cancionero (propia, compartida o acceso directo). */
  async function resolveRoot() {
    const shared = getShared();
    const key = shared?.itemId ? `c:${shared.driveId}/${shared.itemId}` : `p:${rootPath()}`;
    if (rootCache?.key === key) return rootCache.value;
    let value;
    const sel = '?select=id,name,parentReference,remoteItem,shared,createdBy';
    if (shared?.itemId) {
      const res = await api(`${GRAPH}/drives/${encodeURIComponent(shared.driveId)}/items/${encodeURIComponent(shared.itemId)}${sel}`);
      if (res.status === 404 || res.status === 403 || res.status === 401) throw new SharedFolderError(shared.name);
      if (!res.ok) throw await graphError(res);
      const it = await res.json();
      value = { driveId: it.parentReference?.driveId ?? shared.driveId, itemId: it.id ?? shared.itemId, name: it.name ?? shared.name ?? '', own: false, owner: ownerOf(it) };
    } else {
      const root = rootPath();
      const res = await api(root ? `${GRAPH}/me/drive/root:/${enc(root)}:${sel}` : `${GRAPH}/me/drive/root${sel}`);
      if (res.status === 404) throw new FolderNotFoundError(root, await rootFolders().catch(() => []));
      if (!res.ok) throw await graphError(res);
      const it = await res.json();
      if (it.remoteItem) {
        // Acceso directo («Añadir a Mis archivos») a una carpeta compartida.
        const r = it.remoteItem;
        value = { driveId: r.parentReference?.driveId, itemId: r.id, name: it.name, own: false, owner: ownerOf(r) };
      } else {
        let driveId = it.parentReference?.driveId;
        if (!driveId) driveId = (await json(`${GRAPH}/me/drive?select=id`)).id;
        value = { driveId, itemId: it.id, name: it.name ?? root, own: true, owner: '' };
      }
    }
    rootCache = { key, value };
    return value;
  }
  const ownerOf = (it) => it?.shared?.owner?.user?.displayName || it?.createdBy?.user?.displayName || '';
  const itemBase = (driveId, itemId) => `${GRAPH}/drives/${encodeURIComponent(driveId)}/items/${encodeURIComponent(itemId)}`;

  /** Dirección de Graph de un archivo por su ruta lógica. */
  async function itemUrl(path) {
    const r = await resolveRoot();
    return `${itemBase(r.driveId, r.itemId)}:/${enc(physical(path))}:`;
  }

  // Direcciones de descarga que da OneDrive al listar (valen ~1 hora).
  const downloads = new Map();

  async function api(url, { method = 'GET', headers = {}, body, auth = true } = {}, attempt = 0) {
    if (!isOnline()) throw new OfflineError();
    const h = { ...headers };
    if (auth) h.Authorization = `Bearer ${await token({ force: attempt > 0 && attempt < 2 })}`;
    let res;
    try {
      res = await fetchFn(url, { method, headers: h, body });
    } catch {
      throw new OfflineError();
    }
    if (auth && res.status === 401 && attempt === 0) return api(url, { method, headers, body, auth }, 1);
    if ((res.status === 429 || res.status === 503) && attempt < 3) {
      const wait = Math.min(Number(res.headers?.get?.('Retry-After')) || 2, 10);
      await new Promise((r) => setTimeout(r, wait * 1000));
      return api(url, { method, headers, body, auth }, attempt + 2);
    }
    return res;
  }

  async function json(url, opts) {
    const res = await api(url, opts);
    if (!res.ok) throw await graphError(res);
    return res.json();
  }

  async function graphError(res) {
    const data = await res.json().catch(() => ({}));
    const e = new Error(data.error?.message || `OneDrive respondió ${res.status}`);
    e.status = res.status;
    e.code = data.error?.code;
    return e;
  }

  /** Todos los elementos de una carpeta (siguiendo las páginas). */
  async function children(url) {
    const out = [];
    let next = `${url}?$top=500`;
    while (next) {
      const data = await json(next);
      out.push(...(data.value ?? []));
      next = data['@odata.nextLink'] ?? null;
    }
    return out;
  }

  /** Recorre una carpeta y sus subcarpetas: [{ path, size, etag, url }]. */
  async function walk(startUrl, driveId, prefix = '') {
    const files = [];
    const queue = [{ url: startUrl, prefix }];
    const running = new Set();
    const one = async ({ url, prefix: pre }) => {
      for (const it of await children(url)) {
        const path = join(pre, it.name);
        if (it.folder) queue.push({ url: `${itemBase(it.parentReference?.driveId ?? driveId, it.id)}/children`, prefix: path });
        else if (it.file) files.push({ path, size: it.size ?? 0, etag: it.eTag ?? it.cTag ?? '', url: it['@microsoft.graph.downloadUrl'] ?? null });
      }
    };
    // Hasta 4 carpetas a la vez.
    while (queue.length || running.size) {
      while (queue.length && running.size < 4) {
        const p = one(queue.shift()).finally(() => running.delete(p));
        running.add(p);
      }
      await Promise.race(running);
    }
    return files;
  }

  /** Carpetas de la raíz de la propia OneDrive (también los accesos directos a carpetas compartidas). */
  async function rootFolders() {
    const items = await children(`${GRAPH}/me/drive/root/children`);
    return items.filter((i) => i.folder || i.remoteItem?.folder).map((i) => i.name);
  }

  /**
   * Contenido de un archivo. Se descarga de la dirección temporal que da
   * OneDrive (sin enviar el token): así no hace falta seguir redirecciones
   * con cabeceras de autorización, que Safari no siempre permite.
   */
  async function download(path) {
    const cached = downloads.get(path);
    if (cached && now() - cached.at < 45 * 60 * 1000) {
      const res = await api(cached.url, { auth: false }).catch((e) => {
        if (e instanceof OfflineError && !isOnline()) throw e;
        return null;
      });
      if (res?.ok) return res.arrayBuffer();
    }
    const res = await api(`${await itemUrl(path)}?select=id,eTag,@microsoft.graph.downloadUrl`);
    if (res.status === 404) throw new Error(`No se encuentra «${path}» en OneDrive.`);
    if (!res.ok) throw await graphError(res);
    const url = (await res.json())['@microsoft.graph.downloadUrl'];
    if (!url) throw new Error(`OneDrive no da la descarga de «${path}».`);
    downloads.set(path, { url, at: now() });
    const file = await api(url, { auth: false });
    if (!file.ok) throw new Error(`No se pudo descargar «${path}» (${file.status}).`);
    return file.arrayBuffer();
  }

  /** Sube un archivo de texto (con If-Match / sin sobrescribir) y devuelve su eTag nuevo. */
  async function put(path, text, { ifMatch, ifNoneMatch } = {}) {
    const headers = { 'Content-Type': 'text/plain; charset=utf-8' };
    if (ifMatch) headers['If-Match'] = ifMatch;
    const q = ifNoneMatch === '*' ? '?@microsoft.graph.conflictBehavior=fail' : '';
    const res = await api(`${await itemUrl(path)}/content${q}`, { method: 'PUT', headers, body: text });
    if (res.status === 412) throw new ConflictError('changed', path);
    if (res.status === 409) throw new ConflictError(ifNoneMatch === '*' ? 'exists' : 'changed', path);
    if (res.status === 404 && ifMatch) throw new ConflictError('deleted', path);
    if (res.status === 403 || res.status === 401) throw new PermissionError();
    if (!res.ok) throw await graphError(res);
    const meta = await res.json();
    downloads.delete(path);
    return { etag: meta.eTag };
  }

  async function del(path, ifMatch) {
    const res = await api(await itemUrl(path), { method: 'DELETE', headers: ifMatch ? { 'If-Match': ifMatch } : {} });
    if (res.status === 404) return; // ya no existe
    if (res.status === 412) throw new ConflictError('changed', path);
    if (res.status === 403 || res.status === 401) throw new PermissionError();
    if (!res.ok) throw await graphError(res);
    downloads.delete(path);
  }

  /**
   * Listas y PIN que estaban en Aplicaciones/Cancionero Bethel/ de la cuenta
   * de la iglesia (antes del plan B): se copian una vez a la carpeta
   * compartida, sin sobrescribir nada. Solo desde la cuenta dueña de la carpeta
   * y con permiso de escritura; si no se puede, se intentará otro día.
   */
  let migrated = false;
  async function migrateAppFolder(root) {
    if (migrated || !root.own) return [];
    let old;
    try {
      old = (await walk(`${GRAPH}/me/drive/special/approot/children`, root.driveId)).filter((f) => isWritePath(f.path));
    } catch {
      return []; // sin permiso o sin carpeta de la app
    }
    const out = [];
    for (const f of old) {
      try {
        const file = await api(f.url, { auth: false });
        if (!file.ok) continue;
        const text = new TextDecoder().decode(await file.arrayBuffer());
        const { etag } = await put(f.path, text, { ifNoneMatch: '*' });
        out.push({ path: f.path, size: f.size, etag });
      } catch (e) {
        if (e instanceof PermissionError) return out; // todavía sin permiso de escritura
        if (!(e instanceof ConflictError)) throw e;
      }
    }
    migrated = true;
    return out;
  }

  /** Carpeta de categoría que la app puede tocar: nunca la raíz, las listas ni la carpeta de la app. */
  function checkFolder(path) {
    const first = normalize(String(path ?? '').split('/')[0]);
    if (!target.songs || !first || first === normalize(target.appDir ?? '') || isWritePath(path)) throw new Error(`La app no puede cambiar la carpeta «${path}».`);
  }

  /** Error de una respuesta de escritura (null si fue bien). */
  async function writeError(res, path) {
    if (res.ok) return null;
    if (res.status === 412) return new ConflictError('changed', path);
    if (res.status === 409) return new ConflictError('exists', path);
    if (res.status === 404) return new ConflictError('deleted', path);
    if (res.status === 403 || res.status === 401) return new PermissionError();
    return graphError(res);
  }

  /** Cambia el nombre o la carpeta de un elemento. Devuelve su eTag nuevo. */
  async function patch(path, body, ifMatch) {
    const headers = { 'Content-Type': 'application/json' };
    if (ifMatch) headers['If-Match'] = ifMatch;
    const res = await api(await itemUrl(path), { method: 'PATCH', headers, body: JSON.stringify(body) });
    const err = await writeError(res, path);
    if (err) throw err;
    downloads.clear();
    return { etag: (await res.json()).eTag };
  }

  /** Id. de una carpeta; la crea (y las que la contienen) si no existe. */
  async function ensureFolder(path) {
    const r = await resolveRoot();
    const parts = path.split('/').filter(Boolean);
    if (!parts.length) return r.itemId;
    const find = async () => {
      const res = await api(`${await itemUrl(path)}?select=id`);
      if (res.status === 404) return null;
      if (!res.ok) throw await graphError(res);
      return (await res.json()).id;
    };
    const found = await find();
    if (found) return found;
    const parentId = await ensureFolder(parts.slice(0, -1).join('/'));
    const res = await api(`${itemBase(r.driveId, parentId)}/children`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: parts.at(-1), folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }),
    });
    if (res.status === 409) return find(); // la acaba de crear otra persona
    const err = await writeError(res, path);
    if (err) throw err;
    return (await res.json()).id;
  }

  const SONG_TEXT = /\.(pro|cho|chopro|chordpro|crd)$/i;

  return {
    id: 'onedrive',
    label: 'OneDrive',
    writable: true,

    /** Estructura de carpetas para clasificar las rutas (la de Ajustes + las listas del modo líder). */
    layout() {
      return { ...getLayout(), listas: target.listsFolder };
    },

    async list() {
      const root = await resolveRoot();
      const all = await walk(`${itemBase(root.driveId, root.itemId)}/children`, root.driveId);
      const out = [];
      let leaderFiles = 0;
      for (const f of all) {
        const l = logical(f.path);
        if (l) {
          out.push({ ...f, path: l });
          leaderFiles++;
        } else if (!isWritePath(f.path) && normalize(f.path.split('/')[0]) !== normalize(target.appDir)) out.push(f);
      }
      if (!leaderFiles) out.push(...(await migrateAppFolder(root)));
      downloads.clear();
      for (const f of out) if (f.url) downloads.set(f.path, { url: f.url, at: now() });
      return out.map(({ path, size, etag }) => ({ path, size, etag }));
    },

    getBuffer: download,

    /** Lee un archivo de texto con su versión actual, o null si no existe. */
    async readText(path) {
      const res = await api(await itemUrl(path));
      if (res.status === 404) return null;
      if (!res.ok) throw await graphError(res);
      const meta = await res.json();
      if (meta['@microsoft.graph.downloadUrl']) downloads.set(path, { url: meta['@microsoft.graph.downloadUrl'], at: now() });
      const text = new TextDecoder().decode(await download(path));
      return { text, etag: meta.eTag };
    },

    /**
     * Escribe un archivo de texto (listas y ajustes del líder).
     *  ifMatch: solo si su versión sigue siendo esa (si no, ConflictError)
     *  ifNoneMatch: '*' → solo si no existe todavía
     */
    async writeText(path, text, opts = {}) {
      if (!isWritePath(path)) throw new Error(`La app no puede escribir en «${path}».`);
      return put(path, text, opts);
    },

    async remove(path, { ifMatch } = {}) {
      if (!isWritePath(path)) throw new Error(`La app no puede borrar «${path}».`);
      return del(path, ifMatch);
    },

    /** ¿Se pueden borrar canciones de la carpeta del cancionero? */
    canDeleteSongs: !!target.songs,
    /** ¿Se pueden crear y guardar canciones en la carpeta del cancionero? */
    canWriteSongs: !!target.songs,

    /**
     * Crea o sustituye una canción de texto (ChordPro) en la carpeta del
     * cancionero, solo desde los editores. ifNoneMatch '*' → no sobrescribe
     * una que ya exista; ifMatch → solo si nadie la ha cambiado desde entonces.
     */
    async writeSong(path, text, opts = {}) {
      if (!target.songs || isWritePath(path) || logical(path) || !SONG_TEXT.test(path)) throw new Error(`La app no puede escribir en «${path}».`);
      return put(path, text, opts);
    },

    /**
     * Borra un archivo (o la carpeta de una canción de imágenes) de la carpeta
     * del cancionero. Va a la papelera de OneDrive. Nunca toca listas ni PIN.
     */
    async removeSong(path, { ifMatch } = {}) {
      if (!target.songs || isWritePath(path) || !path || normalize(path.split('/')[0]) === normalize(target.appDir)) throw new Error(`La app no puede borrar «${path}».`);
      return del(path, ifMatch);
    },

    /** ¿Se pueden crear, renombrar y borrar categorías, y mover canciones entre ellas? */
    canManageFolders: !!target.songs,

    /** Crea la carpeta de una categoría (si ya existe, no hace nada). */
    async createFolder(path) {
      checkFolder(path);
      await ensureFolder(path);
    },

    /** Cambia el nombre de la carpeta de una categoría (sus canciones van con ella). */
    async renameFolder(path, name) {
      checkFolder(path);
      await patch(path, { name });
    },

    /** Borra la carpeta de una categoría, solo si está vacía de verdad en OneDrive. */
    async removeEmptyFolder(path) {
      checkFolder(path);
      const r = await resolveRoot();
      const res = await api(`${await itemUrl(path)}?select=id`);
      if (res.status === 404) return;
      if (!res.ok) throw await graphError(res);
      if ((await children(`${itemBase(r.driveId, (await res.json()).id)}/children`)).length) throw new FolderNotEmptyError(path);
      await del(path);
    },

    /** Mueve una canción (archivo, o carpeta si es de varias imágenes) a la carpeta de otra categoría. */
    async moveSong(path, folder, { ifMatch } = {}) {
      checkFolder(path);
      checkFolder(folder);
      return patch(path, { parentReference: { id: await ensureFolder(folder) } }, ifMatch);
    },

    /** Carpetas de la raíz de OneDrive (para elegir la del cancionero en Ajustes). */
    rootFolders,

    /** Datos de la carpeta del cancionero: { name, own, owner, driveId, itemId }. */
    folderInfo: resolveRoot,

    /**
     * Carpeta a partir de un enlace para compartir de OneDrive (el del correo de
     * invitación o «Copiar vínculo»): { driveId, itemId, name }.
     */
    async folderFromShareLink(url) {
      const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(url))).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-');
      const res = await api(`${GRAPH}/shares/u!${b64}/driveItem?select=id,name,parentReference,remoteItem,folder`);
      if (res.status === 404 || res.status === 403 || res.status === 401) throw new SharedFolderError();
      if (!res.ok) throw await graphError(res);
      const it = await res.json();
      const r = it.remoteItem ?? it;
      return { driveId: r.parentReference?.driveId, itemId: r.id, name: it.name ?? '' };
    },
  };
}
