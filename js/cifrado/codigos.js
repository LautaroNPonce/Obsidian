// Los códigos que se anotan en papel: 128 bits al azar más dos letras de control,
// en 7 grupos de 4. El control distingue un error de copia de una clave equivocada.
const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sin I, L, O ni U

// `tipo` entra en el control: un código puesto en el campo del otro se rechaza.
async function control(tipo, bytes) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([tipo.charCodeAt(0), ...bytes])));
  return ALFABETO[h[0] >> 3] + ALFABETO[((h[0] & 7) << 2) | (h[1] >> 6)];
}
export async function textoDeCodigo(tipo, bytes) {
  let n = 0n; for (const b of bytes) n = (n << 8n) | BigInt(b);
  n <<= 2n; // 128 bits en 26 letras de 5
  let letras = '';
  for (let i = 25; i >= 0; i--) letras += ALFABETO[Number((n >> BigInt(i * 5)) & 31n)];
  return (letras + await control(tipo, bytes)).match(/.{4}/g).join('-');
}
export async function nuevoCodigo(tipo) {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return { bytes, texto: await textoDeCodigo(tipo, bytes) };
}
// Lo escrito a mano: sin importar mayúsculas, guiones ni O/0 e I/L/1.
export const limpiarCodigo = t => String(t).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
export async function leerCodigo(tipo, texto) {
  const c = limpiarCodigo(texto);
  if (c.length !== 28 || [...c].some(x => !ALFABETO.includes(x))) return null;
  let n = 0n; for (const x of c.slice(0, 26)) n = (n << 5n) | BigInt(ALFABETO.indexOf(x));
  if (n & 3n) return null;
  n >>= 2n;
  const bytes = new Uint8Array(16);
  for (let i = 15; i >= 0; i--) { bytes[i] = Number(n & 255n); n >>= 8n; }
  return c.slice(26) === await control(tipo, bytes) ? bytes : null;
}
