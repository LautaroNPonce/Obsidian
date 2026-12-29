// La bóveda guardada: leerla y cambiarla sin pisar lo que escribió otra pestaña.
import { adec, aenc } from '../cifrado/cifrado.js';
import { K } from './almacen.js';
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
      if (localStorage.getItem(K.SALT) !== estado.vistoSal) break;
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
// Canary: permite verificar la contraseña aunque la bóveda esté vacía o borrada.
export async function saveCanary() { if (!estado.ck) return; localStorage.setItem(K.CHK, await aenc(estado.ck, 'obsidian-ok')); }
export async function loadVaults() {
  const e = localStorage.getItem(K.V), sal = localStorage.getItem(K.SALT);
  let datos = {};
  // Si no se puede leer, se avisa: seguir con una bóveda vacía la pisaría al guardar.
  if (e && estado.ck) { try { datos = await adec(estado.ck, e); } catch { throw new Error('boveda-ilegible'); } }
  estado.vaults = normalizar(datos); estado.vistoV = e; estado.vistoSal = sal;
}
// Una sal sola, sin bóveda ni canario, es una instalación que quedó a medias.
export function hayBoveda() { return !!(localStorage.getItem(K.V) || localStorage.getItem(K.CHK)); }
export const buscarEntrada = (d, id) => Object.values(d).find(v => v.entries.some(e => e.id === id));
