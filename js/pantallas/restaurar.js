// Celular nuevo: traer la bóveda desde un archivo .vault. Nunca pisa una existente.
import { leerCodigo, textoDeCodigo } from '../cifrado/codigos.js';
import { adec } from '../cifrado/cifrado.js';
import { abrirConClave, llaveDeBoveda } from '../cifrado/sobre.js';
import { K, escribirTodoONada, foto, saveCfg, sigueIgual } from '../datos/almacen.js';
import { leerArchivo } from '../datos/archivo-backup.js';
import { hayBoveda, normalizar } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { mostrarBloqueo } from './desbloqueo.js';
import { mostrarPaso1 } from './inicio.js';
import { openMain } from './principal.js';
import { abrirAnterior } from '../sesion/claves.js';
import { ceder, showS, vaciarCamposDeAcceso } from '../ui/pantalla.js';

export function irRestaurar() {
  estado.archivo = null; estado.pendiente = null;
  vaciarCamposDeAcceso();
  document.getElementById('res-equipo-wrap').hidden = false;
  showS('s-restaurar');
}
export function elegirBackup(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    estado.archivo = leerArchivo(e.target.result);
    document.getElementById('res-err').textContent = estado.archivo ? '' : 'Archivo inválido o dañado.';
    document.getElementById('res-nombre').textContent = estado.archivo ? file.name : '';
    // Los backups anteriores no tienen código de dispositivo.
    document.getElementById('res-equipo-wrap').hidden = estado.archivo?.formato === 'anterior';
  };
  reader.readAsText(file); input.value = '';
}
export async function doRestaurar() {
  if (estado.ocupado) return;
  const err = document.getElementById('res-err'), archivo = estado.archivo;
  if (!archivo) { err.textContent = 'Elegí primero el archivo .vault.'; return; }
  const clave = document.getElementById('res-clave').value; if (!clave) return;
  if (hayBoveda()) return mostrarBloqueo();
  estado.ocupado = true; err.textContent = 'Abriendo…';
  try {
    await ceder();
    const antes = foto();
    if (archivo.formato === 'anterior') {
      const r = await abrirAnterior(clave, { v: archivo.vaults, salt: archivo.salt, iter: archivo.iter });
      if (!r?.llave) { err.textContent = 'Contraseña incorrecta para este backup.'; return; }
      const vaults = normalizar(await adec(r.llave, archivo.vaults));
      estado.pendiente = { modo: 'restaurar', foto: antes, datos: { vaults, registro: [], borrador: null } };
      estado.archivo = null;
      vaciarCamposDeAcceso();
      return mostrarPaso1();
    }
    const equipo = await leerCodigo('equipo', document.getElementById('res-equipo').value);
    if (!equipo) { err.textContent = 'Revisá el código de dispositivo: son 28 letras y números.'; return; }
    let llave;
    try { llave = await llaveDeBoveda(await abrirConClave(archivo.llaves, clave, equipo)); }
    catch { err.textContent = 'La clave o el código no son los de este backup.'; return; }
    await adec(llave, archivo.vaults); // antes de escribir: que de verdad abra
    const texto = await textoDeCodigo('equipo', equipo);
    if (estado.archivo !== archivo || !sigueIgual(antes) || hayBoveda()) return;
    escribirTodoONada({
      [K.V]: archivo.vaults, [K.DEV]: texto, [K.ENV]: JSON.stringify(archivo.llaves),
      [K.LOG]: null, [K.DRAFT]: null, [K.SALT]: null, [K.ITER]: null, [K.CHK]: null, [K.FAIL]: null,
    });
    estado.ck = llave; estado.archivo = null;
    vaciarCamposDeAcceso();
    saveCfg({ autoBloquearMin: 5 });
    await openMain();
    addLog('Backup restaurado', 'Bóveda restaurada desde un archivo', 'bi-upload', '#10b981');
  } catch { err.textContent = 'No se pudo restaurar: el archivo está dañado o no hay lugar.'; }
  finally { estado.ocupado = false; }
}
