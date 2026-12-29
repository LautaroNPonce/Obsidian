// Acceso a localStorage: nombres de las claves, preferencias y escritura todo-o-nada.
import { ITER_LEGACY } from '../cifrado/cifrado.js';

export const K = { V: 'vlt_v6', SALT: 'vlt_s6', CFG: 'vlt_c6', LOG: 'vlt_l6', ITER: 'vlt_i6', CHK: 'vlt_k6', FAIL: 'vlt_f6', DRAFT: 'vlt_d6' };
export function getIter() { const v = parseInt(localStorage.getItem(K.ITER), 10); return Number.isFinite(v) && v >= 100000 ? v : ITER_LEGACY; }
// Las preferencias no son imprescindibles: si no entran, la app sigue.
export function saveCfg(c) { try { localStorage.setItem(K.CFG, JSON.stringify(c)); } catch { } }
export function loadCfg() { try { return JSON.parse(localStorage.getItem(K.CFG)) || {}; } catch { return {}; } }
// Escribe varias claves de almacenamiento como si fueran una: si alguna falla,
// las que ya se habían escrito vuelven a su valor anterior.
export function escribirTodoONada(cambios) {
  const hechas = [];
  try {
    for (const [k, v] of Object.entries(cambios)) {
      const antes = localStorage.getItem(k);
      localStorage.setItem(k, v);
      hechas.push([k, antes]);
    }
  } catch (e) {
    for (const [k, antes] of hechas) {
      if (antes === null) localStorage.removeItem(k); else localStorage.setItem(k, antes);
    }
    throw e;
  }
}
