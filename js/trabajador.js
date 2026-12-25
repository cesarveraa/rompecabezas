import { partir } from './solucion/patrones.js';
import { resolverOptimo } from './solucion/optimo.js';
import { resolverConEstrategia } from './solucion/estrategia.js';

// Resolver puede tardar más de un segundo: corre aparte para no congelar el juego.
let patrones;

async function cargarPatrones() {
  const respuesta = await fetch(new URL('../datos/patrones.bin.gz', import.meta.url));
  if (!respuesta.ok) throw new Error('No se pudo cargar la base de patrones. Revisa tu conexión.');
  const bytes = new Uint8Array(await respuesta.arrayBuffer());
  // Algunos servidores ya entregan el archivo descomprimido.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return partir(bytes);
  const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return partir(new Uint8Array(await new Response(flujo).arrayBuffer()));
}

self.onmessage = async ({ data: { id, tablero, metodo } }) => {
  try {
    if (metodo === 'optimo' && tablero.length === 16) patrones ??= await cargarPatrones();
    const inicio = performance.now();
    const solucion = metodo === 'optimo' ? resolverOptimo(tablero, patrones) : resolverConEstrategia(tablero);
    self.postMessage({ id, solucion: { ...solucion, ms: performance.now() - inicio } });
  } catch (error) {
    self.postMessage({ id, error: error.message });
  }
};
