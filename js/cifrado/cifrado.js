// Cifrado: PBKDF2 para derivar la clave y AES-256-GCM para cifrar. No toca el almacenamiento.

// ══ base64 por chunks (evita stack overflow con vaults grandes) ══
function u8b64(u8) {
  let out = ''; const TRAMO = 0x8000;
  for (let i = 0; i < u8.length; i += TRAMO) out += String.fromCharCode.apply(null, u8.subarray(i, i + TRAMO));
  return btoa(out);
}
// ══ Iteraciones PBKDF2 versionadas (migración transparente) ══
export const ITER_ACTUAL = 600000;
export const ITER_LEGACY = 310000;
export async function deriveKey(p, salt, iter) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), { name: 'PBKDF2' }, false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function aenc(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
  const b = new Uint8Array(12 + ct.byteLength); b.set(iv); b.set(new Uint8Array(ct), 12);
  return u8b64(b);
}
export async function adec(key, b64) {
  const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
export const b64s = a => u8b64(a);
export const fb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
