// Exportar e importar el archivo .vault.
import { ITER_LEGACY, adec, aenc, deriveKey, fb64 } from '../cifrado/cifrado.js';
import { K, escribirTodoONada, getIter } from '../datos/almacen.js';
import { enSerie, loadVaults } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado, getE } from '../estado.js';
import { renderAlerts } from './alertas.js';
import { buildVSW } from './bovedas.js';
import { buildFilters, renderList, updateStats } from './lista.js';
import { closeModal, openModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

export async function exportBackup() {
  if (!estado.ck) return;
  const backup = JSON.stringify({ v: 7, vaults: localStorage.getItem(K.V), salt: localStorage.getItem(K.SALT), iter: getIter(), exported: new Date().toISOString() });
  const blob = new Blob([backup], { type: 'application/octet-stream' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `vault_backup_${new Date().toISOString().slice(0, 10)}.vault`; a.click(); URL.revokeObjectURL(a.href);
  showToast('Backup exportado'); addLog('Backup exportado', 'Archivo .vault descargado', 'bi-download', '#f59e0b');
}
export function importBackup(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      // Validación estricta: antes el JSON del archivo se incrustaba dentro de un
      // atributo onclick="..." — un .vault malicioso ejecutaba JS con solo abrirlo.
      const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
      const ok = data && typeof data.vaults === 'string' && typeof data.salt === 'string'
        && B64.test(data.vaults) && B64.test(data.salt)
        && data.salt.length <= 64 && data.vaults.length <= 20 * 1024 * 1024;
      if (!ok) { showToast('Archivo inválido o dañado', '#ef4444'); return; }
      estado.pendingImport = { vaults: data.vaults, salt: data.salt, iter: Number.isFinite(data.iter) ? data.iter : null };
      openModal('Importar backup', 'Ingresá la contraseña del backup para restaurar. <strong>Esto reemplaza tu bóveda actual.</strong>',
        `<div class="irow" style="margin-top:4px"><input class="minp" id="m-impmp" type="password" autocomplete="off" spellcheck="false" placeholder="Contraseña del backup..."><button class="vbtn" data-accion="ver" data-para="m-impmp"><i class="bi bi-eye"></i></button></div>`,
        [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-upload"></i> Importar', cls: '', fn: doImportar }]
      );
    } catch { showToast('Error al leer el archivo', '#ef4444'); }
  };
  reader.readAsText(file); input.value = '';
}
async function doImportar() {
  const data = estado.pendingImport; if (!data) return;
  const p = document.getElementById('m-impmp').value;
  const anterior = estado.ck, turno = estado.turnoModal; if (!anterior) return;
  const anotadas = data.iter && data.iter >= 100000 ? data.iter : ITER_LEGACY;
  let k, iter;
  // Un backup puede anotar el formato nuevo y traer la bóveda en el anterior.
  for (const i of new Set([anotadas, ITER_LEGACY])) {
    try {
      const candidata = await deriveKey(p, fb64(data.salt), i); await adec(candidata, data.vaults);
      k = candidata; iter = i; break;
    } catch { }
  }
  if (!k) { showToast('Contraseña incorrecta para este backup', '#ef4444'); return; }
  try {
    const [canario, registro] = await Promise.all([aenc(k, 'obsidian-ok'), aenc(k, [])]);
    const escrito = await enSerie(() => {
      if (estado.ck !== anterior || turno !== estado.turnoModal) return false;
      escribirTodoONada({ [K.V]: data.vaults, [K.SALT]: data.salt, [K.ITER]: String(iter), [K.CHK]: canario, [K.LOG]: registro });
      return true;
    });
    if (!escrito) return;
    localStorage.removeItem(K.DRAFT);
  } catch { showToast('No se pudo importar. Tu bóveda sigue como estaba.', '#ef4444'); return; }
  estado.ck = k; estado.vistoV = data.vaults; estado.vistoSal = data.salt; estado.logCache = []; localStorage.removeItem(K.FAIL);
  estado.pendingImport = null;
  estado.av = 'personal'; await loadVaults(); estado.av = Object.keys(estado.vaults)[0] || 'personal'; estado.entries = getE();
  buildVSW(); renderList(); updateStats(); buildFilters(); renderAlerts();
  document.getElementById('scount').textContent = estado.entries.length;
  closeModal(); showToast('Backup importado correctamente');
  addLog('Backup importado', 'Datos restaurados desde archivo', 'bi-upload', '#10b981');
}
