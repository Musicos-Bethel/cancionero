import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listTranspose, listKeyOf } from '../src/lists/key-pref.js';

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
