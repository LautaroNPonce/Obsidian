// Arranque: conecta las piezas, escucha la pantalla y decide qué mostrar primero.
import { acciones, alCambiar, alEnter, alEscribir } from './acciones.js';
import { loadCfg } from './datos/almacen.js';
import { avisos } from './datos/avisos.js';
import { hayBoveda } from './datos/boveda.js';
import { estado } from './estado.js';
import { renderLog } from './pantallas/actividad.js';
import { guardarBorrador } from './pantallas/borrador.js';
import { mostrarBloqueo } from './pantallas/desbloqueo.js';
import { generate } from './pantallas/generador.js';
import { cancelarFlujo, mostrarPaso1 } from './pantallas/inicio.js';
import { registrarServiceWorker } from './pwa/actualizacion.js';
import { prepararInstalacion } from './pwa/instalar.js';
import { limitarMin } from './sesion/autobloqueo.js';
import { avisarCambioExterno, lockVault } from './sesion/bloqueo.js';
import { closeModal } from './ui/modal.js';
import { showToast } from './ui/toast.js';

function escuchar(tipo, atributo, tabla) {
  document.addEventListener(tipo, e => {
    if (tipo === 'keydown' && e.key !== 'Enter') return;
    const el = e.target.closest?.(`[data-${atributo}]`);
    if (el) tabla[el.dataset[atributo]]?.(el);
  });
}

function conectarEventos() {
  escuchar('click', 'accion', acciones);
  escuchar('input', 'input', alEscribir);
  escuchar('change', 'change', alCambiar);
  escuchar('keydown', 'enter', alEnter);
  document.getElementById('modal').addEventListener('click', e => { if (e.target === document.getElementById('modal')) closeModal(); });
  // Bloqueo al minimizar o cambiar de pestaña por más de 60s.
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); guardarBorrador(); }
    else if (estado.ck && hiddenAt && Date.now() - hiddenAt > 60000) { lockVault(); showToast('Bloqueado por inactividad', '#f59e0b'); }
    // Sin sesión abierta, lo que quedó a medias se descarta más tarde: anotar en
    // papel apaga la pantalla y no debe perder el paso.
    else if (estado.pendiente && hiddenAt && Date.now() - hiddenAt > 600000) {
      const anotados = !!estado.pendiente.codigos;
      cancelarFlujo();
      if (anotados) showToast('Pasó demasiado tiempo: los códigos que anotaste no sirven.', '#f59e0b');
    }
  });
}

function iniciar() {
  const cfg = loadCfg();
  if (cfg.autoBloquearMin) { const m = limitarMin(cfg.autoBloquearMin); estado.alSecs = m * 60; const el = document.getElementById('al-min'); if (el) el.value = m; }
  if (hayBoveda()) mostrarBloqueo(); else mostrarPaso1();
}

avisos.cambioExterno = avisarCambioExterno;
avisos.sinEspacio = () => showToast('No se pudo guardar: el almacenamiento está lleno o bloqueado. No se cambió nada.', '#ef4444');
avisos.nuevoRegistro = () => { if (document.getElementById('tab-log').classList.contains('active')) renderLog(); };

conectarEventos();
prepararInstalacion();
registrarServiceWorker(guardarBorrador);
generate();
iniciar();
