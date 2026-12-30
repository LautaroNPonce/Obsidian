// Ajustes: auto-bloqueo, códigos nuevos y vaciar la bóveda.
import { llaveDeBoveda } from '../cifrado/sobre.js';
import { foto, loadCfg, saveCfg } from '../datos/almacen.js';
import { cambiarBoveda, enSerie, leerTodo } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { renderAlerts } from './alertas.js';
import { guardarBorrador } from './borrador.js';
import { mostrarCodigos } from './codigos-papel.js';
import { buildFilters, renderList, updateStats } from './lista.js';
import { limitarMin } from '../sesion/autobloqueo.js';
import { lockVault } from '../sesion/bloqueo.js';
import { esLaMaestra, llaveCruda } from '../sesion/claves.js';
import { closeModal, openModal } from '../ui/modal.js';
import { esc } from '../ui/texto.js';
import { showToast } from '../ui/toast.js';

export function saveAL() { const m = limitarMin(document.getElementById('al-min').value); document.getElementById('al-min').value = m; estado.alSecs = m * 60; estado.idleSecs = 0; const cfg = loadCfg(); cfg.autoBloquearMin = m; saveCfg(cfg); showToast(`Auto-bloqueo: ${m} min`); }
export function promptCodigosNuevos() {
  openModal('Códigos nuevos', 'Cuando termines, los códigos anteriores dejan de abrir lo que está en este celular. Los backups que ya hiciste siguen pidiendo los de antes: si alguien vio tus códigos, borrá esos backups. Confirmá tu contraseña maestra.',
    `<div class="irow" style="margin-top:4px"><input class="minp" id="m-cod" type="password" autocomplete="current-password" placeholder="Contraseña maestra..."><button class="vbtn" data-accion="ver" data-para="m-cod"><i class="bi bi-eye"></i></button></div>`,
    [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-arrow-right"></i> Continuar', cls: '', fn: confirmarCodigosNuevos }]
  );
}
async function confirmarCodigosNuevos() {
  const clave = document.getElementById('m-cod').value, turno = estado.turnoModal;
  const cruda = await llaveCruda(clave);
  if (!cruda) { showToast('Contraseña incorrecta', '#ef4444'); return; }
  const llave = await llaveDeBoveda(cruda);
  await guardarBorrador(); await enSerie(() => { });
  const antes = foto(), datos = await leerTodo(llave);
  if (turno !== estado.turnoModal || !estado.ck) return;
  // Los códigos se anotan con la app ya bloqueada: el auto-bloqueo no interrumpe.
  closeModal(); lockVault();
  estado.pendiente = { modo: 'codigos', clave, foto: antes, datos };
  await mostrarCodigos();
}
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
