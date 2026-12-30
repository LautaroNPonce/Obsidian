// Abrir con la clave maestra y escribir llaves nuevas, todo o nada.
import { ITER_LEGACY, adec, aenc, deriveKey, fb64 } from '../cifrado/cifrado.js';
import { leerCodigo } from '../cifrado/codigos.js';
import { abrirConClave, abrirConRecuperacion, conOtraClave, crearSobre, llaveDeBoveda } from '../cifrado/sobre.js';
import { K, escribirTodoONada, getIter, idLlave, leerSobre, sigueIgual } from '../datos/almacen.js';
import { enSerie, hayBoveda, normalizar } from '../datos/boveda.js';
import { estado } from '../estado.js';
import { showToast } from '../ui/toast.js';

// El código de dispositivo guardado en este celular, o null.
export const codigoGuardado = () => leerCodigo('equipo', localStorage.getItem(K.DEV) || '');

// Devuelve la llave de la bóveda en crudo, o null si la clave no es.
export async function llaveCruda(clave) {
  const sobre = leerSobre(), equipo = await codigoGuardado();
  if (!sobre || !equipo) return null;
  try { return await abrirConClave(sobre, clave, equipo); } catch { return null; }
}
// Comprueba la maestra antes de una acción destructiva.
export async function esLaMaestra(clave) {
  if (await llaveCruda(clave)) return true;
  showToast('Contraseña incorrecta', '#ef4444'); return false;
}
// Bóvedas del formato anterior (PBKDF2). Una pestaña vieja pudo guardar con 310.000
// iteraciones aunque estuviera anotado 600.000: se prueban las dos.
// Devuelve { llave }, { ilegible: true } o null si la clave no es.
export async function abrirAnterior(clave, datos = { v: localStorage.getItem(K.V6), salt: localStorage.getItem(K.SALT), iter: getIter() }) {
  const canario = localStorage.getItem(K.CHK);
  let ilegible = false;
  for (const iter of new Set([datos.iter || ITER_LEGACY, ITER_LEGACY])) {
    try {
      const llave = await deriveKey(clave, fb64(datos.salt), iter);
      try { if (datos.v) { await adec(llave, datos.v); return { llave }; } } catch { }
      if (!canario) continue;
      await adec(llave, canario);
      if (!datos.v) return { llave };
      ilegible = true;
    } catch { }
  }
  return ilegible ? { ilegible: true } : null;
}
// Crea llaves nuevas y re-cifra todo. Prepara todo en memoria y recién al final
// escribe. Devuelve { llave, id }, 'cancelado' o 'cambio' (otra pestaña se adelantó).
export function instalarLlaves(p) {
  return enSerie(async () => {
    const vigente = () => estado.pendiente === p;
    if (!vigente()) return 'cancelado';
    const { sobre, llave } = await crearSobre(p.clave, p.codigos.equipo.bytes, p.codigos.recuperacion.bytes);
    const [boveda, registro, borrador] = await Promise.all([
      aenc(llave, normalizar(p.datos.vaults)), aenc(llave, p.datos.registro.slice(-300)),
      p.datos.borrador ? aenc(llave, p.datos.borrador) : null]);
    // Antes de reemplazar nada: que lo nuevo abra por los dos caminos.
    await abrirConClave(sobre, p.clave, p.codigos.equipo.bytes);
    await adec(await llaveDeBoveda(await abrirConRecuperacion(sobre, p.codigos.recuperacion.bytes)), boveda);
    if (!vigente()) return 'cancelado';
    // Una instalación nueva nunca pisa una bóveda, y nada pisa lo que cambió.
    if ((['nueva', 'restaurar'].includes(p.modo) && hayBoveda()) || !sigueIgual(p.foto)) return 'cambio';
    escribirTodoONada({
      [K.V]: boveda, [K.LOG]: registro, [K.DRAFT]: borrador, [K.DEV]: p.codigos.equipo.texto, [K.ENV]: JSON.stringify(sobre),
      [K.V6]: null, [K.SALT]: null, [K.ITER]: null, [K.CHK]: null, [K.FAIL]: null,
    });
    return { llave, id: sobre.id };
  });
}
// Vuelve a envolver la llave con otra clave: una sola escritura.
// Devuelve true, false (cancelado) o 'cambio'.
export function cambiarContrasena(p) {
  return enSerie(async () => {
    const sobre = leerSobre(), equipo = await codigoGuardado();
    // Las llaves tienen que ser las de esta sesión: otra ventana pudo cambiarlas.
    if (!sobre || !equipo || !sigueIgual(p.foto) || sobre.id !== estado.vistoLlave) return 'cambio';
    const nuevo = await conOtraClave(sobre, p.cruda, p.clave, equipo);
    if (estado.pendiente !== p || !estado.ck) return false;
    if (!sigueIgual(p.foto) || idLlave() !== sobre.id) return 'cambio';
    localStorage.setItem(K.ENV, JSON.stringify(nuevo));
    estado.vistoLlave = nuevo.id;
    return true;
  });
}
