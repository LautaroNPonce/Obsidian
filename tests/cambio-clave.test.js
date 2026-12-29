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
  app.run("setupMode = 'change-master'");
  app.run('volverAlPaso1()');
  assert.equal(app.run('setupMode'), 'change-master');
});

test('el botón Volver usa volverAlPaso1', async () => {
  const app = await cargarApp();
  assert.ok(app.html.includes('data-accion="volver-paso-1"'));
  app.run("setupMode = 'change-master'");
  app.emitir('click', { accion: 'volver-paso-1' });
  assert.equal(app.run('setupMode'), 'change-master');
});

test('la instalación nunca pisa una bóveda existente', async () => {
  const app = await conBoveda();
  const antes = app.storage.copia();
  await app.crearBoveda(NUEVA);
  assert.equal(app.storage.getItem('vlt_v6'), antes.get('vlt_v6'));
  assert.equal(app.storage.getItem('vlt_s6'), antes.get('vlt_s6'));
});

const CLAVES_DE_APERTURA = ['vlt_v6', 'vlt_s6', 'vlt_i6', 'vlt_k6'];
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
  app.storage.fallarEnClave = 'vlt_k6';
  await app.cambiarClave(NUEVA);
  igualQueAntes(app, antes);
  await sigueAbriendo(app, VIEJA);
});

test('si la app se bloquea a mitad del cambio, no se escribe nada', async () => {
  const app = await conBoveda();
  const antes = app.storage.copia();
  const cambio = app.run(`setupMode = 'change-master'; masterTemp = '${NUEVA}'; doCambiarMaster()`);
  app.run('lockVault()');
  await cambio;
  await app.asentar();
  igualQueAntes(app, antes);
  assert.equal(app.run('ck === null'), true);
});

// Deja la bóveda como la de una instalación vieja (310.000 iteraciones).
async function conBovedaVieja() {
  const app = await conBoveda();
  await app.run(`(async () => {
    localStorage.removeItem(K.CHK);
    ck = await deriveKey('${VIEJA}', fb64(localStorage.getItem(K.SALT)), 310000);
    localStorage.setItem(K.ITER, '310000');
    localStorage.setItem(K.V, await aenc(ck, vaults)); await saveCanary(); await saveLogEnc();
  })()`);
  app.run('lockVault()');
  await app.asentar();
  return app;
}

test('si falla la migración a 600000, se sigue abriendo con 310000', async () => {
  const app = await conBovedaVieja();
  app.storage.fallarEnClave = 'vlt_k6';
  await app.desbloquear(VIEJA);
  assert.equal(app.storage.getItem('vlt_i6'), '310000');
  await sigueAbriendo(app, VIEJA);
});

test('si falla la importación, la bóveda anterior sigue abriendo', async () => {
  const otra = await cargarApp();
  await otra.crearBoveda(NUEVA);
  await otra.run('exportBackup()');
  const app = await conBoveda();
  const antes = app.storage.copia();
  app.storage.fallarEnClave = 'vlt_k6';
  await app.importar(otra.descargas[0], NUEVA);
  igualQueAntes(app, antes);
  await sigueAbriendo(app, VIEJA);
});

test('si la app se bloquea a mitad de una importación, no se escribe nada', async () => {
  const otra = await cargarApp();
  await otra.crearBoveda(NUEVA);
  await otra.run('exportBackup()');
  const app = await conBoveda();
  const antes = app.storage.copia();
  const importacion = app.importar(otra.descargas[0], NUEVA);
  app.run('lockVault()');
  await importacion;
  igualQueAntes(app, antes);
  assert.equal(app.run('ck === null'), true);
});
