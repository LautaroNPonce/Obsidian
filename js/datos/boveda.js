// La bóveda guardada: leerla y cambiarla sin pisar lo que escribió otra pestaña.
import { adec, aenc } from '../cifrado/cifrado.js';
import { K, formato, idLlave } from './almacen.js';
import { avisos } from './avisos.js';
import { estado, getE } from '../estado.js';

// Las escrituras de la bóveda van de a una: ninguna trabaja sobre datos viejos.
let cola = Promise.resolve();
export function enSerie(fn) { const r = cola.then(fn); cola = r.catch(() => { }); return r; }
export function normalizar(d) { if (!d.personal) d.personal = { name: 'Personal', entries: [] }; return d; }
// Aplica un cambio sobre lo último guardado, también si lo guardó otra pestaña.
// `op` recibe la bóveda y puede devolver false para no hacer nada.
// Devuelve false si no se guardó.
export function cambiarBoveda(op) {
  return enSerie(async () => {
    while (estado.ck) {
      const k = estado.ck, guardada = localStorage.getItem(K.V);
      if (idLlave() !== estado.vistoLlave) break;
      let datos;
      try { datos = normalizar(guardada ? await adec(k, guardada) : {}); } catch { break; }
      if (op(datos) === false) return false;
      const cifrada = await aenc(k, datos);
      if (estado.ck !== k) return false;
      if (localStorage.getItem(K.V) !== guardada) continue;
      try { localStorage.setItem(K.V, cifrada); } catch {
        avisos.sinEspacio();
        return false;
      }
      estado.vaults = datos; estado.vistoV = cifrada;
      if (!estado.vaults[estado.av]) estado.av = Object.keys(estado.vaults)[0];
      estado.entries = getE();
      return true;
    }
    if (estado.ck) avisos.cambioExterno();
    return false;
  });
}
export async function loadVaults() {
  const e = localStorage.getItem(K.V), llave = idLlave();
  let datos = {};
  // Si no se puede leer, se avisa: seguir con una bóveda vacía la pisaría al guardar.
  if (e && estado.ck) { try { datos = await adec(estado.ck, e); } catch { throw new Error('boveda-ilegible'); } }
  estado.vaults = normalizar(datos); estado.vistoV = e; estado.vistoLlave = llave;
}
// Todo lo cifrado con una llave, para pasarlo a otra.
export async function leerTodo(llave) {
  const v = localStorage.getItem(formato() === 'anterior' ? K.V6 : K.V), r = localStorage.getItem(K.LOG), b = localStorage.getItem(K.DRAFT);
  let vaults = {}, registro = [], borrador = null;
  if (v) { try { vaults = await adec(llave, v); } catch { throw new Error('boveda-ilegible'); } }
  if (r) {
    try { registro = await adec(llave, r); }
    catch { try { const plano = JSON.parse(r); if (Array.isArray(plano)) registro = plano; } catch { } }
  }
  if (b) { try { borrador = await adec(llave, b); } catch { } }
  return { vaults: normalizar(vaults), registro, borrador };
}
// Una sal sola, sin bóveda ni canario, es una instalación que quedó a medias.
export function hayBoveda() { return formato() !== 'ninguno'; }
export const buscarEntrada = (d, id) => Object.values(d).find(v => v.entries.some(e => e.id === id));
