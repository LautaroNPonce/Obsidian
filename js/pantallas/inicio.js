// Crear la contraseña maestra (pasos 1 y 2).
import { ITER_ACTUAL, aenc, b64s, deriveKey } from '../cifrado/cifrado.js';
import { K, escribirTodoONada, saveCfg } from '../datos/almacen.js';
import { hayBoveda, normalizar } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { doCambiarMaster } from './cambio-clave.js';
import { openMain } from './principal.js';
import { calcStr } from '../ui/fortaleza.js';
import { showS } from '../ui/pantalla.js';
import { showToast } from '../ui/toast.js';

export function smStr() {
  const v = document.getElementById('sm-inp').value;
  const w = document.getElementById('sm-sw'); w.style.display = v ? 'block' : 'none'; if (!v) return;
  const s = calcStr(v);
  document.getElementById('sm-sf').style.cssText = `width:${s.pct}%;background:${s.color}`;
  document.getElementById('sm-sl').textContent = s.label; document.getElementById('sm-sl').style.color = s.color;
}
export function smNext() {
  const p = document.getElementById('sm-inp').value;
  if (p.length < 8) { document.getElementById('sm-err').textContent = 'Mínimo 8 caracteres.'; return; }
  if (calcStr(p).score < 2) { document.getElementById('sm-err').textContent = 'Muy débil. Agregá números o símbolos.'; return; }
  estado.masterTemp = p; document.getElementById('sm-err').textContent = '';
  document.getElementById('sc-inp').value = ''; document.getElementById('sc-err').textContent = '';
  showS('s-confirm');
}
export function scNext() {
  const p = document.getElementById('sc-inp').value;
  if (p !== estado.masterTemp) { document.getElementById('sc-err').textContent = 'Las contraseñas no coinciden.'; return; }
  document.getElementById('sc-err').textContent = '';
  if (estado.setupMode === 'change-master') { doCambiarMaster(); return; }
  doSetupComplete();
}
// «Volver» no toca setupMode: antes convertía un cambio de clave en una
// instalación nueva, que reemplazaba la bóveda por una vacía.
export function volverAlPaso1() { showS('s-setup'); }
async function doSetupComplete() {
  // Una instalación nunca pisa una bóveda que ya existe.
  if (hayBoveda()) { if (!estado.ck) showS('s-lock'); return; }
  const clave = estado.masterTemp; if (!clave) return;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const k = await deriveKey(clave, salt, ITER_ACTUAL);
  const nuevas = normalizar({});
  const [boveda, canario] = await Promise.all([aenc(k, nuevas), aenc(k, 'obsidian-ok')]);
  if (hayBoveda()) return; // un segundo toque llegó primero
  try {
    escribirTodoONada({ [K.SALT]: b64s(salt), [K.ITER]: String(ITER_ACTUAL), [K.V]: boveda, [K.CHK]: canario });
  } catch { showToast('No se pudo crear la bóveda: el almacenamiento está lleno o bloqueado.', '#ef4444'); return; }
  estado.ck = k; estado.vaults = nuevas; estado.vistoV = boveda; estado.vistoSal = b64s(salt); estado.logCache = [];
  localStorage.removeItem(K.LOG); localStorage.removeItem(K.DRAFT);
  estado.masterTemp = ''; document.getElementById('sm-inp').value = ''; document.getElementById('sc-inp').value = '';
  saveCfg({ autoBloquearMin: 5, vaultKeys: ['personal'] });
  addLog('Vault creado', 'Configuración inicial completada', 'bi-shield-check', '#10b981');
  await openMain();
}
