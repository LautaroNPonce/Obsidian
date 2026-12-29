// Pantalla principal y pestañas.
import { loadCfg } from '../datos/almacen.js';
import { loadVaults } from '../datos/boveda.js';
import { loadLogEnc } from '../datos/registro.js';
import { estado, getE } from '../estado.js';
import { renderLog } from './actividad.js';
import { renderAlerts } from './alertas.js';
import { recuperarBorrador } from './borrador.js';
import { buildVSW } from './bovedas.js';
import { cancelEdit, edicionSinCambios } from './entrada.js';
import { buildFilters, renderList, updateStats } from './lista.js';
import { limitarMin, startAL } from '../sesion/autobloqueo.js';
import { showS } from '../ui/pantalla.js';

export async function openMain() {
  await loadVaults(); await loadLogEnc(); estado.entries = getE();
  showS('s-main');
  buildVSW(); updateStats(); buildFilters(); renderList(); renderAlerts(); renderLog();
  document.getElementById('hdr-vault').textContent = estado.vaults[estado.av]?.name || 'Personal';
  document.getElementById('sv-name').textContent = estado.vaults[estado.av]?.name || '—';
  document.getElementById('scount').textContent = estado.entries.length;
  const cfg = loadCfg(); const m = limitarMin(cfg.autoBloquearMin);
  document.getElementById('al-min').value = m; estado.alSecs = m * 60;
  startAL();
  await recuperarBorrador();
}
export function switchTab(t) {
  // Una edición abandonada sin cambios se cierra; con cambios se conserva.
  if (t !== 'add' && t !== 'gen' && edicionSinCambios()) cancelEdit();
  document.querySelectorAll('.tab').forEach(e => e.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(e => e.classList.remove('active'));
  const tabs = ['vault', 'alerts', 'add', 'gen', 'log', 'settings'];
  document.querySelectorAll('.tab')[tabs.indexOf(t)].classList.add('active');
  document.getElementById('tab-' + t).classList.add('active');
  if (t === 'settings') { document.getElementById('scount').textContent = estado.entries.length; document.getElementById('sv-name').textContent = estado.vaults[estado.av]?.name || '—'; }
  if (t === 'log') renderLog();
}
