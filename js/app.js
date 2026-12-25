import { estaResuelto, mezclar, mover, resuelto } from './tablero.js';
import { Vista, posicionPorFlecha } from './vista.js';

const $ = (s) => document.querySelector(s);
const PASOS = { facil: (n) => n * 4, media: (n) => n * n * 3, total: () => Infinity };
// El rival tranquilo resuelve como una persona; los otros, por el camino más corto.
const NIVELES = {
  1: { metodo: 'estrategia', espera: 1300 },
  2: { metodo: 'estrategia', espera: 600 },
  3: { metodo: 'optimo', espera: 450 },
};
const MARCAS = 'rompecabezas-marcas';

let modo = 'solo';
let n = 4;
let imagenPropia = null;
let temaAnterior = 'numeros';
let partida = null;
let reproduccion = null;

const vistas = { a: new Vista($('#tablero-a'), (p) => tocar('a', p)), b: new Vista($('#tablero-b'), (p) => tocar('b', p)) };

/* ---------- Solucionador ---------- */

const trabajador = new Worker(new URL('./trabajador.js', import.meta.url), { type: 'module' });
const pendientes = new Map();
let consulta = 0;
trabajador.onmessage = ({ data }) => {
  const { cumplir, fallar } = pendientes.get(data.id);
  pendientes.delete(data.id);
  if (data.error) fallar(new Error(data.error));
  else cumplir(data.solucion);
};
trabajador.onerror = () => {
  for (const { fallar } of pendientes.values()) fallar(new Error('El solucionador no pudo iniciar en este navegador.'));
  pendientes.clear();
};
const resolver = (tablero, metodo) => new Promise((cumplir, fallar) => {
  pendientes.set(++consulta, { cumplir, fallar });
  trabajador.postMessage({ id: consulta, tablero, metodo: n === 5 ? 'estrategia' : metodo });
});

/* ---------- Partida ---------- */

const nuevoLado = (tablero) => ({ tablero, movimientos: 0 });

function nuevaPartida() {
  terminarRelojes();
  const inicial = mezclar(n, PASOS[$('#mezcla').value](n));
  partida = {
    inicial, a: nuevoLado(inicial), b: nuevoLado(inicial), inicio: null, segundos: 0, ayuda: false, terminada: false,
    mezcla: $('#mezcla').value, clave: `${n}-${$('#mezcla').value}`,
  };
  prepararVistas();
  decir(modo === 'dos'
    ? 'Izquierda: teclas W, A, S y D. Derecha: flechas. También pueden tocar las fichas.'
    : 'Toca una ficha junto al espacio o usa las flechas. El reloj empieza con tu primer movimiento.');
  actualizar();
}

function empezar() {
  if (partida.inicio) return;
  partida.inicio = performance.now();
  partida.reloj = setInterval(() => {
    partida.segundos = Math.floor((performance.now() - partida.inicio) / 1000);
    actualizar();
  }, 250);
  if (modo === 'ia') jugarIA(partida);
}

function terminarRelojes() {
  if (partida) {
    clearInterval(partida.reloj);
    clearTimeout(partida.turno);
  }
  clearTimeout(reproduccion?.turno);
  reproduccion = null;
  $('#solucion').hidden = true;
}

function tocar(lado, p) {
  if (!partida || partida.terminada || reproduccion || (lado === 'b' && modo !== 'dos')) return;
  const nuevo = mover(partida[lado].tablero, p);
  if (!nuevo) return vistas[lado].negar(p);
  empezar();
  aplicar(lado, nuevo);
}

function aplicar(lado, tablero) {
  partida[lado].tablero = tablero;
  partida[lado].movimientos++;
  vistas[lado].senalar(null);
  vistas[lado].pintar(tablero);
  actualizar();
  if (estaResuelto(tablero)) ganar(lado);
}

function ganar(lado) {
  const p = partida;
  const { movimientos } = p[lado];
  const segundos = p.inicio ? (performance.now() - p.inicio) / 1000 : 0;
  terminarRelojes();
  p.terminada = true;
  $(`#tablero-${lado}`).classList.add('completo');
  actualizar();
  if (modo === 'dos') return decir(`Gana ${lado === 'a' ? 'el jugador de la izquierda' : 'el jugador de la derecha'} con ${movimientos} movimientos.`);
  if (lado === 'b') return decir(`La IA terminó primero, en ${movimientos} movimientos. Mezcla otra vez y pide la revancha.`);
  if (p.ayuda) return decir('Rompecabezas resuelto. Con ayuda no se guarda el tiempo.');
  const texto = `${modo === 'ia' ? '¡Le ganaste a la IA!' : '¡Resuelto!'} ${movimientos} movimientos en ${reloj(segundos)}.`;
  decir(texto);
  guardarMarca(p.clave, segundos, movimientos);
  if (n < 5) {
    resolver(p.inicial, 'optimo').then(({ movimientos: optimo }) => {
      if (partida !== p) return;
      decir(`${texto} ${optimo.length === movimientos ? 'Es la solución más corta posible.' : `La solución más corta tenía ${optimo.length}.`}`);
    }).catch(() => {});
  }
}

async function jugarIA(p) {
  const { metodo, espera } = NIVELES[$('#nivel').value];
  try {
    const { movimientos } = await resolver(p.inicial, metodo);
    let i = 0;
    const seguir = () => {
      if (partida !== p || p.terminada) return;
      aplicar('b', mover(p.b.tablero, movimientos[i++]));
      if (!p.terminada) p.turno = setTimeout(seguir, espera);
    };
    if (partida === p && !p.terminada) p.turno = setTimeout(seguir, espera);
  } catch (error) {
    decir(error.message);
  }
}

/* ---------- Pista y solución ---------- */

async function pedirSolucion(metodo) {
  const p = partida;
  const { tablero } = p.a;
  decir('Buscando la solución…');
  try {
    const solucion = await resolver(tablero, metodo);
    // Si mientras tanto el tablero cambió, la respuesta ya no sirve.
    return partida === p && p.a.tablero === tablero && !reproduccion ? solucion : null;
  } catch (error) {
    decir(error.message);
    return null;
  }
}

async function darPista() {
  if (partida.terminada) return;
  const s = await pedirSolucion('optimo');
  if (!s) return;
  partida.ayuda = true;
  vistas.a.senalar(s.movimientos[0]);
  decir(n === 5 ? 'Mueve la ficha marcada.' : `Mueve la ficha marcada. Desde aquí se puede terminar en ${s.movimientos.length} movimientos.`);
}

async function mostrarSolucion() {
  if (partida.terminada) return;
  const metodo = n === 5 ? 'estrategia' : $('#metodo').value;
  const s = await pedirSolucion(metodo);
  if (!s) return;
  partida.ayuda = true;
  empezar();
  reproduccion = { ...s, i: 0, pausada: false };
  $('#solucion').hidden = false;
  $('#pausar').textContent = 'Pausar';
  decir(metodo === 'optimo'
    ? `La solución más corta tiene ${s.movimientos.length} movimientos. La IA revisó ${s.nodos.toLocaleString('es')} posiciones en ${s.ms < 1000 ? `${Math.max(1, Math.round(s.ms))} ms` : `${(s.ms / 1000).toFixed(1)} s`}.`
    : `Resuelto fila por fila, como lo haría una persona: ${s.movimientos.length} movimientos.`);
  actualizar();
  avanzar();
}

function avanzar() {
  const r = reproduccion;
  if (!r) return;
  clearTimeout(r.turno);
  const etapa = r.etapas?.findLast((e) => e.desde <= r.i);
  $('#etapa').textContent = `${etapa ? `${etapa.texto}. ` : ''}Movimiento ${r.i + 1} de ${r.movimientos.length}.`;
  aplicar('a', mover(partida.a.tablero, r.movimientos[r.i++]));
  if (reproduccion && !r.pausada) r.turno = setTimeout(avanzar, 320);
}

function pausar(valor) {
  if (!reproduccion) return;
  reproduccion.pausada = valor;
  $('#pausar').textContent = valor ? 'Continuar' : 'Pausar';
  clearTimeout(reproduccion.turno);
  if (!valor) avanzar();
}

/* ---------- Pantalla ---------- */

const decir = (texto) => { $('#mensaje').textContent = texto; };
const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function actualizar() {
  const tiempo = reloj(partida.segundos);
  $('#datos-a').textContent = `${partida.a.movimientos} mov.   ${tiempo}`;
  $('#datos-b').textContent = `${partida.b.movimientos} mov.`;
  const quieto = partida.terminada || Boolean(reproduccion);
  $('#pista').disabled = quieto;
  $('#resolver').disabled = quieto;
  $('#reiniciar').disabled = Boolean(reproduccion) || partida.a.movimientos === 0;
}

function prepararVistas() {
  const tema = $('#tema').value;
  const imagen = tema === 'propia' ? imagenPropia : tema === 'paisaje' ? new URL('../paisaje.svg', import.meta.url).href : null;
  const base = { etiqueta: tema === 'letras' ? 'letras' : 'numeros', imagen };
  vistas.a.preparar(partida.a.tablero, { ...base, nombre: 'Tu tablero' });
  vistas.b.preparar(partida.b.tablero, { ...base, nombre: modo === 'dos' ? 'Tablero de la derecha' : 'Tablero de la IA' });
  for (const lado of ['a', 'b']) $(`#tablero-${lado}`).classList.toggle('completo', partida.terminada && estaResuelto(partida[lado].tablero));
}

function cambiarModo(nuevo) {
  modo = nuevo;
  $('#rival').hidden = modo === 'solo';
  $('#mesa').classList.toggle('doble', modo !== 'solo');
  $('#ayudas').hidden = modo !== 'solo';
  $('#campo-metodo').hidden = modo !== 'solo' || n === 5;
  $('#campo-nivel').hidden = modo !== 'ia';
  $('#marcas').hidden = modo === 'dos';
  $('#nombre-a').textContent = modo === 'dos' ? 'Izquierda' : 'Tú';
  $('#nombre-b').textContent = modo === 'dos' ? 'Derecha' : 'IA';
  nuevaPartida();
  mostrarMarcas();
}

/* ---------- Mejores tiempos ---------- */

function leerMarcas() {
  try {
    return JSON.parse(localStorage.getItem(MARCAS)) ?? {};
  } catch {
    return {};
  }
}

function guardarMarca(clave, segundos, movimientos) {
  const marcas = leerMarcas();
  marcas[clave] = [...(marcas[clave] ?? []), { segundos, movimientos }].sort((x, y) => x.segundos - y.segundos).slice(0, 5);
  try {
    localStorage.setItem(MARCAS, JSON.stringify(marcas));
  } catch { /* sin almacenamiento, se juega igual */ }
  mostrarMarcas();
}

function mostrarMarcas() {
  const lista = leerMarcas()[`${n}-${$('#mezcla').value}`] ?? [];
  $('#sin-marcas').hidden = lista.length > 0;
  $('#lista-marcas').replaceChildren(...lista.map((m) => {
    const li = document.createElement('li');
    li.textContent = `${reloj(m.segundos)} con ${m.movimientos} movimientos`;
    return li;
  }));
}

/* ---------- Imagen propia ---------- */

// Se recorta al centro y se queda en el navegador: no se sube a ningún lado.
async function usarImagen(archivo) {
  const foto = await createImageBitmap(archivo);
  const lado = Math.min(foto.width, foto.height);
  const lienzo = Object.assign(document.createElement('canvas'), { width: 800, height: 800 });
  lienzo.getContext('2d').drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado, 0, 0, 800, 800);
  imagenPropia = lienzo.toDataURL('image/jpeg', 0.88);
}

/* ---------- Eventos ---------- */

document.querySelectorAll('[name=modo]').forEach((r) => r.addEventListener('change', () => cambiarModo(r.value)));
$('#nuevo').addEventListener('click', nuevaPartida);
$('#pista').addEventListener('click', darPista);
$('#resolver').addEventListener('click', mostrarSolucion);
$('#pausar').addEventListener('click', () => pausar(!reproduccion.pausada));
$('#un-paso').addEventListener('click', () => { pausar(true); avanzar(); });
$('#dejar').addEventListener('click', () => {
  clearTimeout(reproduccion?.turno);
  reproduccion = null;
  $('#solucion').hidden = true;
  decir('Sigue desde aquí.');
  actualizar();
});
$('#reiniciar').addEventListener('click', () => {
  const { inicial, mezcla, clave } = partida;
  terminarRelojes();
  // Repetir un tablero que ya se conoce no cuenta para los tiempos.
  partida = { inicial, a: nuevoLado(inicial), b: nuevoLado(inicial), inicio: null, segundos: 0, ayuda: true, terminada: false, mezcla, clave };
  prepararVistas();
  decir('El mismo tablero, desde el principio. Al repetirlo no se guarda el tiempo.');
  actualizar();
});
$('#ajustes').addEventListener('submit', (e) => e.preventDefault());
$('#tamano').addEventListener('change', (e) => {
  n = Number(e.target.value);
  cambiarModo(modo);
});
$('#mezcla').addEventListener('change', () => { nuevaPartida(); mostrarMarcas(); });
$('#nivel').addEventListener('change', nuevaPartida);
$('#tema').addEventListener('change', (e) => {
  if (e.target.value === 'propia') {
    e.target.value = temaAnterior;
    return $('#archivo').click();
  }
  temaAnterior = e.target.value;
  prepararVistas();
});
$('#archivo').addEventListener('change', async (e) => {
  const [archivo] = e.target.files;
  e.target.value = '';
  if (!archivo) return;
  try {
    await usarImagen(archivo);
    temaAnterior = 'propia';
    $('#tema').value = 'propia';
    prepararVistas();
  } catch {
    decir('No se pudo abrir esa imagen. Prueba con un JPG o un PNG.');
  }
});

// Al elegir una opción con el ratón o el dedo, el teclado vuelve al tablero.
let conPuntero = false;
window.addEventListener('pointerdown', () => { conPuntero = true; }, true);
window.addEventListener('keydown', () => { conPuntero = false; }, true);
window.addEventListener('change', (e) => { if (conPuntero) e.target.blur(); });

const FLECHAS = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' };
const LETRAS = { w: 'arriba', s: 'abajo', a: 'izquierda', d: 'derecha' };
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('select, input')) return;
  const letra = LETRAS[e.key.toLowerCase()];
  const direccion = FLECHAS[e.key] ?? letra;
  if (!direccion || !partida) return;
  e.preventDefault();
  const lado = modo === 'dos' && !letra ? 'b' : 'a';
  const p = posicionPorFlecha(partida[lado].tablero, direccion);
  if (p !== null) tocar(lado, p);
});

cambiarModo('solo');
