// Bloqueo por inactividad.
import { estado } from '../estado.js';
import { lockVault } from './bloqueo.js';
import { showToast } from '../ui/toast.js';

let alTimer = null;
export const limitarMin = m => Math.min(120, Math.max(1, parseInt(m, 10) || 5));
export function startAL() {
  stopAL(); estado.idleSecs = 0;
  alTimer = setInterval(() => {
    estado.idleSecs++; const rem = estado.alSecs - estado.idleSecs;
    if (rem <= 0) { lockVault(); showToast('Bloqueado por inactividad', '#f59e0b'); return; }
    const el = document.getElementById('cdown');
    if (el) el.textContent = `${Math.floor(rem / 60).toString().padStart(2, '0')}:${(rem % 60).toString().padStart(2, '0')}`;
  }, 1000);
  ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach(ev => document.addEventListener(ev, resetIdle, { passive: true }));
}
function resetIdle() { estado.idleSecs = 0; }
export function stopAL() { if (alTimer) { clearInterval(alTimer); alTimer = null; } ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach(ev => document.removeEventListener(ev, resetIdle)); }
