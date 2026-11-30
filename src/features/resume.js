/**
 * Volver a donde se estaba si el sistema cierra la app.
 *
 * Al abrir un enlace para escuchar (o al pasar a otra app), iPhone, iPad y
 * Android pueden cerrar la app instalada para ahorrar memoria. Al volver, se
 * abriría desde Inicio. Para evitarlo se apunta la pantalla actual (y la lista
 * de la que se venía) y, si la app arranca desde cero poco después, se vuelve
 * a ella, con «atrás» llevando a esa lista.
 */
const KEY = 'reanudar';
/** Pasado este tiempo, la app vuelve a empezar en Inicio. */
export const RESUME_MAX_MS = 30 * 60 * 1000;

/** Pantallas a las que tiene sentido volver: una canción o una lista. Nunca un editor. */
const resumable = (hash) => /^#\/(cancion|lista)\//.test(hash ?? '');
const isStart = (hash) => !hash || hash === '#' || hash === '#/';

export function saveResume({ hash, listHref, listY = 0 }, now = Date.now(), storage = globalThis.localStorage) {
  try {
    if (resumable(hash)) storage.setItem(KEY, JSON.stringify({ hash, listHref: listHref || '', listY: Math.round(listY) || 0, at: now }));
    else storage.removeItem(KEY);
  } catch {
    /* sin almacenamiento: no se puede volver, se empieza en Inicio */
  }
}

/**
 * ¿Hay que volver a una pantalla al arrancar? Solo si la app arranca desde
 * cero (sin historial de esta sesión), en Inicio, y hace poco que se dejó.
 * Devuelve { hash, listHref, listY } o null.
 */
export function takeResume({ hash, freshStart, now = Date.now() }, storage = globalThis.localStorage) {
  let saved = null;
  try {
    saved = JSON.parse(storage.getItem(KEY) ?? 'null');
  } catch {
    saved = null;
  }
  if (!saved || !freshStart || !isStart(hash) || !resumable(saved.hash)) return null;
  const age = now - saved.at;
  if (!(age >= 0 && age <= RESUME_MAX_MS)) return null;
  const listHref = typeof saved.listHref === 'string' && /^#\/(?!cancion\/|editor\/)/.test(saved.listHref) ? saved.listHref : '';
  return { hash: saved.hash, listHref, listY: Number(saved.listY) || 0 };
}
