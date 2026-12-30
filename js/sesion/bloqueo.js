// Bloquear: descarta la clave y todo lo descifrado.
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { guardarBorrador } from '../pantallas/borrador.js';
import { mostrarBloqueo } from '../pantallas/desbloqueo.js';
import { vis } from '../pantallas/lista.js';
import { stopAL } from './autobloqueo.js';
import { closeModal } from '../ui/modal.js';
import { vaciarCamposDeAcceso } from '../ui/pantalla.js';
import { showToast } from '../ui/toast.js';

export function lockVault() {
  // El log se escribe ANTES de descartar la clave.
  addLog('Vault bloqueado', 'Sesión cerrada', 'bi-lock', '#ef4444');
  guardarBorrador(); // lee el formulario antes de que se vacíe
  // Antes `vaults` quedaba descifrado en memoria y el DOM conservaba los datos.
  estado.ck = null; estado.entries = []; estado.vaults = {}; estado.av = 'personal'; estado.logCache = [];
  estado.editId = null; estado.pendiente = null; estado.archivo = null; estado.turnoFlujo++; estado.lastGen = ''; estado.genCopiada = ''; estado.pendingImport = null;
  Object.keys(vis).forEach(k => delete vis[k]);
  stopAL(); closeModal();
  ['elist', 'alerts-list', 'log-list', 'frow', 'm-body', 'm-actions'].forEach(id => {
    const el = document.getElementById(id); if (el) el.innerHTML = '';
  });
  ['f-site', 'f-user', 'f-pass', 'f-url', 'f-notes', 'search'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value = '';
  });
  const gp = document.getElementById('gen-pass'); if (gp) gp.textContent = '';
  vaciarCamposDeAcceso();
  mostrarBloqueo();
}
export function avisarCambioExterno() {
  estado.ck = null; // sin clave, lockVault no reescribe el registro de actividad
  lockVault();
  showToast('La bóveda cambió en otra ventana y no se guardó lo último. Volvé a desbloquear.', '#f59e0b');
}
