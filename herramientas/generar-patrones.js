// Genera datos/patrones.bin.gz. Solo hace falta si se cambian los grupos.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { GRUPOS, generarGrupo } from '../js/solucion/patrones.js';

const bytes = Buffer.concat(GRUPOS.map((g) => Buffer.from(generarGrupo(g))));
const comprimido = gzipSync(bytes, { level: 9 });
writeFileSync(new URL('../datos/patrones.bin.gz', import.meta.url), comprimido);
console.log(`${GRUPOS.length} grupos, ${(comprimido.length / 1024).toFixed(0)} KB`);
