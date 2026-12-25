import { mover, tieneSolucion, vecinos } from '../tablero.js';
import { resolverOptimo } from './optimo.js';

// Resuelve como lo haría una persona: completa la fila de arriba y la columna de la izquierda, y repite
// con el cuadrado que queda. No da la solución más corta, pero sirve para cualquier tamaño.
export function resolverConEstrategia(tablero) {
  if (!tieneSolucion(tablero)) throw new Error('Este tablero no tiene solución.');
  const n = Math.sqrt(tablero.length);
  let t = [...tablero];
  const movimientos = [];
  const etapas = [];
  const fijas = new Set();

  const colocar = (metas) => {
    const pasos = llevar(t, n, metas, fijas);
    if (pasos.length) etapas.push({ desde: movimientos.length, texto: metas.length === 1 ? `Coloca la ${metas[0] + 1}` : `Coloca juntas la ${metas[0] + 1} y la ${metas[1] + 1}` });
    for (const p of pasos) t = mover(t, p);
    movimientos.push(...pasos);
    for (const p of metas) fijas.add(p);
  };

  let borde = 0;
  for (; n - borde > 3; borde++) {
    const fila = Array.from({ length: n - borde }, (_, i) => borde * n + borde + i);
    const columna = Array.from({ length: n - borde - 1 }, (_, i) => (borde + 1 + i) * n + borde);
    for (const linea of [fila, columna]) {
      // Las dos últimas de cada línea se bloquean entre sí: hay que acomodarlas a la vez.
      for (const p of linea.slice(0, -2)) colocar([p]);
      colocar(linea.slice(-2));
    }
  }

  // El cuadrado final de 3 × 3 se resuelve directo.
  const celdas = Array.from({ length: 9 }, (_, i) => (borde + Math.floor(i / 3)) * n + borde + (i % 3));
  const chico = celdas.map((p) => (t[p] ? celdas.indexOf(t[p] - 1) + 1 : 0));
  const final = resolverOptimo(chico, null).movimientos.map((p) => celdas[p]);
  if (final.length) etapas.push({ desde: movimientos.length, texto: 'Ordena el último cuadrado de 3 × 3' });
  movimientos.push(...final);
  return { movimientos, etapas };
}

// Camino más corto para llevar una o dos fichas a su lugar sin tocar las que ya están fijas.
// Solo importa dónde están esas fichas y el espacio, así que hay pocos estados que revisar.
function llevar(t, n, metas, fijas) {
  const total = n * n;
  const clave = (vacio, fichas) => fichas.reduce((s, p) => s * total + p, vacio);
  const inicio = { vacio: t.indexOf(0), fichas: metas.map((p) => t.indexOf(p + 1)), previo: null };
  const cola = [inicio];
  const vistos = new Set([clave(inicio.vacio, inicio.fichas)]);
  for (let i = 0; i < cola.length; i++) {
    const estado = cola[i];
    if (estado.fichas.every((p, k) => p === metas[k])) {
      const pasos = [];
      for (let e = estado; e.previo; e = e.previo) pasos.unshift(e.vacio);
      return pasos;
    }
    for (const p of vecinos(estado.vacio, n)) {
      if (fijas.has(p)) continue;
      const fichas = estado.fichas.map((q) => (q === p ? estado.vacio : q));
      const c = clave(p, fichas);
      if (vistos.has(c)) continue;
      vistos.add(c);
      cola.push({ vacio: p, fichas, previo: estado });
    }
  }
  throw new Error('No se encontró cómo colocar la ficha.');
}
