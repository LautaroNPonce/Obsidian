// Comprobar la contraseña maestra y re-cifrar con una clave nueva.
import { ITER_ACTUAL, ITER_LEGACY, adec, aenc, b64s, deriveKey, fb64 } from '../cifrado/cifrado.js';
import { K, escribirTodoONada, getIter } from '../datos/almacen.js';
import { enSerie, normalizar } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado, getE } from '../estado.js';
import { avisarCambioExterno } from './bloqueo.js';
import { showToast } from '../ui/toast.js';

// Verifica una clave candidata contra el canary o contra la bóveda.
// Antes: si K.V no existía, CUALQUIER contraseña "desbloqueaba".
export async function verifyKey(k) {
  // Si el canario está dañado, alcanza con que abra la bóveda.
  for (const dato of [localStorage.getItem(K.CHK), localStorage.getItem(K.V)]) {
    if (!dato) continue;
    try { await adec(k, dato); return true; } catch { }
  }
  throw new Error('clave incorrecta');
}
// Comprueba la maestra antes de una acción destructiva.
export async function esLaMaestra(p) {
  try { await verifyKey(await deriveKey(p, fb64(localStorage.getItem(K.SALT)), getIter())); return true; }
  catch { showToast('Contraseña incorrecta', '#ef4444'); return false; }
}
// Una pestaña con la versión publicada sigue escribiendo con 310.000 iteraciones
// (y a veces con sal nueva) aunque acá ya se haya migrado. Si la bóveda abre así,
// se anota como tal y se vuelve a migrar. Devuelve la clave, o null.
export async function adoptarVersionAnterior(p) {
  try {
    const vieja = await deriveKey(p, fb64(localStorage.getItem(K.SALT)), ITER_LEGACY);
    const guardada = localStorage.getItem(K.V);
    await adec(vieja, guardada);
    const canario = await aenc(vieja, 'obsidian-ok');
    // Otra pestaña pudo migrar mientras tanto: anotar el formato viejo encima de
    // la bóveda nueva la dejaría ilegible. Se usa la clave de la nueva.
    if (localStorage.getItem(K.V) !== guardada) {
      const actual = await deriveKey(p, fb64(localStorage.getItem(K.SALT)), getIter());
      await verifyKey(actual);
      return actual;
    }
    try {
      escribirTodoONada({ [K.ITER]: String(ITER_LEGACY), [K.CHK]: canario });
    } catch { } // sin lugar para anotarlo, se vuelve a detectar la próxima vez
    return vieja;
  } catch { return null; }
}
// Migración transparente 310k -> 600k iteraciones (OWASP 2023+). Conserva la sal
// para poder recuperar lo que guarde una pestaña con la versión anterior.
export async function upgradeKdf(p) {
  try {
    if (await reencriptarCon(p, fb64(localStorage.getItem(K.SALT)))) addLog('Cifrado reforzado', `Derivación de clave migrada a ${ITER_ACTUAL.toLocaleString('es-AR')} iteraciones`, 'bi-shield-plus', '#10b981');
  } catch { }
}
// Re-cifra todo con una clave nueva. Prepara todo en memoria y recién al final
// escribe: nunca queda una sal nueva con una bóveda cifrada con la clave vieja.
// Devuelve false, sin escribir, si la app se bloqueó mientras tanto.
export function reencriptarCon(password, sal) {
  const anterior = estado.ck; if (!anterior) return Promise.resolve(false);
  return enSerie(async () => {
    if (estado.ck !== anterior) return false;
    const salt = sal || crypto.getRandomValues(new Uint8Array(16));
    const nk = await deriveKey(password, salt, ITER_ACTUAL);
    if (localStorage.getItem(K.SALT) !== estado.vistoSal) { avisarCambioExterno(); return false; }
    // Se re-cifra lo guardado, no lo que haya en memoria.
    const guardada = localStorage.getItem(K.V);
    let datos;
    try { datos = normalizar(guardada ? await adec(anterior, guardada) : {}); } catch { avisarCambioExterno(); return false; }
    const [boveda, canario, registro] = await Promise.all([aenc(nk, datos), aenc(nk, 'obsidian-ok'), aenc(nk, estado.logCache.slice(-300))]);
    if (estado.ck !== anterior) return false;
    if (localStorage.getItem(K.V) !== guardada) { avisarCambioExterno(); return false; }
    escribirTodoONada({ [K.SALT]: b64s(salt), [K.ITER]: String(ITER_ACTUAL), [K.V]: boveda, [K.CHK]: canario, [K.LOG]: registro });
    estado.ck = nk; estado.vistoV = boveda; estado.vistoSal = b64s(salt); estado.vaults = datos; estado.entries = getE();
    return true;
  });
}
