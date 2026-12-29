// Generador de contraseñas.
import { estado } from '../estado.js';
import { switchTab } from './principal.js';
import { showStr } from '../ui/fortaleza.js';
import { copyToClip } from '../ui/portapapeles.js';
import { showToast } from '../ui/toast.js';

const CH = { upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', numbers: '0123456789', symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?' };
function getChips() { const r = {}; document.querySelectorAll('.tchip').forEach(c => { r[c.dataset.key] = c.classList.contains('on') }); return r; }
export function generate() {
  const ch = getChips(); let pool = '';
  if (ch.upper) pool += CH.upper; if (ch.lower) pool += CH.lower; if (ch.numbers) pool += CH.numbers; if (ch.symbols) pool += CH.symbols;
  if (ch.noambig) pool = pool.replace(/[0Ol1I]/g, '');
  if (!pool) { showToast('Seleccioná al menos un tipo', '#f59e0b'); return; }
  const len = parseInt(document.getElementById('gen-len').value);
  // Rechazo de muestras para evitar el sesgo del operador módulo.
  const N = pool.length, limit = Math.floor(0x100000000 / N) * N;
  let p = ''; const buf = new Uint32Array(64);
  while (p.length < len) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && p.length < len; i++) if (buf[i] < limit) p += pool[buf[i] % N];
  }
  estado.lastGen = p; document.getElementById('gen-pass').textContent = p;
  showStr(p, 'gen-sw', 'gen-sf', 'gen-st');
}
export function autoGen() { if (estado.lastGen) generate(); }
export function updateLen() { document.getElementById('gen-len-v').textContent = document.getElementById('gen-len').value; }
export function toggleChip(el) { el.classList.toggle('on'); autoGen(); }
export function copyGen() { if (!estado.lastGen) { showToast('Generá primero', '#f59e0b'); return; } estado.genCopiada = estado.lastGen; copyToClip(estado.lastGen, 'Contraseña copiada'); }
export function useInAdd() { if (!estado.lastGen) generate(); switchTab('add'); document.getElementById('f-pass').value = estado.lastGen; showStr(estado.lastGen, 'f-sw', 'f-sf', 'f-st'); }
export function fillFromGen() { switchTab('gen'); generate(); }
