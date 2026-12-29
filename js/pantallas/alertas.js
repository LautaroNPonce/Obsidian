// Alertas de contraseñas repetidas o viejas.
import { estado } from '../estado.js';
import { esc } from '../ui/texto.js';

export function renderAlerts() {
  const alerts = []; const pc = {}; const now = Date.now(), d90 = 90 * 24 * 60 * 60 * 1000;
  estado.entries.forEach(e => { pc[e.pass] = (pc[e.pass] || 0) + 1; });
  const seen = new Set();
  estado.entries.forEach(e => {
    if (pc[e.pass] > 1 && !seen.has('r' + e.pass)) {
      seen.add('r' + e.pass);
      const sites = estado.entries.filter(x => x.pass === e.pass).map(x => x.site).join(', ');
      alerts.push({ type: 'danger', msg: `<strong>Contraseña reutilizada</strong> en: ${esc(sites)}. Cambiala en cada sitio.`, icon: 'bi-exclamation-triangle-fill' });
    }
    if (e.created && (now - e.created) > d90 && !seen.has('o' + e.id)) {
      seen.add('o' + e.id);
      const days = Math.floor((now - e.created) / (24 * 60 * 60 * 1000));
      alerts.push({ type: 'warn', msg: `<strong>${esc(e.site)}</strong> — contraseña sin cambiar hace ${esc(days)} días.`, icon: 'bi-clock-history' });
    }
  });
  const badge = document.getElementById('ab');
  alerts.length ? (badge.textContent = alerts.length, badge.style.display = 'inline') : (badge.style.display = 'none');
  const el = document.getElementById('alerts-list');
  if (!alerts.length) { el.innerHTML = '<div class="empty"><i class="bi bi-shield-check"></i><p>Sin alertas. Tu vault está seguro.</p></div>'; return; }
  el.innerHTML = alerts.map(a => `<div class="alert-c ${a.type === 'danger' ? 'danger' : 'warn'}"><div class="alert-hdr" style="color:${a.type === 'danger' ? 'var(--red)' : 'var(--amber)'}"><i class="bi ${a.icon}"></i><span>${a.type === 'danger' ? 'Riesgo alto' : 'Advertencia'}</span></div><div class="alert-body">${a.msg}</div></div>`).join('');
}
