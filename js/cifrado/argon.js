// Argon2id, con la librería incluida en la app (vendor/). No toca el almacenamiento.
import '../../vendor/argon2.umd.min.js';

// m en KiB (64 MiB). Queda anotado junto a cada bóveda, así se puede subir más adelante.
export const ARGON = { m: 65536, t: 3, p: 1 };

export function derivarArgon(clave, sal, { m, t, p }) {
  return globalThis.hashwasm.argon2id({ password: clave, salt: sal, memorySize: m, iterations: t, parallelism: p, hashLength: 32, outputType: 'binary' });
}
