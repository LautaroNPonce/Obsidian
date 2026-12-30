// Acceso a localStorage: nombres de las claves, preferencias y escritura todo-o-nada.
import { ITER_LEGACY } from '../cifrado/cifrado.js';
import { sobreValido } from '../cifrado/sobre.js';

// V, ENV y DEV son el formato actual. V6, SALT, ITER y CHK quedaron del anterior.
// La bóveda nueva va con otro nombre para que una versión vieja no la pueda pisar.
export const K = { V: 'vlt_v7', V6: 'vlt_v6', ENV: 'vlt_e7', DEV: 'vlt_q7', SALT: 'vlt_s6', CFG: 'vlt_c6', LOG: 'vlt_l6', ITER: 'vlt_i6', CHK: 'vlt_k6', FAIL: 'vlt_f6', DRAFT: 'vlt_d6' };
export function leerSobre() {
  try { const s = JSON.parse(localStorage.getItem(K.ENV)); return sobreValido(s) ? s : null; } catch { return null; }
}
// Cambia cada vez que cambian las llaves: así una pestaña sabe si las suyas sirven.
export const idLlave = () => leerSobre()?.id ?? null;
export function formato() {
  if (localStorage.getItem(K.ENV)) return 'nuevo';
  return localStorage.getItem(K.V6) || localStorage.getItem(K.CHK) ? 'anterior' : 'ninguno';
}
// Cómo estaba lo que abre la bóveda: antes de reemplazarlo se comprueba que siga igual.
export const foto = () => [K.ENV, K.V, K.V6, K.SALT].map(k => localStorage.getItem(k));
export const sigueIgual = antes => foto().every((v, i) => v === antes[i]);
export function getIter() { const v = parseInt(localStorage.getItem(K.ITER), 10); return Number.isFinite(v) && v >= 100000 ? v : ITER_LEGACY; }
// Las preferencias no son imprescindibles: si no entran, la app sigue.
export function saveCfg(c) { try { localStorage.setItem(K.CFG, JSON.stringify(c)); } catch { } }
export function loadCfg() { try { return JSON.parse(localStorage.getItem(K.CFG)) || {}; } catch { return {}; } }
// Escribe varias claves de almacenamiento como si fueran una: si alguna falla,
// las que ya se habían escrito vuelven a su valor anterior. `null` borra.
export function escribirTodoONada(cambios) {
  const hechas = [];
  try {
    for (const [k, v] of Object.entries(cambios)) {
      const antes = localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
      hechas.push([k, antes]);
    }
  } catch (e) {
    for (const [k, antes] of hechas) {
      if (antes === null) localStorage.removeItem(k); else localStorage.setItem(k, antes);
    }
    throw e;
  }
}
