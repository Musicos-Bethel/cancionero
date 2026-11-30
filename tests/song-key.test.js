import { test } from 'node:test';
import assert from 'node:assert/strict';
import { songMeta } from '../src/chordpro/song-doc.js';
import { buildLibrary } from '../src/library/library.js';

// Canciones inventadas, solo para las pruebas.
test('tono de la lista: el de {key} si lo hay', () => {
  assert.equal(songMeta('{title: Prueba}\n{key: D}\n[G]Letra [C]inventada', 'cho').shownKey, 'D');
});

test('tono de la lista: sin {key}, el del primer acorde (como en SongBook)', () => {
  assert.equal(songMeta('{title: Prueba}\n{c: Intro}\n[Em7]Letra [G/B]inventada', 'pro').shownKey, 'Em');
  assert.equal(songMeta('{title: Prueba}\n[Bb]Letra inventada', 'pro').shownKey, 'Bb');
});

test('tono de la lista: con {capo}, el que suena', () => {
  assert.equal(songMeta('{title: Prueba}\n{capo: 2}\n[G]Letra inventada', 'cho').shownKey, 'A');
});

test('tono de la lista: vacío si no hay acordes', () => {
  assert.equal(songMeta('{title: Prueba}\nSolo letra inventada', 'cho').shownKey, '');
});

test('la biblioteca usa ese tono en songKey', () => {
  const text = '{title: Prueba}\n[F]Letra inventada';
  const lib = buildLibrary([{ path: 'Voces/Prueba.pro', section: 'voces', ext: 'pro', kind: 'text', depth: 1, text, meta: songMeta(text, 'pro') }]);
  assert.equal(lib.songs.voces[0].songKey, 'F');
});
