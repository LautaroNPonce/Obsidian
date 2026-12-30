// Celular nuevo: traer la bóveda desde un archivo .vault. Nunca pisa una existente.
import { leerCodigo, textoDeCodigo } from '../cifrado/codigos.js';
import { adec } from '../cifrado/cifrado.js';
import { abrirConClave, abrirConRecuperacion, llaveDeBoveda } from '../cifrado/sobre.js';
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
  document.getElementById('res-rec-wrap').hidden = false;
  showS('s-restaurar');
}
export function elegirBackup(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    estado.archivo = leerArchivo(e.target.result);
    document.getElementById('res-err').textContent = estado.archivo ? '' : 'Archivo inválido o dañado.';
    document.getElementById('res-nombre').textContent = estado.archivo ? file.name : '';
    // Los backups anteriores no tienen códigos.
    const anterior = estado.archivo?.formato === 'anterior';
    document.getElementById('res-equipo-wrap').hidden = anterior;
    document.getElementById('res-rec-wrap').hidden = anterior;
  };
  reader.readAsText(file); input.value = '';
}
export async function doRestaurar() {
  if (estado.ocupado) return;
  const err = document.getElementById('res-err'), archivo = estado.archivo;
  if (!archivo) { err.textContent = 'Elegí primero el archivo .vault.'; return; }
  const clave = document.getElementById('res-clave').value;
  const conCodigo = archivo.formato === 'nuevo' ? document.getElementById('res-rec').value.trim() : '';
  if (!clave && !conCodigo) return;
  if (hayBoveda()) return mostrarBloqueo();
  estado.ocupado = true; err.textContent = 'Abriendo…';
  const turno = estado.turnoFlujo; // «Volver» o bloquear lo cambian
  // Abre el archivo y deja sus datos pendientes de una clave y códigos nuevos.
  const pedirClaveNueva = async (llave, antes) => {
    const vaults = normalizar(await adec(llave, archivo.vaults));
    if (turno !== estado.turnoFlujo) return;
    estado.pendiente = { modo: 'restaurar', foto: antes, datos: { vaults, registro: [], borrador: null } };
    estado.archivo = null;
    vaciarCamposDeAcceso();
    mostrarPaso1();
  };
  try {
    await ceder();
    const antes = foto();
    if (archivo.formato === 'anterior') {
      const r = await abrirAnterior(clave, { v: archivo.vaults, salt: archivo.salt, iter: archivo.iter });
      if (!r?.llave) { err.textContent = 'Contraseña incorrecta para este backup.'; return; }
      return await pedirClaveNueva(r.llave, antes);
    }
    if (conCodigo) {
      const codigo = await leerCodigo('recuperacion', conCodigo);
      if (!codigo) { err.textContent = 'Revisá el código de recuperación: son 28 letras y números.'; return; }
      let abierta;
      try { abierta = await llaveDeBoveda(await abrirConRecuperacion(archivo.llaves, codigo)); }
      catch { err.textContent = 'Ese código de recuperación no es el de este backup.'; return; }
      return await pedirClaveNueva(abierta, antes);
    }
    const equipo = await leerCodigo('equipo', document.getElementById('res-equipo').value);
    if (!equipo) { err.textContent = 'Revisá el código de dispositivo: son 28 letras y números.'; return; }
    let llave;
    try { llave = await llaveDeBoveda(await abrirConClave(archivo.llaves, clave, equipo)); }
    catch { err.textContent = 'La clave o el código no son los de este backup.'; return; }
    await adec(llave, archivo.vaults); // antes de escribir: que de verdad abra
    const texto = await textoDeCodigo('equipo', equipo);
    if (turno !== estado.turnoFlujo || estado.archivo !== archivo || !sigueIgual(antes) || hayBoveda()) return;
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
