// Elegir la clave maestra (pasos 1 y 2): para una bóveda nueva, para pasar una
// anterior, para recuperar o restaurar, y para cambiar la clave.
import { foto } from '../datos/almacen.js';
import { hayBoveda } from '../datos/boveda.js';
import { estado } from '../estado.js';
import { doCambiarMaster } from './cambio-clave.js';
import { mostrarCodigos } from './codigos-papel.js';
import { mostrarBloqueo } from './desbloqueo.js';
import { calcStr, claveAceptable } from '../ui/fortaleza.js';
import { showS, vaciarCamposDeAcceso } from '../ui/pantalla.js';

const TEXTOS = {
  nueva: ['OBSIDIAN · Configuración · Paso 1 de 3', 'Crear contraseña maestra',
    'Con ella se cifra tu bóveda y no se guarda en ningún lado. Usá 14 caracteres o más, o 4 palabras (mejor 5 o 6).'],
  anterior: ['Reforzar tu bóveda · Paso 1 de 3', 'Elegí tu clave maestra',
    'Tu bóveda se abrió. Ahora se cifra de una forma más fuerte y vas a anotar dos códigos en papel. Podés repetir tu clave si tiene 14 caracteres o 4 palabras. Hasta el último paso no cambia nada.'],
  restaurar: ['Restaurar backup · Paso 1 de 3', 'Elegí tu clave maestra',
    'El backup se abrió. Elegí la clave de este celular; después vas a anotar dos códigos en papel.'],
  recuperar: ['Recuperación · Paso 1 de 3', 'Nueva contraseña maestra',
    'El código es correcto. Elegí una clave nueva; después vas a anotar códigos nuevos.'],
  cambiar: ['Cambiar contraseña maestra · Paso 1 de 2', 'Nueva contraseña maestra',
    'Usá 14 caracteres o más, o 4 palabras. Tus códigos en papel siguen siendo los mismos.'],
};

export function mostrarPaso1() {
  const modo = estado.pendiente?.modo || 'nueva';
  const [paso, titulo, detalle] = TEXTOS[modo];
  document.getElementById('sm-badge').textContent = paso;
  document.getElementById('sm-title').textContent = titulo;
  document.getElementById('sm-sub').textContent = detalle;
  document.getElementById('sm-inp').value = ''; document.getElementById('sm-err').textContent = '';
  document.getElementById('sm-sw').style.display = 'none';
  document.getElementById('sm-restaurar').hidden = modo !== 'nueva';
  document.getElementById('sm-cancelar').hidden = modo === 'nueva';
  showS('s-setup');
}
export function smStr() {
  const v = document.getElementById('sm-inp').value;
  const w = document.getElementById('sm-sw'); w.style.display = v ? 'block' : 'none'; if (!v) return;
  const s = calcStr(v);
  document.getElementById('sm-sf').style.cssText = `width:${s.pct}%;background:${s.color}`;
  document.getElementById('sm-sl').textContent = s.label; document.getElementById('sm-sl').style.color = s.color;
}
export function smNext() {
  const p = document.getElementById('sm-inp').value;
  const falta = claveAceptable(p);
  if (falta) { document.getElementById('sm-err').textContent = falta; return; }
  estado.pendiente ||= { modo: 'nueva', foto: foto(), datos: { vaults: {}, registro: [], borrador: null } };
  estado.pendiente.clave = p;
  document.getElementById('sm-err').textContent = '';
  document.getElementById('sc-inp').value = ''; document.getElementById('sc-err').textContent = '';
  document.getElementById('sc-badge').textContent = `Paso 2 de ${estado.pendiente.modo === 'cambiar' ? 2 : 3}`;
  showS('s-confirm');
}
export async function scNext() {
  const p = estado.pendiente; if (!p) return;
  if (document.getElementById('sc-inp').value !== p.clave) { document.getElementById('sc-err').textContent = 'Las contraseñas no coinciden.'; return; }
  document.getElementById('sc-err').textContent = '';
  if (p.modo === 'cambiar') return doCambiarMaster();
  await mostrarCodigos();
}
// «Volver» no toca lo pendiente: antes convertía un cambio de clave en una
// instalación nueva, que reemplazaba la bóveda por una vacía.
export function volverAlPaso1() { showS('s-setup'); }
// Abandonar no escribe nada: todo queda como estaba antes de empezar.
export function cancelarFlujo() {
  const modo = estado.pendiente?.modo;
  estado.pendiente = null; estado.archivo = null; estado.turnoFlujo++;
  vaciarCamposDeAcceso();
  if (modo === 'cambiar' && estado.ck) return showS('s-main');
  if (hayBoveda()) return mostrarBloqueo();
  mostrarPaso1();
}
