// Pantalla de bloqueo.
import { ITER_ACTUAL, ITER_LEGACY, adec, deriveKey, fb64 } from '../cifrado/cifrado.js';
import { K, getIter } from '../datos/almacen.js';
import { saveCanary } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { openMain } from './principal.js';
import { adoptarVersionAnterior, upgradeKdf, verifyKey } from '../sesion/claves.js';

function failState() { try { return JSON.parse(localStorage.getItem(K.FAIL)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } }
export async function unlockMaster() {
  const errEl = document.getElementById('lock-err');
  const fs = failState();
  if (fs.until > Date.now()) {
    errEl.textContent = `Demasiados intentos. Esperá ${Math.ceil((fs.until - Date.now()) / 1000)}s.`; return;
  }
  const p = document.getElementById('lock-inp').value; if (!p) return;
  let usedIter = getIter(), k = null;
  try {
    k = await deriveKey(p, fb64(localStorage.getItem(K.SALT)), usedIter);
    await verifyKey(k);
  } catch {
    k = null;
    // Otra pestaña pudo migrar entre que se leyeron las iteraciones y ahora.
    if (getIter() !== usedIter) {
      usedIter = getIter();
      try {
        const nueva = await deriveKey(p, fb64(localStorage.getItem(K.SALT)), usedIter);
        await verifyKey(nueva); k = nueva;
      } catch { }
    }
    if (!k) { k = await adoptarVersionAnterior(p); usedIter = ITER_LEGACY; }
  }
  if (!k) {
    const n = fs.n + 1;
    const until = n >= 5 ? Date.now() + Math.min(300, Math.pow(2, n - 4) * 5) * 1000 : 0;
    try { localStorage.setItem(K.FAIL, JSON.stringify({ n, until })); } catch { }
    errEl.textContent = until ? 'Contraseña incorrecta. Espera aplicada por intentos repetidos.' : 'Contraseña incorrecta.';
    return;
  }
  estado.ck = k;
  localStorage.removeItem(K.FAIL);
  document.getElementById('lock-inp').value = ''; errEl.textContent = '';
  try { await openMain(); } catch (e) {
    const vieja = e.message === 'boveda-ilegible' && await adoptarVersionAnterior(p);
    if (!vieja) {
      estado.ck = null;
      errEl.textContent = 'No se pudo leer la bóveda guardada. No se borró ni se cambió nada.';
      return;
    }
    estado.ck = vieja; usedIter = ITER_LEGACY;
    await openMain();
  }
  try {
    const chk = localStorage.getItem(K.CHK);
    if (!chk) await saveCanary(); else await adec(estado.ck, chk).catch(saveCanary);
  } catch { } // el canario se puede rehacer en otro momento
  addLog('Vault desbloqueado', 'Acceso con contraseña maestra', 'bi-unlock', '#10b981');
  if (usedIter < ITER_ACTUAL) await upgradeKdf(p);
}
