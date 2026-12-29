// Formulario de una entrada: agregar, editar y eliminar.
import { K } from '../datos/almacen.js';
import { buscarEntrada, cambiarBoveda } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado } from '../estado.js';
import { renderAlerts } from './alertas.js';
import { buildFilters, renderList, updateStats } from './lista.js';
import { switchTab } from './principal.js';
import { showStr } from '../ui/fortaleza.js';
import { showToast } from '../ui/toast.js';

export function edicionSinCambios() {
  const dueno = estado.editId && buscarEntrada(estado.vaults, estado.editId); if (!dueno) return false;
  const e = dueno.entries.find(x => x.id === estado.editId);
  return [['f-site', e.site], ['f-user', e.user], ['f-pass', e.pass], ['f-url', e.url], ['f-notes', e.notes]]
    .every(([id, v]) => document.getElementById(id).value === (v || ''));
}
export async function saveEntry() {
  const site = document.getElementById('f-site').value.trim();
  const pass = document.getElementById('f-pass').value.trim();
  if (!site || !pass) { showToast('Sitio y contraseña requeridos', '#f59e0b'); return; }
  const campos = {
    site, user: document.getElementById('f-user').value.trim(),
    pass, cat: document.getElementById('f-cat').value,
    url: document.getElementById('f-url').value.trim(),
    notes: document.getElementById('f-notes').value.trim()
  };
  const destino = estado.av;
  let id = estado.editId;
  const original = id && buscarEntrada(estado.vaults, id)?.entries.find(e => e.id === id);
  if (original && original.site !== site
    && !confirm(`¿Reemplazar «${original.site}» por «${site}»? Si cancelás, se guarda como una entrada nueva.`)) id = null;
  let editada = false;
  const hecho = await cambiarBoveda(d => {
    const ahora = Date.now();
    const dueno = id && buscarEntrada(d, id);
    editada = !!dueno;
    if (dueno) {
      const i = dueno.entries.findIndex(e => e.id === id), old = dueno.entries[i];
      dueno.entries[i] = {
        id, ...campos, created: old.created || ahora, modified: ahora,
        history: [...(old.history || []), { pass: old.pass, ts: old.modified || old.created }].slice(-10)
      };
    } else {
      // Entrada nueva, o una que se borró mientras se editaba.
      (d[destino] || Object.values(d)[0]).entries.push({ id: id || crypto.randomUUID(), ...campos, created: ahora, modified: ahora, history: [] });
    }
  });
  if (!hecho) return;
  if (editada) addLog('Entrada editada', site, 'bi-pencil', '#f59e0b');
  else addLog('Entrada agregada', site, 'bi-plus-circle', '#10b981');
  if (pass === estado.genCopiada) estado.genCopiada = '';
  renderList(); updateStats(); buildFilters(); renderAlerts();
  cancelEdit();
  showToast(editada ? 'Entrada actualizada' : 'Entrada guardada y cifrada'); switchTab('vault');
}
export function editEntry(id) {
  const e = estado.entries.find(x => x.id === id); if (!e) return;
  estado.editId = id;
  document.getElementById('f-site').value = e.site;
  document.getElementById('f-user').value = e.user || '';
  document.getElementById('f-pass').value = e.pass;
  document.getElementById('f-url').value = e.url || '';
  document.getElementById('f-notes').value = e.notes || '';
  document.getElementById('f-cat').value = e.cat || 'Otro';
  document.getElementById('form-title').textContent = 'Editar entrada';
  document.getElementById('save-lbl').textContent = 'Guardar cambios';
  showStr(e.pass, 'f-sw', 'f-sf', 'f-st'); switchTab('add');
}
export function cancelEdit() {
  estado.editId = null; localStorage.removeItem(K.DRAFT);
  ['f-site', 'f-user', 'f-pass', 'f-url', 'f-notes'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('f-cat').selectedIndex = 0;
  document.getElementById('f-sw').style.display = 'none';
  document.getElementById('form-title').textContent = 'Nueva entrada';
  document.getElementById('save-lbl').textContent = 'Guardar cifrada';
}
export async function delEntry(id) {
  if (!confirm('¿Eliminar esta entrada?')) return;
  let sitio;
  const hecho = await cambiarBoveda(d => {
    const dueno = buscarEntrada(d, id); if (!dueno) return false;
    sitio = dueno.entries.find(e => e.id === id).site;
    dueno.entries = dueno.entries.filter(e => e.id !== id);
  });
  if (!hecho) return;
  renderList(); updateStats(); buildFilters(); renderAlerts();
  addLog('Entrada eliminada', sitio || '—', 'bi-trash3', '#ef4444');
  showToast('Entrada eliminada', '#ef4444');
}
