// Contraseñas anteriores de una entrada.
import { estado } from '../estado.js';
import { closeModal, openModal } from '../ui/modal.js';
import { copyToClip } from '../ui/portapapeles.js';
import { esc } from '../ui/texto.js';

export function showHistory(id) {
  const e = estado.entries.find(x => x.id === id); if (!e) return;
  const hist = e.history || [];
  const body = hist.length ? '<div style="background:var(--input);border-radius:var(--r);overflow:hidden">' + hist.slice().reverse().map((h, idx) => `
<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid var(--border)">
  <span style="font-family:var(--mono);font-size:13px;color:var(--text2)">${'•'.repeat(Math.min(String(h.pass || '').length, 18))}</span>
  <div style="display:flex;align-items:center;gap:8px">
    <span style="font-size:11px;color:var(--muted);font-family:var(--mono)">${new Date(h.ts).toLocaleDateString()}</span>
    <button class="ibtn" data-histidx="${esc(idx)}" data-entryid="${esc(e.id)}" data-accion="copiar-anterior"><i class="bi bi-clipboard"></i></button>
  </div>
</div>`).join('') + '</div>' : '<p style="color:var(--muted);font-size:13px;padding:8px 0">Sin historial aún.</p>';
  openModal(`Historial — ${esc(e.site)}`, 'Últimas 10 contraseñas anteriores', body, [{ lbl: 'Cerrar', cls: 'sec', fn: closeModal }]);
}
export function copyHistPass(btn) {
  const eid = btn.dataset.entryid;
  const idx = parseInt(btn.dataset.histidx);
  const e = estado.entries.find(x => x.id === eid); if (!e) return;
  const hist = (e.history || []).slice().reverse();
  if (hist[idx]) copyToClip(hist[idx].pass, 'Contraseña copiada');
}
