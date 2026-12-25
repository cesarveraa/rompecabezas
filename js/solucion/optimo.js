import { estaResuelto, tieneSolucion, vecinos } from '../tablero.js';
import { GRUPOS } from './patrones.js';

// IDA*: busca en profundidad con un tope de movimientos y sube el tope hasta encontrar la solución más corta.
export function resolverOptimo(tablero, patrones) {
  if (!tieneSolucion(tablero)) throw new Error('Este tablero no tiene solución.');
  if (estaResuelto(tablero)) return { movimientos: [], nodos: 0 };
  const n = Math.sqrt(tablero.length);
  if (n === 3) return buscar(tablero, n, distancias(tablero, n));
  if (n === 4 && patrones) return buscar(tablero, n, conPatrones(tablero, patrones));
  throw new Error('La solución más corta solo se calcula en tableros de 3 × 3 y 4 × 4.');
}

// Cada heurística se actualiza con la ficha que se mueve, sin recorrer todo el tablero.
function distancias(tablero, n) {
  const d = (ficha, p) => Math.abs(Math.floor((ficha - 1) / n) - Math.floor(p / n)) + Math.abs(((ficha - 1) % n) - (p % n));
  let h = tablero.reduce((s, ficha, p) => s + (ficha ? d(ficha, p) : 0), 0);
  return {
    valor: () => h,
    mover(ficha, de, a) { h += d(ficha, a) - d(ficha, de); },
  };
}

function conPatrones(tablero, patrones) {
  // El tablero resuelto es simétrico respecto a su diagonal: mirar también el reflejo da una estimación mejor.
  const espejoPos = Array.from({ length: 16 }, (_, p) => (p % 4) * 4 + (p >> 2));
  const grupo = new Uint8Array(16);
  const lugar = new Uint8Array(16);
  GRUPOS.forEach((g, i) => g.forEach((ficha, k) => { grupo[ficha] = i; lugar[ficha] = 4 * k; }));
  const espejoFicha = Array.from({ length: 16 }, (_, f) => (f ? espejoPos[f - 1] + 1 : 0));
  const normal = new Int32Array(3);
  const reflejo = new Int32Array(3);
  tablero.forEach((ficha, p) => {
    if (!ficha) return;
    normal[grupo[ficha]] |= p << lugar[ficha];
    const e = espejoFicha[ficha];
    reflejo[grupo[e]] |= espejoPos[p] << lugar[e];
  });
  const [t0, t1, t2] = patrones;
  return {
    valor: () => Math.max(t0[normal[0]] + t1[normal[1]] + t2[normal[2]], t0[reflejo[0]] + t1[reflejo[1]] + t2[reflejo[2]]),
    mover(ficha, de, a) {
      normal[grupo[ficha]] += (a - de) << lugar[ficha];
      const e = espejoFicha[ficha];
      reflejo[grupo[e]] += (espejoPos[a] - espejoPos[de]) << lugar[e];
    },
  };
}

function buscar(tablero, n, h) {
  const t = Uint8Array.from(tablero);
  const cerca = Array.from({ length: n * n }, (_, p) => vecinos(p, n));
  const camino = [];
  let nodos = 0;
  let proximo;

  const bajar = (vacio, anterior, g, tope) => {
    nodos++;
    const falta = h.valor();
    if (falta === 0) return true;
    if (g + falta > tope) {
      proximo = Math.min(proximo, g + falta);
      return false;
    }
    const lista = cerca[vacio];
    for (let i = 0; i < lista.length; i++) {
      const p = lista[i];
      if (p === anterior) continue;
      const ficha = t[p];
      t[vacio] = ficha;
      t[p] = 0;
      h.mover(ficha, p, vacio);
      camino.push(p);
      if (bajar(p, vacio, g + 1, tope)) return true;
      camino.pop();
      h.mover(ficha, vacio, p);
      t[p] = ficha;
      t[vacio] = 0;
    }
    return false;
  };

  for (let tope = h.valor(); ; tope = proximo) {
    proximo = Infinity;
    if (bajar(tablero.indexOf(0), -1, 0, tope)) return { movimientos: camino, nodos };
  }
}
