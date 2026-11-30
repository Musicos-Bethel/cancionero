/**
 * Enlace para los músicos (plan B): abre la app y la conecta con la carpeta
 * compartida del cancionero. Lleva los identificadores de OneDrive de la
 * carpeta (unidad y elemento): por sí solos no dan acceso; solo funcionan con
 * una cuenta con la que el líder haya compartido la carpeta.
 *
 *   https://…/cancionero/#/ajustes?unidad=…&carpeta=…&nombre=Cancionero
 */
export function sharedFolderLink(base, { driveId, itemId, name = '' }) {
  const q = new URLSearchParams({ unidad: driveId, carpeta: itemId });
  if (name) q.set('nombre', name);
  return `${base}#/ajustes?${q}`;
}

/** Lee la carpeta de un enlace de la app (o de su parte «?unidad=…»). null si no lo es. */
export function parseSharedFolderLink(text) {
  const s = String(text ?? '').trim();
  const i = s.indexOf('?', s.indexOf('#') + 1);
  const q = new URLSearchParams(i >= 0 ? s.slice(i + 1) : s);
  return fromQuery(q);
}

export function fromQuery(q) {
  const driveId = q?.get('unidad');
  const itemId = q?.get('carpeta');
  if (!driveId || !itemId) return null;
  return { driveId, itemId, name: q.get('nombre') || '' };
}
