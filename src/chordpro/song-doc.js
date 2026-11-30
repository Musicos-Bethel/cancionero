import { parseChordPro, firstChord } from './parser.js';
import { parseKey } from '../music/chords.js';
import { keyName } from '../music/transpose.js';
import { txtToChordPro } from './txt-import.js';

/** Convierte el texto de un archivo de canción en documento ChordPro analizado. */
export function loadSongDoc(text, ext = 'cho') {
  const source = ext === 'txt' ? txtToChordPro(text) : text;
  return parseChordPro(source);
}

/** Metadatos ligeros que se guardan junto al archivo para construir la biblioteca. */
export function songMeta(text, ext) {
  const doc = loadSongDoc(text, ext);
  const { meta } = doc;
  return {
    title: meta.title || '',
    artist: meta.artist || meta.composer || '',
    key: meta.key || '',
    shownKey: shownKey(doc),
    tempo: meta.tempo || '',
    bateria: meta.x.bateria || '',
    tags: meta.tags,
    link: meta.link,
  };
}

/**
 * Tono que se ve al abrir la canción («Tono …»): el de {key} o, si falta (lo
 * normal en las canciones de SongBook), el del primer acorde; con {capo}, el
 * que suena. Siempre en notación americana («Bb», «F#m»); se muestra con
 * `displayKey`. Vacío si la canción no tiene acordes.
 */
export function shownKey(doc) {
  const written = parseKey(doc.meta.key) ?? parseKey(firstChord(doc) ?? '');
  if (!written) return '';
  const capo = Math.max(0, parseInt(doc.meta.capo, 10) || 0);
  return keyName(written, capo);
}
