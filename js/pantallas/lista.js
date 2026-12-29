// Lista de entradas: filtros, ver, copiar y abrir.
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { calcStr } from '../ui/fortaleza.js';
import { copyToClip } from '../ui/portapapeles.js';
import { esc } from '../ui/texto.js';
import { showToast } from '../ui/toast.js';

const CAT = { 'Social': ['#818cf8', '#1e1f3a'], 'Trabajo': ['#60a5fa', '#172038'], 'Banco': ['#34d399', '#0d2318'], 'Email': ['#fbbf24', '#2a1f06'], 'Entretenimiento': ['#f87171', '#2c1010'], 'Compras': ['#f472b6', '#2a1020'], 'Otro': ['#94a3b8', '#1c2030'] };
const cFg = c => (CAT[c] || CAT.Otro)[0], cBg = c => (CAT[c] || CAT.Otro)[1];
export function buildFilters() {
  const cats = ['all', ...new Set(estado.entries.map(e => e.cat))];
  const row = document.getElementById('frow'); row.innerHTML = '';
  cats.forEach(c => {
    const d = document.createElement('div');
    d.className = 'fchip' + (estado.af === c ? ' active' : ''); d.dataset.cat = c;
    d.textContent = c === 'all' ? `Todas (${estado.entries.length})` : `${c} (${estado.entries.filter(e => e.cat === c).length})`;
    d.onclick = () => { document.querySelectorAll('.fchip').forEach(x => x.classList.remove('active')); d.classList.add('active'); estado.af = c; renderList(); };
    row.appendChild(d);
  });
}
export function renderList() {
  const q = (document.getElementById('search').value || '').toLowerCase();
  const now = Date.now(), d90 = 90 * 24 * 60 * 60 * 1000;
  const pc = {}; estado.entries.forEach(e => { pc[e.pass] = (pc[e.pass] || 0) + 1; });
  const list = estado.entries.filter(e => (estado.af === 'all' || e.cat === estado.af) && (!q || [e.site, e.user || '', e.cat, e.url || ''].some(v => v.toLowerCase().includes(q))));
  const el = document.getElementById('elist');
  if (!list.length) { el.innerHTML = `<div class="empty"><i class="bi bi-${estado.entries.length ? 'search' : 'safe2'}"></i><p>${estado.entries.length ? 'Sin resultados.' : 'Tu bóveda está vacía.<br>Agregá tu primera contraseña.'}</p></div>`; return; }
  el.innerHTML = list.map(e => {
    const isR = pc[e.pass] > 1, isO = e.created && (now - e.created) > d90;
    const wc = isR ? 'wr' : isO ? 'wo' : '';
    const tags = (isR ? `<span class="wtag r"><i class="bi bi-exclamation-triangle"></i>Reutilizada</span>` : '') + (isO ? `<span class="wtag o"><i class="bi bi-clock"></i>+90 días</span>` : '');
    // Antes la URL se inyectaba dentro de un onclick="..." — el escape a &apos;
    // lo deshace el parser HTML y permitía romper el atributo. Ahora va por data-*.
    const rawUrl = e.url ? (/^https?:\/\//i.test(e.url) ? e.url : 'https://' + e.url) : '';
    const urlH = e.url ? `<div class="eurl" data-url="${esc(rawUrl)}" data-accion="abrir-url">${esc(e.url)}</div>` : '';
    return `<div class="ecard ${wc}">
  <div class="etop">
    <div class="eico" style="background:${cBg(e.cat)};color:${cFg(e.cat)}">${esc(String(e.site || '').substring(0, 2).toUpperCase())}</div>
    <div class="einf">
      <div class="esite">${esc(e.site)}</div>
      <div class="emeta"><span class="euser">${esc(e.user || '—')}</span><span class="ecat" style="background:${cBg(e.cat)};color:${cFg(e.cat)}">${esc(e.cat)}</span>${tags}</div>
      ${urlH}
    </div>
  </div>
  <div class="epass-row">
    <div class="epass" id="p${esc(e.id)}">${'•'.repeat(Math.min(String(e.pass || '').length, 18))}</div>
    <button class="ibtn" data-id="${esc(e.id)}" data-accion="ver-entrada" title="Ver/ocultar"><i class="bi bi-eye"></i></button>
    <button class="ibtn" data-id="${esc(e.id)}" data-accion="copiar-entrada" title="Copiar"><i class="bi bi-clipboard"></i></button>
    <button class="ibtn edit" data-id="${esc(e.id)}" data-accion="editar-entrada" title="Editar"><i class="bi bi-pencil"></i></button>
    <button class="ibtn" data-id="${esc(e.id)}" data-accion="historial-entrada" title="Historial"><i class="bi bi-clock-history"></i></button>
    <button class="ibtn del" data-id="${esc(e.id)}" data-accion="eliminar-entrada" title="Eliminar"><i class="bi bi-trash3"></i></button>
  </div>
</div>`;
  }).join('');
}
export const vis = {};
export function togglePass(id) {
  const el = document.getElementById('p' + id); if (!el) return;
  const e = estado.entries.find(x => x.id === id); if (!e) return;
  if (vis[id]) { el.textContent = '•'.repeat(Math.min(e.pass.length, 18)); el.classList.remove('vis'); delete vis[id]; }
  else { el.textContent = e.pass; el.classList.add('vis'); vis[id] = true; addLog('Contraseña viewed', e.site, 'bi-eye', '#8b5cf6'); }
}
export function openUrl(el) {
  try {
    const u = new URL(el.dataset.url);
    if (u.protocol === 'https:' || u.protocol === 'http:') window.open(u.href, '_blank', 'noopener,noreferrer');
  } catch { showToast('URL inválida', '#f59e0b'); }
}
export function copyPass(id) { const e = estado.entries.find(x => x.id === id); if (!e) return; copyToClip(e.pass, 'Contraseña copiada'); addLog('Contraseña copiada', e.site, 'bi-clipboard', '#6366f1'); }
export function updateStats() { document.getElementById('stat-total').textContent = estado.entries.length; document.getElementById('stat-strong').textContent = estado.entries.filter(e => calcStr(e.pass).score >= 3).length; }
