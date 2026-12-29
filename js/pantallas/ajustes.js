// Ajustes: auto-bloqueo y vaciar la bóveda.
import { loadCfg, saveCfg } from '../datos/almacen.js';
import { cambiarBoveda } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { renderAlerts } from './alertas.js';
import { buildFilters, renderList, updateStats } from './lista.js';
import { limitarMin } from '../sesion/autobloqueo.js';
import { esLaMaestra } from '../sesion/claves.js';
import { closeModal, openModal } from '../ui/modal.js';
import { esc } from '../ui/texto.js';
import { showToast } from '../ui/toast.js';

export function saveAL() { const m = limitarMin(document.getElementById('al-min').value); document.getElementById('al-min').value = m; estado.alSecs = m * 60; estado.idleSecs = 0; const cfg = loadCfg(); cfg.autoBloquearMin = m; saveCfg(cfg); showToast(`Auto-bloqueo: ${m} min`); }
export function confirmLimpiarAll() {
  openModal('Eliminar todas las entradas', `Ingresá tu contraseña maestra para vaciar el vault <strong>${esc(estado.vaults[estado.av]?.name)}</strong>.`,
    `<div class="irow" style="margin-top:4px"><input class="minp" id="m-camp" type="password" placeholder="Contraseña maestra..."><button class="vbtn" data-accion="ver" data-para="m-camp"><i class="bi bi-eye"></i></button></div>`,
    [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-trash3"></i> Eliminar todo', cls: 'red', fn: doLimpiarAll }]
  );
}
async function doLimpiarAll() {
  const destino = estado.av, turno = estado.turnoModal;
  if (!await esLaMaestra(document.getElementById('m-camp').value)) return;
  const hecho = await cambiarBoveda(d => {
    if (turno !== estado.turnoModal || !d[destino]) return false;
    d[destino].entries = [];
  });
  if (!hecho) return;
  renderList(); updateStats(); buildFilters(); renderAlerts();
  document.getElementById('scount').textContent = estado.entries.length; closeModal();
  showToast('Vault vaciado', '#ef4444'); addLog('Vault vaciado', 'Todas las entradas eliminadas', 'bi-trash3', '#ef4444');
}
