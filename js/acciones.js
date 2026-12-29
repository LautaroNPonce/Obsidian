// Qué hace cada botón y campo. La página marca cada uno con data-accion, data-input,
// data-change o data-enter: así no hace falta código dentro del HTML.
import { clearLog } from './pantallas/actividad.js';
import { confirmLimpiarAll, promptCodigosNuevos, saveAL } from './pantallas/ajustes.js';
import { exportBackup, importBackup } from './pantallas/backup.js';
import { promptEliminarVault, promptNewVault, promptRenombrarVault, switchVault } from './pantallas/bovedas.js';
import { startCambiarMaster } from './pantallas/cambio-clave.js';
import { codigosAnotados, comprobarCodigos, verCodigos } from './pantallas/codigos-papel.js';
import { unlockMaster } from './pantallas/desbloqueo.js';
import { cancelEdit, delEntry, editEntry, saveEntry } from './pantallas/entrada.js';
import { autoGen, copyGen, fillFromGen, generate, toggleChip, updateLen, useInAdd } from './pantallas/generador.js';
import { copyHistPass, showHistory } from './pantallas/historial.js';
import { cancelarFlujo, scNext, smNext, smStr, volverAlPaso1 } from './pantallas/inicio.js';
import { copyPass, openUrl, renderList, togglePass } from './pantallas/lista.js';
import { switchTab } from './pantallas/principal.js';
import { doRecuperar, irRecuperar } from './pantallas/recuperar.js';
import { doRestaurar, elegirBackup, irRestaurar } from './pantallas/restaurar.js';
import { installApp } from './pwa/instalar.js';
import { lockVault } from './sesion/bloqueo.js';
import { showStr } from './ui/fortaleza.js';
import { tv } from './ui/pantalla.js';

export const acciones = {
  'ver': el => tv(el.dataset.para, el),
  'paso-1': smNext,
  'paso-2': scNext,
  'volver-paso-1': volverAlPaso1,
  'desbloquear': unlockMaster,
  'cancelar-flujo': cancelarFlujo,
  'codigos-anotados': codigosAnotados,
  'ver-codigos': verCodigos,
  'comprobar-codigos': comprobarCodigos,
  'codigos-nuevos': promptCodigosNuevos,
  'olvide': irRecuperar,
  'recuperar': doRecuperar,
  'ir-restaurar': irRestaurar,
  'restaurar': doRestaurar,
  'instalar': installApp,
  'bloquear': lockVault,
  'pestana': el => switchTab(el.dataset.pestana),
  'nueva-boveda': promptNewVault,
  'renombrar-boveda': promptRenombrarVault,
  'eliminar-boveda': promptEliminarVault,
  'ver-entrada': el => togglePass(el.dataset.id),
  'copiar-entrada': el => copyPass(el.dataset.id),
  'editar-entrada': el => editEntry(el.dataset.id),
  'historial-entrada': el => showHistory(el.dataset.id),
  'eliminar-entrada': el => delEntry(el.dataset.id),
  'copiar-anterior': copyHistPass,
  'abrir-url': openUrl,
  'guardar-entrada': saveEntry,
  'cancelar-edicion': cancelEdit,
  'rellenar-generada': fillFromGen,
  'copiar-generada': copyGen,
  'chip': toggleChip,
  'generar': generate,
  'usar-en-agregar': useInAdd,
  'limpiar-registro': clearLog,
  'cambiar-maestra': startCambiarMaster,
  'exportar': exportBackup,
  'limpiar-todo': confirmLimpiarAll,
};
export const alEscribir = {
  'fortaleza-maestra': smStr,
  'buscar': renderList,
  'fortaleza-entrada': el => showStr(el.value, 'f-sw', 'f-sf', 'f-st'),
  'longitud': () => { updateLen(); autoGen(); },
};
export const alCambiar = {
  'elegir-boveda': el => switchVault(el.value),
  'auto-bloqueo': saveAL,
  'importar': importBackup,
  'elegir-backup': elegirBackup,
};
export const alEnter = {
  'paso-1': smNext,
  'paso-2': scNext,
  'desbloquear': unlockMaster,
  'comprobar-codigos': comprobarCodigos,
  'recuperar': doRecuperar,
  'restaurar': doRestaurar,
};
