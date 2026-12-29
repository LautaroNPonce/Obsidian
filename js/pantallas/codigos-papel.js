// Mostrar los dos códigos, comprobar que quedaron anotados y recién ahí guardar.
import { limpiarCodigo, nuevoCodigo } from '../cifrado/codigos.js';
import { saveCfg } from '../datos/almacen.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { openMain } from './principal.js';
import { avisarCambioExterno } from '../sesion/bloqueo.js';
import { instalarLlaves } from '../sesion/claves.js';
import { ceder, showS, vaciarCamposDeAcceso } from '../ui/pantalla.js';

const REGISTRO = {
  nueva: ['Vault creado', 'Configuración inicial completada'],
  anterior: ['Cifrado reforzado', 'Bóveda pasada al formato nuevo, con códigos en papel'],
  restaurar: ['Backup restaurado', 'Bóveda restaurada desde un archivo'],
  recuperar: ['Cuenta recuperada', 'Clave maestra y códigos nuevos'],
  codigos: ['Códigos renovados', 'Los códigos anteriores dejaron de servir'],
};
const ultimos = codigo => codigo.texto.replaceAll('-', '').slice(-4);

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
  for (const id of ['cod-chk-equipo', 'cod-chk-rec']) document.getElementById(id).value = '';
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
  estado.ocupado = true; err.textContent = 'Cifrando…';
  try {
    await ceder();
    const hecho = await instalarLlaves(p);
    if (hecho === 'cancelado') return;
    if (hecho === 'cambio') return avisarCambioExterno();
    estado.ck = hecho.llave; estado.vistoLlave = hecho.id; estado.pendiente = null;
    vaciarCamposDeAcceso();
    if (p.modo === 'nueva') saveCfg({ autoBloquearMin: 5, vaultKeys: ['personal'] });
    await openMain();
    addLog(...REGISTRO[p.modo], 'bi-shield-check', '#10b981');
  } catch { err.textContent = 'No se pudo guardar. No se cambió nada.'; }
  finally { estado.ocupado = false; }
}
