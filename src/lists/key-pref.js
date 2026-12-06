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
