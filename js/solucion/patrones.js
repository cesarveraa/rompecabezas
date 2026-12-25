import { vecinos } from '../tablero.js';

// Base de patrones 5-5-5 para el tablero de 4 × 4: cuántos movimientos necesita cada grupo por separado.
// Como cada movimiento mueve una sola ficha, los tres valores se pueden sumar sin pasarse nunca del óptimo.
export const GRUPOS = [[1, 2, 3, 4, 7], [5, 6, 9, 10, 13], [8, 11, 12, 14, 15]];
export const TAMANO = 2 ** 20; // 5 fichas × 4 bits de posición

const VECINOS = Array.from({ length: 16 }, (_, p) => vecinos(p, 4));

// Búsqueda hacia atrás desde la solución. Mover una ficha ajena al grupo no cuesta nada.
export function generarGrupo(grupo) {
  const tabla = new Uint8Array(TAMANO).fill(255);
  const visto = new Uint8Array(TAMANO * 16);
  const meta = grupo.reduce((s, ficha, k) => s | ((ficha - 1) << (4 * k)), 0);
  let actual = [(meta << 4) | 15];
  for (let costo = 0; actual.length; costo++) {
    const siguiente = [];
    while (actual.length) {
      const estado = actual.pop();
      if (visto[estado]) continue;
      visto[estado] = 1;
      const fichas = estado >>> 4;
      const vacio = estado & 15;
      if (tabla[fichas] === 255) tabla[fichas] = costo;
      for (const p of VECINOS[vacio]) {
        let k = 0;
        while (k < 5 && ((fichas >>> (4 * k)) & 15) !== p) k++;
        if (k === 5) actual.push((fichas << 4) | p);
        else siguiente.push(((fichas ^ ((p ^ vacio) << (4 * k))) << 4) | p);
      }
    }
    actual = siguiente;
  }
  return tabla.map((v) => (v === 255 ? 0 : v));
}

export function partir(bytes) {
  if (bytes.length !== TAMANO * GRUPOS.length) throw new Error('La base de patrones está incompleta.');
  return GRUPOS.map((_, g) => bytes.subarray(g * TAMANO, (g + 1) * TAMANO));
}
