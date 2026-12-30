// Cambiar la contraseña maestra.
import { K, foto } from '../datos/almacen.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { mostrarPaso1 } from './inicio.js';
import { avisarCambioExterno } from '../sesion/bloqueo.js';
import { cambiarContrasena, llaveCruda } from '../sesion/claves.js';
import { closeModal, openModal } from '../ui/modal.js';
import { ceder, showS, vaciarCamposDeAcceso } from '../ui/pantalla.js';
import { showToast } from '../ui/toast.js';

// ══ CHANGE MASTER ══
// Antes se podía cambiar la maestra sin conocer la actual: bastaba una sesión
// desbloqueada y desatendida para secuestrar la bóveda.
export function startCambiarMaster() {
  openModal('Cambiar contraseña maestra', 'Confirmá tu contraseña maestra <strong>actual</strong> para continuar. Tus códigos no cambian: si creés que alguien la conoce, después generá códigos nuevos, que cambian la llave de la bóveda.',
    `<div class="irow" style="margin-top:4px"><input class="minp" id="m-oldmp" type="password" autocomplete="current-password" spellcheck="false" placeholder="Contraseña actual..."><button class="vbtn" data-accion="ver" data-para="m-oldmp"><i class="bi bi-eye"></i></button></div>`,
    [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-arrow-right"></i> Continuar', cls: '', fn: verifyOldMaster }]
  ); setTimeout(() => document.getElementById('m-oldmp')?.focus(), 100);
}
async function verifyOldMaster() {
  const antes = foto(), turno = estado.turnoModal;
  const cruda = await llaveCruda(document.getElementById('m-oldmp').value);
  if (!cruda) { showToast('Contraseña incorrecta', '#ef4444'); return; }
  if (turno !== estado.turnoModal || !estado.ck) return;
  closeModal();
  estado.pendiente = { modo: 'cambiar', cruda, foto: antes };
  mostrarPaso1();
}
export async function doCambiarMaster() {
  const p = estado.pendiente; if (p?.modo !== 'cambiar' || estado.ocupado) return;
  estado.ocupado = true;
  try {
    await ceder();
    const hecho = await cambiarContrasena(p);
    if (hecho === 'cambio') return avisarCambioExterno();
    if (!hecho) return;
    estado.pendiente = null;
    vaciarCamposDeAcceso();
    localStorage.removeItem(K.FAIL);
    showS('s-main');
    showToast('Contraseña maestra actualizada');
    addLog('Contraseña maestra cambiada', 'Tus códigos en papel no cambiaron', 'bi-key', '#10b981');
  } catch { showToast('No se pudo cambiar. Sigue valiendo la contraseña anterior.', '#ef4444'); }
  finally { estado.ocupado = false; }
}
