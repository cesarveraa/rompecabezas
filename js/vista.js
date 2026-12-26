import { mover, vecinos } from './tablero.js';

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Dibuja un tablero y avisa cuando alguien mueve una ficha.
export class Vista {
  constructor(marco, alTocar) {
    this.marco = marco;
    this.alTocar = alTocar;
    this.fichas = new Map();
  }

  // `imagen` es una dirección o null; `etiqueta` puede ser "numeros" o "letras".
  preparar(tablero, { etiqueta, imagen, nombre }) {
    const n = Math.sqrt(tablero.length);
    this.n = n;
    this.marco.style.setProperty('--n', n);
    this.marco.setAttribute('aria-label', nombre);
    this.marco.classList.toggle('con-imagen', Boolean(imagen));
    this.marco.style.setProperty('--imagen', imagen ? `url("${imagen}")` : 'none');
    this.marco.replaceChildren();
    this.fichas.clear();
    for (let v = 1; v < n * n; v++) {
      const b = document.createElement('button');
      const [fila, columna] = [Math.floor((v - 1) / n), (v - 1) % n];
      b.type = 'button';
      b.className = 'ficha';
      // Misma luz en todas para que el número blanco se lea igual; solo cambia el tono.
      b.style.setProperty('--color', `oklch(0.6 0.23 ${28 + ((v - 1) / (n * n - 2)) * 325})`);
      b.style.setProperty('--parte', `${(columna * 100) / (n - 1)}% ${(fila * 100) / (n - 1)}%`);
      const texto = document.createElement('span');
      texto.textContent = etiqueta === 'letras' ? LETRAS[v - 1] : v;
      b.append(texto);
      b.addEventListener('click', () => this.alTocar(this.tablero.indexOf(v)));
      this.fichas.set(v, b);
      this.marco.append(b);
    }
    this.pintar(tablero);
  }

  pintar(tablero) {
    this.tablero = tablero;
    const libres = vecinos(tablero.indexOf(0), this.n);
    for (const [v, b] of this.fichas) {
      const p = tablero.indexOf(v);
      b.style.translate = `${(p % this.n) * 100}% ${Math.floor(p / this.n) * 100}%`;
      b.classList.toggle('en-su-lugar', p === v - 1);
      // Se siguen pudiendo tocar, pero el teclado y los lectores solo pasan por las que se mueven.
      b.tabIndex = libres.includes(p) ? 0 : -1;
      b.setAttribute('aria-label', `Ficha ${b.textContent}, fila ${Math.floor(p / this.n) + 1}, columna ${(p % this.n) + 1}`);
    }
  }

  senalar(p) {
    for (const [v, b] of this.fichas) b.classList.toggle('pista', this.tablero.indexOf(v) === p);
  }

  negar(p) {
    const b = this.fichas.get(this.tablero[p]);
    b?.animate([{ rotate: '0deg' }, { rotate: '3deg' }, { rotate: '-3deg' }, { rotate: '0deg' }], { duration: 160 });
  }
}

// La flecha indica hacia dónde se desliza la ficha.
export function posicionPorFlecha(tablero, direccion) {
  const n = Math.sqrt(tablero.length);
  const vacio = tablero.indexOf(0);
  const p = { arriba: vacio + n, abajo: vacio - n, izquierda: vacio + 1, derecha: vacio - 1 }[direccion];
  return p >= 0 && p < tablero.length && mover(tablero, p) ? p : null;
}
