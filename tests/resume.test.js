import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saveResume, takeResume, RESUME_MAX_MS } from '../src/features/resume.js';

const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const song = '#/cancion/voces/prueba?lista=domingo&i=2';

test('vuelve a la canción si la app arranca desde cero en Inicio poco después', () => {
  const s = memoryStorage();
  saveResume({ hash: song, listHref: '#/lista/domingo', listY: 0 }, 1000, s);
  assert.deepEqual(takeResume({ hash: '', freshStart: true, now: 1000 + 60_000 }, s), { hash: song, listHref: '#/lista/domingo', listY: 0 });
  assert.equal(takeResume({ hash: '#/', freshStart: true, now: 1000 + 60_000 }, s).hash, song);
});

test('guarda la posición de la lista de Canciones', () => {
  const s = memoryStorage();
  saveResume({ hash: '#/cancion/voces/prueba', listHref: '#/canciones?cat=Himnos', listY: 812.4 }, 0, s);
  assert.deepEqual(takeResume({ hash: '', freshStart: true, now: 10 }, s), { hash: '#/cancion/voces/prueba', listHref: '#/canciones?cat=Himnos', listY: 812 });
});

test('no vuelve si ha pasado demasiado tiempo, si no es un arranque desde cero o si ya se abre otra pantalla', () => {
  const s = memoryStorage();
  saveResume({ hash: song, listHref: '#/lista/domingo' }, 0, s);
  assert.equal(takeResume({ hash: '', freshStart: true, now: RESUME_MAX_MS + 1 }, s), null);
  assert.equal(takeResume({ hash: '', freshStart: false, now: 10 }, s), null);
  assert.equal(takeResume({ hash: '#/ajustes', freshStart: true, now: 10 }, s), null);
});

test('no se vuelve a editores ni a pantallas generales', () => {
  const s = memoryStorage();
  saveResume({ hash: song, listHref: '' }, 0, s);
  saveResume({ hash: '#/editor/voces/prueba', listHref: '#/canciones' }, 5, s);
  assert.equal(takeResume({ hash: '', freshStart: true, now: 10 }, s), null);
  saveResume({ hash: '#/canciones', listHref: '#/canciones' }, 5, s);
  assert.equal(takeResume({ hash: '', freshStart: true, now: 10 }, s), null);
});

test('una lista de vuelta que no es válida se ignora', () => {
  const s = memoryStorage();
  saveResume({ hash: song, listHref: '#/editor/voces/x' }, 0, s);
  assert.equal(takeResume({ hash: '', freshStart: true, now: 10 }, s).listHref, '');
});
