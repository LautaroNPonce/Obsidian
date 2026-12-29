// Una prueba por cada falla que encontró la revisión independiente.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { cargarApp, FakeStorage } = require('./helpers/cargar-app');

const RAIZ = path.join(__dirname, '..');
const PUBLICADA = execFileSync('git', ['show', '1e2c72f:index.html'], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
const VIEJA = 'Caballo-Verde-42-Luna';
const NUEVA = 'Otra-Clave-99-Sol';

async function conBoveda(storage) {
  const app = await cargarApp({ storage });
  await app.crearBoveda(VIEJA);
  await app.agregar({ site: 'Ejemplo', pass: 'abc123XYZ!' });
  return app;
}
async function conDosBovedas() {
  const app = await conBoveda();
  app.el('m-vname').value = 'Trabajo';
  await app.run('doNewVault()');
  await app.asentar();
  return { app, trabajo: app.run('av') };
}
async function reabrir(app, clave = VIEJA) {
  app.storage.fallarEnClave = null;
  app.run('lockVault()');
  await app.asentar();
  await app.desbloquear(clave);
}
const sitios = (app, v = 'personal') => app.run(`(vaults['${v}']?.entries || []).map(e => e.site).join(",")`);
const aviso = app => app.el('toast-msg').textContent;

test('doble toque en «Eliminar vault» borra uno solo', async () => {
  const { app } = await conDosBovedas();
  app.el('m-dvmp').value = VIEJA;
  await app.run('Promise.all([doEliminarVault(), doEliminarVault()])');
  await reabrir(app);
  assert.equal(app.run('Object.keys(vaults).join(",")'), 'personal');
  assert.equal(sitios(app), 'Ejemplo');
});

test('«Cancelar» frena vaciar la bóveda', async () => {
  const app = await conBoveda();
  app.el('m-camp').value = VIEJA;
  const vaciado = app.run('doLimpiarAll()');
  app.run('closeModal()');
  await vaciado;
  await reabrir(app);
  assert.equal(sitios(app), 'Ejemplo');
});

test('«Cancelar» frena eliminar un vault', async () => {
  const { app, trabajo } = await conDosBovedas();
  app.el('m-dvmp').value = VIEJA;
  const borrado = app.run('doEliminarVault()');
  app.run('closeModal()');
  await borrado;
  await reabrir(app);
  assert.ok(app.run(`!!vaults['${trabajo}']`));
});

test('«Cancelar» frena una importación', async () => {
  const otra = await cargarApp();
  await otra.crearBoveda(NUEVA);
  await otra.run('exportBackup()');
  const app = await conBoveda();
  app.run(`__entrada = { files: [{ contenido: ${JSON.stringify(otra.descargas[0])} }], value: '' }`);
  app.run('importBackup(__entrada)');
  app.el('m-impmp').value = NUEVA;
  const importacion = app.run('doImportar()');
  app.run('closeModal()');
  await importacion;
  await reabrir(app);
  assert.equal(sitios(app), 'Ejemplo');
});

async function editar(app, cambios) {
  app.run('editEntry(entries[0].id)');
  for (const [id, valor] of Object.entries(cambios)) app.el(id).value = valor;
}
const guardar = async app => { await app.run('saveEntry()'); await app.asentar(); };
// El formulario falso no se llena solo: se copia lo que editEntry puso.

test('guardar una edición después de cambiar de vault no pierde la contraseña', async () => {
  const { app, trabajo } = await conDosBovedas();
  app.run("switchVault('personal')");
  await editar(app, { 'f-pass': 'Nueva-Pass-1!' });
  app.run(`switchVault('${trabajo}')`);
  await guardar(app);
  await reabrir(app);
  assert.equal(app.run('vaults.personal.entries[0].pass'), 'Nueva-Pass-1!');
  assert.equal(sitios(app, trabajo), '');
});

test('guardar una edición de una entrada ya borrada no pierde la contraseña', async () => {
  const app = await conBoveda();
  await editar(app, { 'f-pass': 'Nueva-Pass-1!' });
  await app.run('delEntry(entries[0].id)');
  await guardar(app);
  await reabrir(app);
  assert.equal(app.run('entries[0]?.pass'), 'Nueva-Pass-1!');
});

test('una pestaña con la versión publicada no deja la bóveda ilegible', async () => {
  const storage = new FakeStorage();
  const publicada = await cargarApp({ html: PUBLICADA, storage });
  await publicada.crearBoveda(VIEJA);
  await publicada.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  const nueva = await cargarApp({ storage });
  await nueva.desbloquear(VIEJA);
  await publicada.agregar({ site: 'PestanaVieja', pass: 'abc123XYZ!' });
  const otraVez = await cargarApp({ storage });
  await otraVez.desbloquear(VIEJA);
  assert.equal(sitios(otraVez), 'DeAntes,PestanaVieja');
  await reabrir(otraVez);
  assert.equal(sitios(otraVez), 'DeAntes,PestanaVieja');
});

test('si no se puede guardar, lo dice y conserva lo escrito', async () => {
  const app = await conBoveda();
  app.storage.fallarEnClave = 'vlt_v6';
  await app.agregar({ site: 'SinLugar', pass: 'abc123XYZ!' });
  assert.match(aviso(app), /No se pudo guardar/);
  assert.equal(app.el('f-site').value, 'SinLugar');
  assert.equal(sitios(app), 'Ejemplo');
  app.el('m-camp').value = VIEJA;
  await app.run('doLimpiarAll()');
  assert.match(aviso(app), /No se pudo guardar/);
});

test('con el almacenamiento lleno igual se puede entrar', async () => {
  const storage = new FakeStorage();
  const publicada = await cargarApp({ html: PUBLICADA, storage });
  await publicada.crearBoveda(VIEJA);
  await publicada.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  for (const clave of ['vlt_k6', 'vlt_c6']) {
    storage.fallarEnClave = clave;
    const nueva = await cargarApp({ storage });
    await nueva.desbloquear(VIEJA);
    assert.equal(sitios(nueva), 'DeAntes', clave);
    assert.equal(storage.getItem('vlt_f6'), null, clave);
  }
});

test('un canario dañado no deja afuera a una bóveda sana', async () => {
  const app = await conBoveda();
  app.run('lockVault()');
  await app.asentar();
  app.storage.setItem('vlt_k6', 'AAAA' + app.storage.getItem('vlt_k6').slice(4));
  await app.desbloquear(NUEVA);
  assert.equal(app.run('ck === null'), true);
  app.storage.removeItem('vlt_f6');
  await app.desbloquear(VIEJA);
  assert.equal(sitios(app), 'Ejemplo');
});

test('una instalación interrumpida se puede rehacer', async () => {
  const storage = new FakeStorage();
  storage.fallarEnClave = 'vlt_k6';
  const app = await cargarApp({ storage });
  await app.crearBoveda(VIEJA);
  assert.equal(storage.getItem('vlt_s6'), null);
  storage.fallarEnClave = null;
  storage.setItem('vlt_s6', 'AAAAAAAAAAAAAAAAAAAAAA==');
  storage.setItem('vlt_i6', '600000');
  const otra = await cargarApp({ storage });
  await otra.crearBoveda(VIEJA);
  await reabrir(otra);
  assert.equal(otra.run('ck !== null'), true);
});

test('lo que estaba a medio cargar vuelve después del bloqueo', async () => {
  const app = await conBoveda();
  app.el('f-site').value = 'Banco';
  app.el('f-pass').value = 'Generada-9-Zz!';
  await reabrir(app);
  assert.equal(app.el('f-site').value, 'Banco');
  assert.equal(app.el('f-pass').value, 'Generada-9-Zz!');
  assert.ok(!app.storage.getItem('vlt_d6').includes('Generada'));
  await guardar(app);
  assert.equal(app.storage.getItem('vlt_d6'), null);
});

test('cambiar el sitio al editar y cancelar el reemplazo conserva las dos', async () => {
  const app = await conBoveda();
  app.run('confirm = () => false');
  await editar(app, { 'f-site': 'OtroSitio', 'f-pass': 'Nueva-Pass-1!' });
  await guardar(app);
  assert.equal(sitios(app), 'Ejemplo,OtroSitio');
});

test('salir de una edición sin cambios la cierra', async () => {
  const app = await conBoveda();
  await editar(app, {});
  app.run("switchTab('vault')");
  assert.equal(app.run('editId'), null);
  await editar(app, { 'f-pass': 'A-medias-1!' });
  app.run("switchTab('vault')");
  assert.notEqual(app.run('editId'), null);
});

test('un auto-bloqueo negativo no deja la app inusable', async () => {
  const app = await conBoveda();
  app.el('al-min').value = '-1';
  app.run('saveAL()');
  assert.equal(app.run('alSecs'), 60);
  app.storage.setItem('vlt_c6', JSON.stringify({ autoBloquearMin: -1 }));
  await reabrir(app);
  assert.equal(app.run('alSecs'), 60);
});

// Protecciones que ya existían y ninguna prueba cuidaba.
test('después de cambiar la clave se puede guardar y abrir con la nueva', async () => {
  const app = await conBoveda();
  await app.cambiarClave(NUEVA);
  await app.agregar({ site: 'Despues', pass: 'abc123XYZ!' });
  await reabrir(app, NUEVA);
  assert.equal(sitios(app), 'Ejemplo,Despues');
});

test('una contraseña equivocada no abre ni deja cambiar la clave', async () => {
  const app = await conBoveda();
  app.el('m-oldmp').value = NUEVA;
  await app.run('verifyOldMaster()');
  assert.notEqual(app.run('setupMode'), 'change-master');
  app.run('lockVault()');
  await app.asentar();
  assert.equal(app.run('Object.keys(vaults).length'), 0);
  await app.desbloquear(NUEVA);
  assert.equal(app.run('ck === null'), true);
});

test('el nombre de un sitio se muestra como texto, no como código', async () => {
  const app = await conBoveda();
  await app.agregar({ site: '<img src=x onerror=alert(1)>', pass: 'abc123XYZ!' });
  assert.ok(!app.el('elist').innerHTML.includes('<img src=x'));
});

// Segunda revisión.
test('la contraseña copiada del generador vuelve después del bloqueo', async () => {
  const app = await conBoveda();
  app.run("lastGen = 'Generada-En-El-Gen-7!'; copyGen()");
  await reabrir(app);
  assert.equal(app.run('lastGen'), 'Generada-En-El-Gen-7!');
  assert.equal(app.el('gen-pass').textContent, 'Generada-En-El-Gen-7!');
  assert.ok(!app.storage.getItem('vlt_d6').includes('Generada'));
});

test('guardar la contraseña generada deja de recordarla', async () => {
  const app = await conBoveda();
  app.run("lastGen = 'Generada-En-El-Gen-7!'; copyGen()");
  await app.agregar({ site: 'Nuevo', pass: 'Generada-En-El-Gen-7!' });
  await reabrir(app);
  assert.equal(app.storage.getItem('vlt_d6'), null);
});

async function publicadaYNueva() {
  const storage = new FakeStorage();
  const publicada = await cargarApp({ html: PUBLICADA, storage });
  await publicada.crearBoveda(VIEJA);
  await publicada.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  const nueva = await cargarApp({ storage });
  await nueva.desbloquear(VIEJA);
  return { publicada, storage };
}
async function abreCon(storage, clave) {
  const app = await cargarApp({ storage });
  await app.desbloquear(clave);
  return app;
}

test('si la versión publicada cambia la clave después de migrar, la nueva abre con esa clave', async () => {
  const { publicada, storage } = await publicadaYNueva();
  await publicada.cambiarClave(NUEVA);
  const app = await abreCon(storage, NUEVA);
  assert.equal(sitios(app), 'DeAntes');
  assert.equal(storage.getItem('vlt_i6'), '600000');
  await reabrir(app, NUEVA);
  assert.equal(sitios(app), 'DeAntes');
});

test('si la versión publicada importa un backup después de migrar, la nueva lo abre', async () => {
  const { publicada, storage } = await publicadaYNueva();
  const otra = await cargarApp({ html: PUBLICADA });
  await otra.crearBoveda(NUEVA);
  await otra.agregar({ site: 'DelBackup', pass: 'abc123XYZ!' });
  await otra.run('exportBackup()');
  // La versión publicada recibe el backup como argumento de doImportar.
  publicada.el('m-impmp').value = NUEVA;
  await publicada.run(`doImportar(${JSON.stringify(otra.descargas[0])})`);
  await publicada.asentar();
  const app = await abreCon(storage, NUEVA);
  assert.equal(sitios(app), 'DelBackup');
});

// Protecciones que la segunda revisión pudo romper sin que fallara ninguna prueba.
test('bloquear mientras se calcula la clave nueva no escribe nada', async () => {
  const app = await conBoveda();
  const antes = app.storage.copia();
  app.ganchos.despuesDeDerivar = () => app.run('lockVault()');
  await app.cambiarClave(NUEVA);
  for (const k of ['vlt_v6', 'vlt_s6', 'vlt_k6']) assert.equal(app.storage.getItem(k), antes.get(k), k);
});

test('borrar o vaciar pide la contraseña correcta', async () => {
  const { app, trabajo } = await conDosBovedas();
  app.el('m-dvmp').value = NUEVA;
  await app.run('doEliminarVault()');
  app.run("switchVault('personal')");
  app.el('m-camp').value = NUEVA;
  await app.run('doLimpiarAll()');
  await reabrir(app);
  assert.ok(app.run(`!!vaults['${trabajo}']`));
  assert.equal(sitios(app), 'Ejemplo');
});

test('al pasar a segundo plano se guarda el borrador, y vuelve en modo edición', async () => {
  const app = await conBoveda();
  await editar(app, { 'f-pass': 'A-medias-1!' });
  const id = app.run('editId');
  await app.run('guardarBorrador()');
  app.run('editId = null');
  await app.run('recuperarBorrador()');
  assert.equal(app.run('editId'), id);
  // Y lo dispara de verdad el paso a segundo plano.
  app.storage.removeItem('vlt_d6');
  app.run('document.hidden = true');
  app.emitir('visibilitychange', {});
  await app.asentar();
  assert.ok(app.storage.getItem('vlt_d6'));
});
