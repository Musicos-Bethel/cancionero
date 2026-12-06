/**
 * Ajuste de tono guardado en un dispositivo para una canción dentro de una lista.
 *
 * Cada móvil recuerda si alguien subió o bajó el tono de una canción en una
 * lista. Ese ajuste solo vale mientras el líder no cambie el tono de la lista:
 * se guarda junto con el tono de la lista de ese momento y, si el líder lo
 * cambia, se descarta y manda el tono nuevo en todos los dispositivos.
 */

/** Tono de la lista tal como se guarda junto al ajuste ('' = tono original). */
export const listKeyOf = (item) => (item?.key ?? '').trim();

/**
 * Transporte que hay que usar al abrir la canción desde una lista.
 * - `saved`: lo guardado en el dispositivo ({ transpose, listKey }).
 * - `item`: la canción dentro de la lista (con su tono, si lo tiene).
 * - `fallback`: el transporte que pide la lista.
 * Los ajustes guardados antes de existir `listKey` también se descartan.
 */
export function listTranspose(saved, item, fallback) {
  if (saved?.transpose == null) return fallback;
  if (saved.listKey === undefined || saved.listKey !== listKeyOf(item)) return fallback;
  return saved.transpose;
}

/**
 * Tono de concierto que debe guardarse en la lista cuando el líder transporta
 * una canción abierta desde ella. Devuelve '' si coincide con el tono original
 * de la canción (así la lista vuelve a «tono original»).
 * - `written`: tono escrito de la canción ({ pc, minor }).
 * - `transpose`: semitonos que se ven ahora en pantalla.
 * - `fileCapo`: capo del archivo.
 * - `offset`: transporte del instrumento (metales); 0 en voces.
 * - `baseShift`: lo que se transporta sin tono de lista (voces leídas por metales).
 */
export function listKeyFor({ written, transpose, fileCapo = 0, offset = 0, baseShift = 0, keyName }) {
  if (!written) return null;
  if ((((transpose - baseShift) % 12) + 12) % 12 === 0) return '';
  return keyName(written, transpose + fileCapo - offset, 'american');
}

/**
 * Copia de la lista lista para guardar, con el tono de una canción cambiado.
 * Busca la canción por posición y, si no coincide el nombre, por nombre.
 * Devuelve null si no la encuentra o si el tono ya era ese.
 */
export function listWithKey(list, index, name, key) {
  let i = list.items[index]?.name === name ? index : list.items.findIndex((it) => it.name === name);
  if (i < 0) return null;
  if (listKeyOf(list.items[i]) === key) return null;
  return {
    name: list.name ?? '',
    date: list.date ?? '',
    time: list.time ?? '',
    place: list.place ?? '',
    notes: list.notes ?? '',
    items: list.items.map((it, j) => ({ name: it.name, key: j === i ? key : (it.key ?? ''), notes: it.notes ?? '' })),
  };
}
