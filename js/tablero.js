// Un tablero es una lista de n × n números; 0 es el espacio vacío.
// Un movimiento es la posición de la ficha que se desliza hacia el espacio.

export const resuelto = (n) => Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));

export const estaResuelto = (t) => t.every((v, i) => v === (i + 1) % t.length);

export function vecinos(p, n) {
  const salida = [];
  if (p >= n) salida.push(p - n);
  if (p < n * (n - 1)) salida.push(p + n);
  if (p % n > 0) salida.push(p - 1);
  if (p % n < n - 1) salida.push(p + 1);
  return salida;
}

export function mover(t, p) {
  const n = Math.sqrt(t.length);
  const vacio = t.indexOf(0);
  if (!vecinos(vacio, n).includes(p)) return null;
  const nuevo = [...t];
  nuevo[vacio] = t[p];
  nuevo[p] = 0;
  return nuevo;
}

// La mitad de los órdenes posibles no se puede resolver: depende de las inversiones y de la fila del espacio.
export function tieneSolucion(t) {
  const n = Math.sqrt(t.length);
  const fichas = t.filter(Boolean);
  let inversiones = 0;
  for (let i = 0; i < fichas.length; i++) for (let j = i + 1; j < fichas.length; j++) if (fichas[i] > fichas[j]) inversiones++;
  if (n % 2) return inversiones % 2 === 0;
  return (inversiones + Math.floor(t.indexOf(0) / n)) % 2 === 1;
}

// `pasos` limita la dificultad; sin límite, se reparte al azar entre todos los tableros con solución.
export function mezclar(n, pasos = Infinity, azar = Math.random) {
  let t = resuelto(n);
  if (Number.isFinite(pasos)) {
    let anterior = -1;
    for (let i = 0; i < pasos; i++) {
      const vacio = t.indexOf(0);
      const opciones = vecinos(vacio, n).filter((p) => p !== anterior);
      const p = opciones[Math.floor(azar() * opciones.length)];
      t = mover(t, p);
      anterior = vacio;
    }
  } else {
    do {
      for (let i = t.length - 1; i > 0; i--) {
        const j = Math.floor(azar() * (i + 1));
        [t[i], t[j]] = [t[j], t[i]];
      }
    } while (!tieneSolucion(t));
  }
  return estaResuelto(t) ? mezclar(n, pasos, azar) : t;
}
