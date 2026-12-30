// Mostrar los dos códigos, comprobar que quedaron anotados y recién ahí guardar.
import { limpiarCodigo, nuevoCodigo } from '../cifrado/codigos.js';
import { saveCfg } from '../datos/almacen.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { exportBackup } from './backup.js';
import { openMain } from './principal.js';
import { avisarCambioExterno } from '../sesion/bloqueo.js';
import { instalarLlaves } from '../sesion/claves.js';
import { closeModal, openModal } from '../ui/modal.js';
import { ceder, showS, vaciarCamposDeAcceso } from '../ui/pantalla.js';
import { showToast } from '../ui/toast.js';

const REGISTRO = {
  nueva: ['Vault creado', 'Configuración inicial completada'],
  anterior: ['Cifrado reforzado', 'Bóveda pasada al formato nuevo, con códigos en papel'],
  restaurar: ['Backup restaurado', 'Bóveda restaurada desde un archivo'],
  recuperar: ['Cuenta recuperada', 'Clave maestra y códigos nuevos'],
  codigos: ['Códigos renovados', 'Los códigos anteriores dejaron de servir'],
};
const ultimos = codigo => codigo.texto.replaceAll('-', '').slice(-4);

// Los archivos ya exportados no cambian: piden lo que valía cuando se crearon.
function avisarCodigosNuevos() {
  openModal('Códigos guardados', 'Guardá el papel nuevo.',
    '<p class="msub">Los backups que hiciste antes siguen pidiendo la contraseña y los códigos de ese momento. Exportá un backup nuevo antes de tirar el papel viejo.</p>',
    [{ lbl: 'Después', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-download"></i> Exportar backup', cls: '', fn: () => { closeModal(); exportBackup(); } }]
  );
}

export async function mostrarCodigos() {
  const p = estado.pendiente; if (!p) return;
  if (!p.codigos) {
    const codigos = { equipo: await nuevoCodigo('equipo'), recuperacion: await nuevoCodigo('recuperacion') };
    if (estado.pendiente !== p) return;
    p.codigos = codigos;
  }
  verCodigos();
  showS('s-codigos');
}
export function verCodigos() {
  const c = estado.pendiente?.codigos; if (!c) return;
  document.getElementById('cod-equipo').textContent = c.equipo.texto;
  document.getElementById('cod-rec').textContent = c.recuperacion.texto;
  document.getElementById('cod-ver').hidden = false;
  document.getElementById('cod-comprobar').hidden = true;
  document.getElementById('cod-err').textContent = '';
}
export function codigosAnotados() {
  for (const id of ['cod-equipo', 'cod-rec']) document.getElementById(id).textContent = '';
  for (const id of ['cod-chk-equipo', 'cod-chk-rec', 'cod-chk-clave']) document.getElementById(id).value = '';
  document.getElementById('cod-ver').hidden = true;
  document.getElementById('cod-comprobar').hidden = false;
}
export async function comprobarCodigos() {
  const p = estado.pendiente; if (!p?.codigos || estado.ocupado) return;
  const err = document.getElementById('cod-err');
  const coincide = (id, codigo) => limpiarCodigo(document.getElementById(id).value) === ultimos(codigo);
  if (!coincide('cod-chk-equipo', p.codigos.equipo) || !coincide('cod-chk-rec', p.codigos.recuperacion)) {
    err.textContent = 'Algo no coincide. Revisá lo anotado en el papel.'; return;
  }
  // Sin esto, quien agarre el celular en este paso se quedaría con la bóveda.
  if (document.getElementById('cod-chk-clave').value.normalize('NFKC') !== p.clave.normalize('NFKC')) {
    err.textContent = 'La contraseña maestra no es la que elegiste.'; return;
  }
  estado.ocupado = true; err.textContent = 'Cifrando…';
  try {
    await ceder();
    const hecho = await instalarLlaves(p);
    if (hecho === 'cancelado') return;
    if (hecho === 'cambio') {
      avisarCambioExterno();
      return showToast('La bóveda cambió en otra ventana. Los códigos que anotaste no sirven.', '#f59e0b');
    }
    estado.ck = hecho.llave; estado.vistoLlave = hecho.id; estado.pendiente = null;
    vaciarCamposDeAcceso();
    if (p.modo === 'nueva') saveCfg({ autoBloquearMin: 5, vaultKeys: ['personal'] });
    await openMain();
    addLog(...REGISTRO[p.modo], 'bi-shield-check', '#10b981');
    if (p.modo === 'nueva' || p.modo === 'restaurar') showToast('Códigos guardados');
    else avisarCodigosNuevos();
  } catch { err.textContent = 'No se pudo guardar. No se cambió nada.'; }
  finally { estado.ocupado = false; }
}
