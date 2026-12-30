// Leer un archivo .vault. Solo comprueba la forma: abrirlo necesita la clave.
import { sobreValido } from '../cifrado/sobre.js';

const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
// Validación estricta: antes el JSON del archivo se incrustaba dentro de un
// atributo onclick="..." — un .vault malicioso ejecutaba JS con solo abrirlo.
const b64 = (x, max) => typeof x === 'string' && x.length <= max && B64.test(x);

export function leerArchivo(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { return null; }
  if (!d || !b64(d.vaults, 20 * 1024 * 1024)) return null;
  if (d.v === 8) return sobreValido(d.llaves) ? { formato: 'nuevo', vaults: d.vaults, llaves: d.llaves } : null;
  if (!b64(d.salt, 64)) return null;
  const iter = Number.isFinite(d.iter) ? d.iter : null;
  if (iter > 2_000_000) return null; // colgaría la app calculando
  return { formato: 'anterior', vaults: d.vaults, salt: d.salt, iter };
}
