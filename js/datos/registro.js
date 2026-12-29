// Registro de actividad, cifrado igual que la bóveda.
import { adec, aenc } from '../cifrado/cifrado.js';
import { K } from './almacen.js';
import { avisos } from './avisos.js';
import { estado } from '../estado.js';

// El registro de actividad se cifra igual que la bóveda: los nombres de sitios
// son metadatos sensibles y antes quedaban en texto plano en localStorage.
export function loadLog() { return estado.logCache; }
export async function saveLogEnc(key) {
  const k = key || estado.ck; if (!k) return;
  try {
    const cifrado = await aenc(k, estado.logCache.slice(-300));
    if ((estado.ck && estado.ck !== k) || localStorage.getItem(K.SALT) !== estado.vistoSal) return;
    localStorage.setItem(K.LOG, cifrado);
  } catch { }
}
export async function loadLogEnc() {
  const raw = localStorage.getItem(K.LOG);
  if (!raw || !estado.ck) { estado.logCache = []; return; }
  try { estado.logCache = await adec(estado.ck, raw); return; } catch { }
  try { const legacy = JSON.parse(raw); if (Array.isArray(legacy)) { estado.logCache = legacy; await saveLogEnc(); return; } } catch { }
  estado.logCache = [];
}
export function addLog(action, detail, icon = 'bi-info-circle', color = '#6366f1') {
  const k = estado.ck; if (!k) return;
  estado.logCache.push({ action, detail, icon, color, ts: Date.now() });
  saveLogEnc(k);
  avisos.nuevoRegistro();
}
