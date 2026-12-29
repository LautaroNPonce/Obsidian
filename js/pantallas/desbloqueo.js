// Pantalla de bloqueo.
import { leerCodigo, textoDeCodigo } from '../cifrado/codigos.js';
import { abrirConClave, llaveDeBoveda } from '../cifrado/sobre.js';
import { K, formato, foto, leerSobre } from '../datos/almacen.js';
import { leerTodo } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { mostrarPaso1 } from './inicio.js';
import { openMain } from './principal.js';
import { abrirAnterior } from '../sesion/claves.js';
import { ceder, showS, vaciarCamposDeAcceso } from '../ui/pantalla.js';

const ILEGIBLE = 'No se pudo leer la bóveda guardada. No se borró ni se cambió nada.';

export function mostrarBloqueo() {
  const nuevo = formato() === 'nuevo';
  document.getElementById('lock-equipo-wrap').hidden = !nuevo || !!localStorage.getItem(K.DEV);
  document.getElementById('lock-olvide').hidden = !nuevo;
  showS('s-lock');
}
function failState() { try { return JSON.parse(localStorage.getItem(K.FAIL)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } }
function contarFallo(errEl) {
  const n = failState().n + 1;
  const until = n >= 5 ? Date.now() + Math.min(300, Math.pow(2, n - 4) * 5) * 1000 : 0;
  try { localStorage.setItem(K.FAIL, JSON.stringify({ n, until })); } catch { }
  errEl.textContent = until ? 'Contraseña incorrecta. Espera aplicada por intentos repetidos.' : 'Contraseña incorrecta.';
}
export async function unlockMaster() {
  const errEl = document.getElementById('lock-err');
  const fs = failState();
  if (fs.until > Date.now()) {
    errEl.textContent = `Demasiados intentos. Esperá ${Math.ceil((fs.until - Date.now()) / 1000)}s.`; return;
  }
  const p = document.getElementById('lock-inp').value; if (!p || estado.ocupado) return;
  estado.ocupado = true; errEl.textContent = 'Abriendo…';
  try { await ceder(); await abrir(p, errEl); }
  catch { errEl.textContent = ILEGIBLE; }
  finally { estado.ocupado = false; }
}
async function abrir(p, errEl) {
  // Con sal guardada hay (o una versión anterior escribió encima) una bóveda
  // del formato anterior: se abre así y se vuelve a pasar al nuevo.
  if (formato() === 'anterior' || localStorage.getItem(K.SALT)) {
    const antes = foto();
    const r = await abrirAnterior(p);
    if (r?.ilegible) { errEl.textContent = ILEGIBLE; return; }
    if (r) {
      estado.pendiente = { modo: 'anterior', foto: antes, datos: await leerTodo(r.llave) };
      localStorage.removeItem(K.FAIL);
      vaciarCamposDeAcceso();
      return mostrarPaso1();
    }
    if (formato() === 'anterior') return contarFallo(errEl);
  }
  const sobre = leerSobre();
  if (!sobre) { errEl.textContent = ILEGIBLE; return; }
  const guardado = localStorage.getItem(K.DEV);
  const equipo = await leerCodigo('equipo', guardado || document.getElementById('lock-equipo').value);
  if (!equipo) {
    document.getElementById('lock-equipo-wrap').hidden = false;
    errEl.textContent = 'Escribí tu código de dispositivo, el del papel.'; return;
  }
  let cruda;
  try { cruda = await abrirConClave(sobre, p, equipo); } catch {
    // Sin el código guardado no se sabe cuál de los dos está mal.
    if (!guardado) document.getElementById('lock-equipo-wrap').hidden = false;
    return contarFallo(errEl);
  }
  if (!guardado) { try { localStorage.setItem(K.DEV, await textoDeCodigo('equipo', equipo)); } catch { } }
  estado.ck = await llaveDeBoveda(cruda);
  localStorage.removeItem(K.FAIL);
  try { await openMain(); } catch (e) { estado.ck = null; throw e; }
  vaciarCamposDeAcceso();
  addLog('Vault desbloqueado', 'Acceso con contraseña maestra', 'bi-unlock', '#10b981');
}
