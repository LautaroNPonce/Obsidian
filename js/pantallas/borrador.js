// Guardar cifrado lo que quedó a medio cargar.
import { adec, aenc } from '../cifrado/cifrado.js';
import { K } from '../datos/almacen.js';
import { estado } from '../estado.js';
import { buildVSW, switchVault } from './bovedas.js';
import { switchTab } from './principal.js';
import { showStr } from '../ui/fortaleza.js';
import { showToast } from '../ui/toast.js';

// Lo que está a medio cargar sobrevive al bloqueo, cifrado: en el celular se
// sale a copiar la contraseña nueva en el sitio y al volver la app está bloqueada.
const CAMPOS = ['f-site', 'f-user', 'f-pass', 'f-url', 'f-notes'];
export async function guardarBorrador() {
  const k = estado.ck; if (!k) return;
  const f = {}; [...CAMPOS, 'f-cat'].forEach(id => f[id] = document.getElementById(id).value);
  if (!estado.genCopiada && !CAMPOS.some(id => f[id])) { localStorage.removeItem(K.DRAFT); return; }
  const borrador = { editId: estado.editId, av: estado.av, f, gen: estado.genCopiada };
  try {
    const cifrado = await aenc(k, borrador);
    if (localStorage.getItem(K.SALT) === estado.vistoSal) localStorage.setItem(K.DRAFT, cifrado);
  } catch { }
}
export async function recuperarBorrador() {
  const c = localStorage.getItem(K.DRAFT); if (!c) return;
  let b;
  try { b = await adec(estado.ck, c); } catch { localStorage.removeItem(K.DRAFT); return; }
  if (estado.vaults[b.av]) { switchVault(b.av); buildVSW(); }
  Object.entries(b.f).forEach(([id, v]) => document.getElementById(id).value = v);
  estado.editId = b.editId;
  if (estado.editId) {
    document.getElementById('form-title').textContent = 'Editar entrada';
    document.getElementById('save-lbl').textContent = 'Guardar cambios';
  }
  if (b.gen) {
    estado.lastGen = estado.genCopiada = b.gen; document.getElementById('gen-pass').textContent = b.gen;
    showStr(b.gen, 'gen-sw', 'gen-sf', 'gen-st');
  }
  switchTab(CAMPOS.some(id => b.f[id]) ? 'add' : 'gen');
  showToast('Recuperé lo que no habías guardado', '#f59e0b');
}
