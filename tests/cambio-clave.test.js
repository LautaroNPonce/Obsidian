const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./helpers/cargar-app');

const VIEJA = 'Caballo-Verde-42-Luna';
const NUEVA = 'Otra-Clave-99-Sol';

async function conBoveda() {
  const app = await cargarApp();
  await app.crearBoveda(VIEJA);
  await app.agregar({ site: 'Ejemplo', pass: 'abc123XYZ!' });
  return app;
}

test('volver durante el cambio de clave conserva el modo', async () => {
  const app = await conBoveda();
  app.el('m-oldmp').value = VIEJA;
  await app.run('verifyOldMaster()');
  app.run('volverAlPaso1()');
  assert.equal(app.run('pendiente.modo'), 'cambiar');
});

test('el botón Volver usa volverAlPaso1', async () => {
  const app = await conBoveda();
  assert.ok(app.html.includes('data-accion="volver-paso-1"'));
  app.el('m-oldmp').value = VIEJA;
  await app.run('verifyOldMaster()');
  app.emitir('click', { accion: 'volver-paso-1' });
  assert.equal(app.run('pendiente.modo'), 'cambiar');
});

test('la instalación nunca pisa una bóveda existente', async () => {
  const app = await conBoveda();
  const antes = app.storage.copia();
  await app.crearBoveda(NUEVA);
  assert.equal(app.storage.getItem('vlt_v6'), antes.get('vlt_v6'));
  assert.equal(app.storage.getItem('vlt_e7'), antes.get('vlt_e7'));
});

const CLAVES_DE_APERTURA = ['vlt_v6', 'vlt_e7', 'vlt_q7'];
const igualQueAntes = (app, antes) => {
  for (const k of CLAVES_DE_APERTURA) assert.equal(app.storage.getItem(k), antes.get(k), k);
};
async function sigueAbriendo(app, clave) {
  app.storage.fallarEnClave = null;
  app.run('lockVault()');
  await app.desbloquear(clave);
  assert.equal(app.run('entries.length'), 1);
}

test('si falla al guardar, la clave anterior sigue abriendo', async () => {
  const app = await conBoveda();
  const antes = app.storage.copia();
  app.storage.fallarEnClave = 'vlt_e7';
  await app.cambiarClave(NUEVA);
  igualQueAntes(app, antes);
  await sigueAbriendo(app, VIEJA);
});

test('si la app se bloquea a mitad del cambio, no se escribe nada', async () => {
  const app = await conBoveda();
  const antes = app.storage.copia();
  app.el('m-oldmp').value = VIEJA;
  await app.run('verifyOldMaster()');
  app.el('sm-inp').value = NUEVA; app.run('smNext()'); app.el('sc-inp').value = NUEVA;
  const cambio = app.run('scNext()');
  app.run('lockVault()');
  await cambio;
  await app.asentar();
  igualQueAntes(app, antes);
  assert.equal(app.run('ck === null'), true);
});

test('si falla la importación, la bóveda anterior sigue abriendo', async () => {
  const otra = await cargarApp();
  await otra.crearBoveda(NUEVA);
  await otra.run('exportBackup()');
  const app = await conBoveda();
  const antes = app.storage.copia();
  app.storage.fallarEnClave = 'vlt_v6';
  await app.importar(otra.descargas[0], NUEVA, otra.storage.getItem('vlt_q7'));
  igualQueAntes(app, antes);
  await sigueAbriendo(app, VIEJA);
});

test('si la app se bloquea a mitad de una importación, no se escribe nada', async () => {
  const otra = await cargarApp();
  await otra.crearBoveda(NUEVA);
  await otra.run('exportBackup()');
  const app = await conBoveda();
  const antes = app.storage.copia();
  const importacion = app.importar(otra.descargas[0], NUEVA, otra.storage.getItem('vlt_q7'));
  app.run('lockVault()');
  await importacion;
  igualQueAntes(app, antes);
  assert.equal(app.run('ck === null'), true);
});
