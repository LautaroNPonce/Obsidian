// Pestaña de actividad.
import { loadLog, saveLogEnc } from '../datos/registro.js';
import { estado } from '../estado.js';
import { esc } from '../ui/texto.js';
import { showToast } from '../ui/toast.js';

export function renderLog() {
  const log = loadLog().slice().reverse();
  const el = document.getElementById('log-list');
  if (!log.length) { el.innerHTML = '<div class="empty"><i class="bi bi-journal-text"></i><p>Sin actividad registrada aún.</p></div>'; return; }
  el.innerHTML = '<div style="background:var(--card);border:1.5px solid var(--border);border-radius:var(--r);padding:4px 16px">' +
    log.map(l => `<div class="log-e">
  <div class="log-ico" style="background:${esc(l.color)}20;color:${esc(l.color)}"><i class="bi ${esc(l.icon)}"></i></div>
  <div class="log-txt"><div class="log-act">${esc(l.action)}</div><div class="log-det">${esc(l.detail)}</div></div>
  <div class="log-t">${new Date(l.ts).toLocaleDateString()} ${new Date(l.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
</div>`).join('') + '</div>';
}
export function clearLog() { if (!confirm('¿Limpiar el registro de actividad?')) return; estado.logCache = []; saveLogEnc(); renderLog(); showToast('Registro limpiado'); }
