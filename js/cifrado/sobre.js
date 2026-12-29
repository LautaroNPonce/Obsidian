// El «sobre»: la llave de la bóveda, al azar, envuelta dos veces. Una con la clave
// maestra y el código de dispositivo; otra con el código de recuperación.
// No toca el almacenamiento.
import { ARGON, derivarArgon } from './argon.js';
import { adec, aenc, b64s, fb64 } from './cifrado.js';

const azar = n => crypto.getRandomValues(new Uint8Array(n));

async function hkdf(secreto, sal, uso) {
  const base = await crypto.subtle.importKey('raw', secreto, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: sal, info: new TextEncoder().encode(`obsidian/v1/${uso}`) },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function envoltura(clave, equipo, sal, kdf) {
  const lento = await derivarArgon(clave.normalize('NFKC'), sal, kdf);
  return hkdf(new Uint8Array([...lento, ...equipo]), sal, 'desbloqueo');
}
export const llaveDeBoveda = cruda => crypto.subtle.importKey('raw', cruda, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
const envolver = (k, cruda) => aenc(k, b64s(cruda));
const desenvolver = async (k, envuelta) => fb64(await adec(k, envuelta));

// Cambia la clave maestra sin tocar la llave ni el código de recuperación. El `id`
// nuevo avisa a las otras pestañas que tienen que volver a desbloquear.
export async function conOtraClave(sobre, cruda, clave, equipo) {
  const sal = azar(16), kdf = { ...ARGON };
  return { ...sobre, id: b64s(azar(12)), kdf, sal: b64s(sal), porClave: await envolver(await envoltura(clave, equipo, sal, kdf), cruda) };
}
export async function crearSobre(clave, equipo, recuperacion) {
  const cruda = azar(32), salRec = azar(16);
  const porRecuperacion = await envolver(await hkdf(recuperacion, salRec, 'recuperacion'), cruda);
  const sobre = await conOtraClave({ v: 1, salRec: b64s(salRec), porRecuperacion }, cruda, clave, equipo);
  return { sobre, llave: await llaveDeBoveda(cruda) };
}
// Las dos devuelven la llave en crudo y fallan si la clave o el código no son.
export const abrirConClave = async (sobre, clave, equipo) =>
  desenvolver(await envoltura(clave, equipo, fb64(sobre.sal), sobre.kdf), sobre.porClave);
export const abrirConRecuperacion = async (sobre, recuperacion) =>
  desenvolver(await hkdf(recuperacion, fb64(sobre.salRec), 'recuperacion'), sobre.porRecuperacion);

// Antes de usar un sobre leído de un archivo: forma correcta y un costo razonable.
export function sobreValido(s) {
  const b64 = x => typeof x === 'string' && x.length <= 200 && /^[A-Za-z0-9+/]+={0,2}$/.test(x);
  const entre = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  return !!s && s.v === 1 && !!s.kdf && entre(s.kdf.m, 19456, 262144) && entre(s.kdf.t, 1, 10) && entre(s.kdf.p, 1, 4)
    && [s.id, s.sal, s.salRec, s.porClave, s.porRecuperacion].every(b64);
}
