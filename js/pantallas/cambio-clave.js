// Cambiar la contraseña maestra.
import { deriveKey, fb64 } from '../cifrado/cifrado.js';
import { K, getIter } from '../datos/almacen.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { reencriptarCon, verifyKey } from '../sesion/claves.js';
import { closeModal, openModal } from '../ui/modal.js';
import { showS } from '../ui/pantalla.js';
import { showToast } from '../ui/toast.js';

// ══ CHANGE MASTER ══
// Antes se podía cambiar la maestra sin conocer la actual: bastaba una sesión
// desbloqueada y desatendida para secuestrar la bóveda.
export function startCambiarMaster() {
  openModal('Cambiar contraseña maestra', 'Confirmá tu contraseña maestra <strong>actual</strong> para continuar.',
    `<div class="irow" style="margin-top:4px"><input class="minp" id="m-oldmp" type="password" autocomplete="current-password" spellcheck="false" placeholder="Contraseña actual..."><button class="vbtn" data-accion="ver" data-para="m-oldmp"><i class="bi bi-eye"></i></button></div>`,
    [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-arrow-right"></i> Continuar', cls: '', fn: verifyOldMaster }]
  ); setTimeout(() => document.getElementById('m-oldmp')?.focus(), 100);
}
async function verifyOldMaster() {
  const p = document.getElementById('m-oldmp').value;
  try {
    const salt = fb64(localStorage.getItem(K.SALT));
    const k = await deriveKey(p, salt, getIter());
    await verifyKey(k);
    closeModal(); doStartCambiarMaster();
  } catch { showToast('Contraseña incorrecta', '#ef4444'); }
}
function doStartCambiarMaster() {
  estado.setupMode = 'change-master';
  document.getElementById('sm-badge').textContent = 'Cambiar contraseña maestra';
  document.getElementById('sm-title').textContent = 'Nueva contraseña maestra';
  document.getElementById('sm-sub').textContent = 'El vault completo se re-cifrará con la nueva contraseña.';
  document.getElementById('sm-inp').value = ''; document.getElementById('sm-err').textContent = '';
  document.getElementById('sm-sw').style.display = 'none';
  showS('s-setup');
}
export async function doCambiarMaster() {
  try {
    // La clave nueva se borra recién si el cambio salió bien: así un segundo
    // toque en el botón nunca re-cifra con una clave vacía.
    if (!estado.masterTemp || !await reencriptarCon(estado.masterTemp)) return;
    estado.masterTemp = ''; document.getElementById('sm-inp').value = ''; document.getElementById('sc-inp').value = '';
    localStorage.removeItem(K.FAIL);
    showS('s-main'); estado.setupMode = 'new';
    showToast('Contraseña maestra actualizada');
    addLog('Contraseña maestra cambiada', 'Vault re-cifrado con la nueva contraseña', 'bi-key', '#10b981');
  } catch { showToast('No se pudo cambiar. Sigue valiendo la contraseña anterior.', '#ef4444'); }
}
