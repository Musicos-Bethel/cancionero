const G = 'https://graph.microsoft.com/v1.0';

/**
 * OneDrive simulada: rutas → archivo; cada respuesta como la de Graph.
 *  files: archivos de la OneDrive de la cuenta ('Cancionero/Himnos/x.pro': texto)
 *  app:   archivos de su carpeta de la app (Aplicaciones/Cancionero Bethel/)
 *  shortcuts: { 'Cancionero': 'Compartida' } → acceso directo en la raíz a otra carpeta
 *  readonly: true → no deja escribir (403), como una cuenta con «Puede ver»
 *  shareLinks: { 'https://1drv.ms/f/x': 'Cancionero' } → enlaces para compartir
 */
export function fakeDrive(files, { app = {}, shortcuts = {}, readonly = false, shareLinks = {} } = {}) {
  const calls = [];
  const ids = new Map(); // ruta → id
  const paths = new Map(); // id → ruta
  const idFor = (p) => {
    if (!ids.has(p)) {
      const id = 'ID' + (ids.size + 1) + '!x';
      ids.set(p, id);
      paths.set(id, p);
    }
    return ids.get(p);
  };
  let n = 0;
  const all = { ...Object.fromEntries(Object.entries(files).map(([p, t]) => ['root/' + p, t])), ...Object.fromEntries(Object.entries(app).map(([p, t]) => ['app/' + p, t])) };
  const etags = new Map(Object.keys(all).map((p) => [p, `"{E${++n}},1"`]));
  const folders = new Set(); // carpetas creadas vacías
  const isDir = (p) => folders.has(p) || Object.keys(all).some((k) => k.startsWith(p + '/'));
  const parent = { driveId: 'D1' };
  const meta = (p) => ({ id: idFor(p), name: p.split('/').pop(), folder: {}, parentReference: parent, shared: { owner: { user: { displayName: 'Iglesia' } } } });
  const childrenOf = (dir) => {
    const names = new Map();
    for (const p of Object.keys(all)) {
      if (!p.startsWith(dir + '/')) continue;
      const rest = p.slice(dir.length + 1).split('/');
      if (rest.length === 1) names.set(rest[0], { id: idFor(p), name: rest[0], file: {}, size: all[p].length, eTag: etags.get(p), parentReference: parent, '@microsoft.graph.downloadUrl': `https://dl.example/${encodeURIComponent(p)}` });
      else if (!names.has(rest[0])) names.set(rest[0], { ...meta(dir + '/' + rest[0]), folder: { childCount: 1 } });
    }
    for (const p of folders) {
      const name = p.slice(dir.length + 1);
      if (p.startsWith(dir + '/') && !name.includes('/') && !names.has(name)) names.set(name, meta(p));
    }
    if (dir === 'root') for (const name of Object.keys(shortcuts)) names.set(name, { id: 'S' + name, name, remoteItem: { ...meta('root/' + shortcuts[name]) } });
    return [...names.values()];
  };
  const json = (status, body) => ({ ok: status < 300, status, json: async () => body, arrayBuffer: async () => new TextEncoder().encode(body).buffer, headers: { get: () => null } });
  const noContent = { ok: true, status: 204, json: async () => ({}) };

  /** Ruta de la OneDrive simulada a la que apunta una dirección de Graph: [ruta, '/children' | '/content' | undefined, consulta]. */
  const pathOf = (u) => {
    let m;
    if ((m = /\/me\/drive\/root:\/(.*?):?(\/children|\/content)?(\?.*)?$/.exec(u))) return ['root/' + decodeURIComponent(m[1]).replace(/:$/, ''), m[2], m[3]];
    if ((m = /\/me\/drive\/special\/approot:\/(.*?):?(\/children|\/content)?(\?.*)?$/.exec(u))) return ['app/' + decodeURIComponent(m[1]).replace(/:$/, ''), m[2], m[3]];
    if ((m = /\/drives\/[^/]+\/items\/([^/:?]+):\/(.*?):(\/children|\/content)?(\?.*)?$/.exec(u))) {
      const base = paths.get(decodeURIComponent(m[1]));
      return base ? [base + '/' + m[2].split('/').map(decodeURIComponent).join('/'), m[3], m[4]] : [null];
    }
    if ((m = /\/drives\/[^/]+\/items\/([^/:?]+)(\/children)?(\?.*)?$/.exec(u))) return [paths.get(decodeURIComponent(m[1])) ?? null, m[2] ?? 'item', m[3]];
    return [null];
  };
  idFor('root');
  idFor('app');

  async function fetchFn(url, opts = {}) {
    calls.push({ url, method: opts.method ?? 'GET', headers: opts.headers ?? {}, body: opts.body });
    if (url.startsWith('https://dl.example/')) {
      const p = decodeURIComponent(url.slice(19));
      if (opts.headers?.Authorization) throw new Error('no debe enviar el token');
      return json(200, all[p]);
    }
    const u = url.split('?')[0];
    if (u === `${G}/me/drive/root/children`) return json(200, { value: childrenOf('root') });
    if (u === `${G}/me/drive/special/approot/children`) return json(200, { value: childrenOf('app') });
    if (u === `${G}/me/drive/root`) return json(200, meta('root'));
    let m = /\/shares\/u!([^/]+)\/driveItem$/.exec(u);
    if (m) {
      const link = Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
      const target = shareLinks[link];
      return target ? json(200, meta('root/' + target)) : json(404, { error: { code: 'itemNotFound' } });
    }
    let [p, kind, q] = pathOf(url);
    if (!p) return json(404, { error: { code: 'itemNotFound', message: 'ruta desconocida ' + url } });
    // Acceso directo en la raíz: se ve como un elemento con remoteItem.
    const sc = /^root\/([^/]+)$/.exec(p);
    if (sc && shortcuts[sc[1]] && kind === undefined && (opts.method ?? 'GET') === 'GET') return json(200, childrenOf('root').find((i) => i.name === sc[1]));
    if (opts.method === 'POST' && kind === '/children') {
      if (readonly) return json(403, { error: { code: 'accessDenied' } });
      const to = p + '/' + JSON.parse(opts.body).name;
      if (isDir(to)) return json(409, { error: { code: 'nameAlreadyExists' } });
      folders.add(to);
      return json(201, meta(to));
    }
    if (opts.method === 'PATCH') {
      if (readonly) return json(403, { error: { code: 'accessDenied' } });
      if (!(p in all) && !isDir(p)) return json(404, {});
      if (opts.headers['If-Match'] && opts.headers['If-Match'] !== etags.get(p)) return json(412, {});
      const b = JSON.parse(opts.body);
      const dir = b.parentReference ? paths.get(b.parentReference.id) : p.split('/').slice(0, -1).join('/');
      const to = dir + '/' + (b.name ?? p.split('/').pop());
      if (to !== p && (to in all || isDir(to))) return json(409, { error: { code: 'nameAlreadyExists' } });
      const move = (from, dest) => {
        const id = ids.get(from);
        if (id) (ids.delete(from), ids.set(dest, id), paths.set(id, dest));
      };
      for (const k of Object.keys(all)) {
        if (k !== p && !k.startsWith(p + '/')) continue;
        const dest = to + k.slice(p.length);
        all[dest] = all[k];
        etags.set(dest, k === p ? `"{E${++n}},1"` : etags.get(k));
        if (dest !== k) delete all[k];
        move(k, dest);
      }
      if (folders.delete(p)) folders.add(to);
      move(p, to);
      return json(200, { id: idFor(to), eTag: etags.get(to) ?? 'carpeta' });
    }
    if (kind === '/children' || (kind === 'children')) return isDir(p) ? json(200, { value: childrenOf(p) }) : json(404, { error: { code: 'itemNotFound' } });
    if (kind === 'item') return isDir(p) || p === 'root' ? json(200, meta(p)) : json(404, { error: { code: 'itemNotFound' } });
    if (opts.method === 'PUT') {
      if (readonly) return json(403, { error: { code: 'accessDenied' } });
      if (q?.includes('conflictBehavior=fail') && p in all) return json(409, { error: { code: 'nameAlreadyExists' } });
      if (opts.headers['If-Match'] && !(p in all)) return json(404, {});
      if (opts.headers['If-Match'] && opts.headers['If-Match'] !== etags.get(p)) return json(412, {});
      all[p] = opts.body;
      etags.set(p, `"{E${++n}},1"`);
      return json(201, { eTag: etags.get(p) });
    }
    if (opts.method === 'DELETE') {
      if (readonly) return json(403, { error: { code: 'accessDenied' } });
      if (!(p in all) && isDir(p)) {
        for (const k of Object.keys(all)) if (k.startsWith(p + '/')) delete all[k];
        folders.delete(p);
        return noContent;
      }
      if (!(p in all)) return json(404, {});
      if (opts.headers['If-Match'] && opts.headers['If-Match'] !== etags.get(p)) return json(412, {});
      delete all[p];
      return noContent;
    }
    if (isDir(p)) return json(200, meta(p));
    if (!(p in all)) return json(404, { error: { code: 'itemNotFound' } });
    return json(200, { id: idFor(p), eTag: etags.get(p), '@microsoft.graph.downloadUrl': `https://dl.example/${encodeURIComponent(p)}` });
  }
  return { fetchFn, calls, all, etags, idFor, folders };
}
