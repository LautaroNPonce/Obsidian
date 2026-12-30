// Exportar e importar el archivo .vault.
import { leerCodigo } from '../cifrado/codigos.js';
import { adec, aenc } from '../cifrado/cifrado.js';
import { abrirConClave, llaveDeBoveda } from '../cifrado/sobre.js';
import { K, escribirTodoONada, idLlave, leerSobre } from '../datos/almacen.js';
import { leerArchivo } from '../datos/archivo-backup.js';
import { enSerie, loadVaults, normalizar } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado, getE } from '../estado.js';
import { renderAlerts } from './alertas.js';
import { buildVSW } from './bovedas.js';
import { buildFilters, renderList, updateStats } from './lista.js';
import { abrirAnterior, codigoGuardado } from '../sesion/claves.js';
import { closeModal, openModal } from '../ui/modal.js';
import { ceder } from '../ui/pantalla.js';
import { showToast } from '../ui/toast.js';

export async function exportBackup() {
  const llaves = leerSobre(); if (!estado.ck || !llaves) return;
  // El sobre va adentro: en otro celular se abre con la clave y el código del papel.
  const backup = JSON.stringify({ v: 8, llaves, vaults: localStorage.getItem(K.V), exported: new Date().toISOString() });
  const blob = new Blob([backup], { type: 'application/octet-stream' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `vault_backup_${new Date().toISOString().slice(0, 10)}.vault`; a.click(); URL.revokeObjectURL(a.href);
  showToast('Backup exportado'); addLog('Backup exportado', 'Archivo .vault descargado', 'bi-download', '#f59e0b');
}
export function importBackup(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const archivo = leerArchivo(e.target.result);
    if (!archivo) { showToast('Archivo inválido o dañado', '#ef4444'); return; }
    estado.pendingImport = archivo;
    const campoCodigo = archivo.formato === 'nuevo'
      ? `<input class="minp" id="m-impeq" type="text" autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="Código de dispositivo (vacío: el de este celular)" style="width:100%;margin-top:8px">` : '';
    openModal('Importar backup', 'Ingresá la contraseña del backup. <strong>Reemplaza todas tus entradas</strong>; tu clave maestra y tus códigos no cambian.',
      `<div class="irow" style="margin-top:4px"><input class="minp" id="m-impmp" type="password" autocomplete="off" spellcheck="false" placeholder="Contraseña del backup..."><button class="vbtn" data-accion="ver" data-para="m-impmp"><i class="bi bi-eye"></i></button></div>${campoCodigo}`,
      [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-upload"></i> Importar', cls: '', fn: doImportar }]
    );
  };
  reader.readAsText(file); input.value = '';
}
// La llave del archivo, o null con el aviso ya mostrado.
async function llaveDelArchivo(archivo, clave) {
  if (archivo.formato === 'anterior') {
    const r = await abrirAnterior(clave, { v: archivo.vaults, salt: archivo.salt, iter: archivo.iter });
    if (r?.llave) return r.llave;
  } else {
    const escrito = document.getElementById('m-impeq').value.trim();
    const equipo = escrito ? await leerCodigo('equipo', escrito) : await codigoGuardado();
    if (!equipo) { showToast('Revisá el código de dispositivo', '#ef4444'); return null; }
    try { return await llaveDeBoveda(await abrirConClave(archivo.llaves, clave, equipo)); } catch { }
  }
  const deAntes = archivo.formato === 'nuevo' && archivo.llaves.id !== idLlave();
  showToast(deAntes ? 'No abrió. Si el backup es anterior, usá la contraseña y el código de dispositivo de ese momento.'
    : 'Contraseña o código incorrectos para este backup', '#ef4444');
  return null;
}
async function doImportar() {
  const archivo = estado.pendingImport; if (!archivo || estado.ocupado) return;
  const clave = document.getElementById('m-impmp').value;
  const anterior = estado.ck, turno = estado.turnoModal; if (!anterior) return;
  estado.ocupado = true;
  try {
    await ceder();
    const llave = await llaveDelArchivo(archivo, clave); if (!llave) return;
    const datos = normalizar(await adec(llave, archivo.vaults));
    // Las entradas pasan a tu llave: tu clave y tus códigos siguen valiendo.
    const escrito = await enSerie(async () => {
      const vale = () => estado.ck === anterior && turno === estado.turnoModal && idLlave() === estado.vistoLlave;
      if (!vale()) return false;
      // No se reemplaza una bóveda que esta sesión ya no puede leer.
      const actual = localStorage.getItem(K.V);
      if (actual) await adec(anterior, actual);
      const cifrada = await aenc(anterior, datos);
      if (!vale()) return false;
      escribirTodoONada({ [K.V]: cifrada, [K.DRAFT]: null });
      return true;
    });
    if (!escrito) return;
  } catch { showToast('No se pudo importar. Tu bóveda sigue como estaba.', '#ef4444'); return; }
  finally { estado.ocupado = false; }
  estado.pendingImport = null;
  estado.av = 'personal'; await loadVaults(); estado.av = Object.keys(estado.vaults)[0] || 'personal'; estado.entries = getE();
  buildVSW(); renderList(); updateStats(); buildFilters(); renderAlerts();
  document.getElementById('scount').textContent = estado.entries.length;
  closeModal(); showToast('Backup importado correctamente');
  addLog('Backup importado', 'Datos restaurados desde archivo', 'bi-upload', '#10b981');
}
