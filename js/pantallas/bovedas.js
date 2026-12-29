// Varias bóvedas: elegir, crear, renombrar y eliminar.
import { loadCfg, saveCfg } from '../datos/almacen.js';
import { cambiarBoveda } from '../datos/boveda.js';
import { addLog } from '../datos/registro.js';
import { estado, getE } from '../estado.js';
import { renderAlerts } from './alertas.js';
import { buildFilters, renderList, updateStats } from './lista.js';
import { esLaMaestra } from '../sesion/claves.js';
import { closeModal, openModal } from '../ui/modal.js';
import { esc } from '../ui/texto.js';
import { showToast } from '../ui/toast.js';

export function buildVSW() {
  const keys = Object.keys(estado.vaults);
  const dd = document.getElementById('vsw-dd');
  dd.innerHTML = keys.map(k => `<option value="${esc(k)}"${k === estado.av ? ' selected' : ''}>${esc(estado.vaults[k].name)}</option>`).join('');
  const cfg = loadCfg(); cfg.vaultKeys = keys; saveCfg(cfg);
}
export function switchVault(key) {
  estado.av = key; estado.entries = getE(); estado.af = 'all';
  buildFilters(); renderList(); renderAlerts(); updateStats();
  document.getElementById('hdr-vault').textContent = estado.vaults[key]?.name || key;
  document.getElementById('sv-name').textContent = estado.vaults[key]?.name || '—';
  document.getElementById('scount').textContent = estado.entries.length;
}
export function promptNewVault() {
  openModal('Nuevo vault', 'Ingresá el nombre del nuevo vault (ej: Trabajo, Familia)',
    `<input class="finp" id="m-vname" type="text" placeholder="Nombre del vault..." style="width:100%;margin-top:4px">`,
    [{ lbl: '<i class="bi bi-x-lg"></i> Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-plus-circle"></i> Crear', cls: '', fn: doNewVault }]
  ); setTimeout(() => document.getElementById('m-vname')?.focus(), 100);
}
async function doNewVault() {
  const name = document.getElementById('m-vname').value.trim();
  if (!name) { showToast('Ingresá un nombre', '#f59e0b'); return; }
  const key = 'v' + Date.now();
  if (!await cambiarBoveda(d => { d[key] = { name, entries: [] }; })) return;
  buildVSW(); switchVault(key);
  closeModal(); showToast(`Vault "${name}" creado`);
  addLog('Vault creado', `Nuevo vault: ${name}`, 'bi-collection', '#6366f1');
}
export function promptRenombrarVault() {
  openModal('Renombrar vault', '',
    `<input class="finp" id="m-rname" type="text" value="${esc(estado.vaults[estado.av]?.name || '')}" style="width:100%">`,
    [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: 'Renombrar', cls: '', fn: doRenombrarVault }]
  ); setTimeout(() => document.getElementById('m-rname')?.focus(), 100);
}
async function doRenombrarVault() {
  const n = document.getElementById('m-rname').value.trim(); if (!n) return;
  const destino = estado.av;
  if (!await cambiarBoveda(d => { if (!d[destino]) return false; d[destino].name = n; })) return;
  buildVSW(); switchVault(estado.av); closeModal(); showToast('Vault renombrado');
}
export function promptEliminarVault() {
  if (Object.keys(estado.vaults).length <= 1) { showToast("No podés eliminar el único vault", '#f59e0b'); return; }
  openModal('Eliminar vault', `Esto eliminará permanentemente "<strong>${esc(estado.vaults[estado.av]?.name)}</strong>" y todas sus entradas. Ingresá tu contraseña para confirmar.`,
    `<div class="irow" style="margin-top:4px"><input class="minp" id="m-dvmp" type="password" placeholder="Contraseña maestra..."><button class="vbtn" data-accion="ver" data-para="m-dvmp"><i class="bi bi-eye"></i></button></div>`,
    [{ lbl: 'Cancelar', cls: 'sec', fn: closeModal }, { lbl: '<i class="bi bi-trash3"></i> Eliminar', cls: 'red', fn: doEliminarVault }]
  );
}
async function doEliminarVault() {
  const destino = estado.av, turno = estado.turnoModal;
  if (!await esLaMaestra(document.getElementById('m-dvmp').value)) return;
  let name;
  const hecho = await cambiarBoveda(d => {
    if (turno !== estado.turnoModal || !d[destino] || Object.keys(d).length <= 1) return false;
    name = d[destino].name; delete d[destino];
  });
  if (!hecho) return;
  buildVSW(); switchVault(estado.av); closeModal();
  showToast(`Vault "${name}" eliminado`, '#ef4444');
  addLog('Vault eliminado', `"${name}" eliminado`, 'bi-trash3', '#ef4444');
}
