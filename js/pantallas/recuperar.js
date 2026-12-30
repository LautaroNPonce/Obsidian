// Olvidé la clave maestra: con el código de recuperación se crea una nueva.
import { leerCodigo } from '../cifrado/codigos.js';
import { abrirConRecuperacion, llaveDeBoveda } from '../cifrado/sobre.js';
import { foto, leerSobre } from '../datos/almacen.js';
import { leerTodo } from '../datos/boveda.js';
import { estado } from '../estado.js';
import { mostrarPaso1 } from './inicio.js';
import { ceder, showS, vaciarCamposDeAcceso } from '../ui/pantalla.js';

export function irRecuperar() { vaciarCamposDeAcceso(); showS('s-recuperar'); }
export async function doRecuperar() {
  if (estado.ocupado) return;
  const err = document.getElementById('rec-err');
  estado.ocupado = true;
  const turno = estado.turnoFlujo; // «Volver» o bloquear lo cambian
  try {
    const sobre = leerSobre(), antes = foto();
    const codigo = await leerCodigo('recuperacion', document.getElementById('rec-inp').value);
    if (!codigo) { err.textContent = 'Revisá el código: son 28 letras y números.'; return; }
    err.textContent = 'Comprobando…';
    await ceder();
    let llave;
    try { llave = await llaveDeBoveda(await abrirConRecuperacion(sobre, codigo)); }
    catch { err.textContent = 'Ese código no es el de esta bóveda.'; return; }
    const datos = await leerTodo(llave);
    if (turno !== estado.turnoFlujo) return;
    estado.pendiente = { modo: 'recuperar', foto: antes, datos };
    vaciarCamposDeAcceso();
    mostrarPaso1();
  } catch { err.textContent = 'No se pudo leer la bóveda guardada. No se borró ni se cambió nada.'; }
  finally { estado.ocupado = false; }
}
