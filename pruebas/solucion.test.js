import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { estaResuelto, mezclar, mover, resuelto, tieneSolucion, vecinos } from '../js/tablero.js';
import { GRUPOS, generarGrupo, partir } from '../js/solucion/patrones.js';
import { resolverOptimo } from '../js/solucion/optimo.js';
import { resolverConEstrategia } from '../js/solucion/estrategia.js';

const patrones = partir(new Uint8Array(gunzipSync(readFileSync(new URL('../datos/patrones.bin.gz', import.meta.url)))));

function azar(semilla) {
  return () => {
    semilla = (semilla * 1664525 + 1013904223) % 4294967296;
    return semilla / 4294967296;
  };
}
const aplicar = (t, movimientos) => movimientos.reduce((s, p) => mover(s, p) ?? assert.fail('movimiento inválido'), t);

test('el archivo de patrones es el que produce el generador', () => {
  GRUPOS.forEach((g, i) => assert.ok(Buffer.from(generarGrupo(g)).equals(Buffer.from(patrones[i]))));
});

test('en 3 × 3 la solución mide lo mismo que la distancia real, en todos los tableros probados', () => {
  // Distancia exacta de los 181 440 tableros con solución, por búsqueda en anchura.
  const distancia = new Map([[resuelto(3).join(''), 0]]);
  const cola = [resuelto(3)];
  for (let i = 0; i < cola.length; i++) {
    const d = distancia.get(cola[i].join(''));
    for (const p of vecinos(cola[i].indexOf(0), 3)) {
      const s = mover(cola[i], p);
      const k = s.join('');
      if (!distancia.has(k)) { distancia.set(k, d + 1); cola.push(s); }
    }
  }
  assert.equal(distancia.size, 181440);
  for (let i = 0; i < cola.length; i += 90) {
    const { movimientos } = resolverOptimo(cola[i], null);
    assert.equal(movimientos.length, distancia.get(cola[i].join('')));
    assert.ok(estaResuelto(aplicar(cola[i], movimientos)));
  }
});

test('en 4 × 4 la solución coincide con la distancia exacta de los tableros cercanos', () => {
  const distancia = new Map([[resuelto(4).join(), 0]]);
  let capa = [resuelto(4)];
  for (let d = 1; d <= 14; d++) {
    const otra = [];
    for (const t of capa) for (const p of vecinos(t.indexOf(0), 4)) {
      const s = mover(t, p);
      if (!distancia.has(s.join())) { distancia.set(s.join(), d); otra.push(s); }
    }
    capa = otra;
    for (const t of capa.slice(0, 150)) assert.equal(resolverOptimo(t, patrones).movimientos.length, d);
  }
});

test('resuelve en 4 × 4 tableros publicados con su óptimo conocido', () => {
  // Instancias 1 a 3 de Korf (1985), llevadas a la meta con el espacio al final: girar 180° y cambiar x por 16 − x.
  const korf = [
    [[14, 13, 15, 7, 11, 12, 9, 5, 6, 0, 2, 1, 4, 8, 10, 3], 57],
    [[13, 5, 4, 10, 9, 12, 8, 14, 2, 3, 7, 1, 0, 15, 11, 6], 55],
    [[14, 7, 8, 2, 13, 11, 10, 4, 9, 12, 5, 0, 3, 6, 1, 15], 59],
  ];
  for (const [t, optimo] of korf) {
    const propio = [...t].reverse().map((v) => (v ? 16 - v : 0));
    const { movimientos } = resolverOptimo(propio, patrones);
    assert.equal(movimientos.length, optimo);
    assert.ok(estaResuelto(aplicar(propio, movimientos)));
  }
});

test('la estrategia resuelve cualquier tamaño y nunca le gana al óptimo', () => {
  const r = azar(3);
  for (const n of [3, 4, 5, 6]) {
    for (let i = 0; i < 25; i++) {
      const t = mezclar(n, Infinity, r);
      const { movimientos, etapas } = resolverConEstrategia(t);
      assert.ok(estaResuelto(aplicar(t, movimientos)));
      assert.ok(etapas.every((e) => e.desde < movimientos.length));
      if (n === 4 && i < 5) assert.ok(movimientos.length >= resolverOptimo(t, patrones).movimientos.length);
    }
  }
});

test('mezclar siempre da tableros con solución y sin resolver', () => {
  const r = azar(4);
  for (const n of [3, 4, 5]) for (const pasos of [2, 20, Infinity]) for (let i = 0; i < 100; i++) {
    const t = mezclar(n, pasos, r);
    assert.ok(tieneSolucion(t) && !estaResuelto(t));
    assert.deepEqual([...t].sort((a, b) => a - b), Array.from({ length: n * n }, (_, k) => k));
  }
});

test('reconoce el clásico 14-15 imposible', () => {
  const t = resuelto(4);
  [t[13], t[14]] = [t[14], t[13]];
  assert.equal(tieneSolucion(t), false);
  assert.throws(() => resolverOptimo(t, patrones), /solución/);
  assert.throws(() => resolverConEstrategia(t), /solución/);
});

test('mover solo acepta fichas junto al espacio', () => {
  assert.equal(mover(resuelto(3), 0), null);
  assert.deepEqual(mover(resuelto(3), 7), [1, 2, 3, 4, 5, 6, 7, 0, 8]);
});
