import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listTranspose, listKeyOf, listKeyFor, listWithKey } from '../src/lists/key-pref.js';
import { keyName } from '../src/music/transpose.js';

test('sin ajuste guardado, manda la lista', () => {
  assert.equal(listTranspose({}, { key: 'E' }, 2), 2);
  assert.equal(listTranspose(undefined, { key: 'E' }, 2), 2);
});

test('el ajuste del dispositivo se mantiene si el tono de la lista no cambia', () => {
  assert.equal(listTranspose({ transpose: 3, listKey: 'E' }, { key: 'E' }, 2), 3);
  assert.equal(listTranspose({ transpose: -1, listKey: '' }, { key: '' }, 0), -1);
  assert.equal(listTranspose({ transpose: -1, listKey: '' }, {}, 0), -1);
});

test('si el líder cambia el tono de la lista, se descarta el ajuste del dispositivo', () => {
  assert.equal(listTranspose({ transpose: 3, listKey: 'E' }, { key: 'G' }, 5), 5);
  assert.equal(listTranspose({ transpose: 3, listKey: 'E' }, { key: '' }, 0), 0);
  assert.equal(listTranspose({ transpose: 3, listKey: '' }, { key: 'D' }, 1), 1);
});

test('los ajustes guardados antes de este cambio se descartan', () => {
  assert.equal(listTranspose({ transpose: 1 }, { key: 'D' }, 0), 0);
});

test('tono de la lista para guardar', () => {
  assert.equal(listKeyOf({ key: ' Eb ' }), 'Eb');
  assert.equal(listKeyOf({}), '');
  assert.equal(listKeyOf(null), '');
});

test('tono de la lista al transportar el líder (voces)', () => {
  const D = { pc: 2, minor: false };
  assert.equal(listKeyFor({ written: D, transpose: 2, keyName }), 'E');
  assert.equal(listKeyFor({ written: D, transpose: 1, keyName }), 'Eb');
  assert.equal(listKeyFor({ written: D, transpose: -2, keyName }), 'C');
  assert.equal(listKeyFor({ written: D, transpose: 0, keyName }), '');
  assert.equal(listKeyFor({ written: D, transpose: 12, keyName }), '');
  assert.equal(listKeyFor({ written: { pc: 9, minor: true }, transpose: 3, keyName }), 'Cm');
  assert.equal(listKeyFor({ written: null, transpose: 2, keyName }), null);
});

test('tono de la lista al transportar el líder (con capo y metales)', () => {
  const D = { pc: 2, minor: false };
  // Capo 2 en el archivo: suena E; subir 1 → F.
  assert.equal(listKeyFor({ written: D, transpose: 1, fileCapo: 2, keyName }), 'F');
  // Trompeta (+2) leyendo la de voces: sin tono de lista ya se ve +2 → tono original.
  assert.equal(listKeyFor({ written: D, transpose: 2, offset: 2, baseShift: 2, keyName }), '');
  // Subir uno más: suena Eb de concierto.
  assert.equal(listKeyFor({ written: D, transpose: 3, offset: 2, baseShift: 2, keyName }), 'Eb');
});

test('lista con el tono de una canción cambiado', () => {
  const list = { name: 'Domingo', date: '2026-12-06', time: '11:00', items: [{ name: 'A', key: '' }, { name: 'B', key: 'D', notes: 'solo piano' }] };
  const out = listWithKey(list, 1, 'B', 'E');
  assert.deepEqual(out.items, [{ name: 'A', key: '', notes: '' }, { name: 'B', key: 'E', notes: 'solo piano' }]);
  assert.equal(out.time, '11:00');
  assert.equal(listWithKey(list, 1, 'B', 'D'), null);
  assert.equal(listWithKey(list, 0, 'B', 'F').items[1].key, 'F');
  assert.equal(listWithKey(list, 0, 'X', 'F'), null);
});
