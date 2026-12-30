const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp, FakeStorage } = require('./helpers/cargar-app');

const VIEJA = 'Caballo-Verde-42-Luna';
const NUEVA = 'Otra-Clave-99-Sol';

// Dos pestañas de la misma app: comparten almacenamiento, no memoria.
async function dosPestanas() {
  const storage = new FakeStorage();
  const a = await cargarApp({ storage });
  await a.crearBoveda(VIEJA);
  const b = await cargarApp({ storage });
  await b.desbloquear(VIEJA);
  return { a, b, storage };
}
const sitios = app => app.run('entries.map(e => e.site).join(",")');

test('una bóveda ilegible no se reemplaza', async () => {
  const app = await cargarApp();
  await app.crearBoveda(VIEJA);
  app.run('lockVault()');
  const rota = 'AAAA' + app.storage.getItem('vlt_v7').slice(4);
  app.storage.setItem('vlt_v7', rota);
  await app.desbloquear(VIEJA);
  assert.equal(app.storage.getItem('vlt_v7'), rota);
  assert.match(app.el('lock-err').textContent, /No se pudo leer/);
  assert.equal(app.storage.getItem('vlt_f6'), null);
  assert.equal(app.run('ck === null'), true);
});

test('una pestaña con la clave vieja no pisa a la nueva', async () => {
  const { a, b, storage } = await dosPestanas();
  await b.cambiarClave(NUEVA);
  const antes = storage.copia();
  await a.agregar({ site: 'Tarde', pass: 'abc123XYZ!' });
  assert.equal(storage.getItem('vlt_v7'), antes.get('vlt_v7'));
  assert.equal(a.run('ck === null'), true);
  assert.match(a.el('toast-msg').textContent, /otra ventana.*no se guardó/);
});

test('bloquear una pestaña vieja no arruina el registro de la nueva', async () => {
  const { a, b, storage } = await dosPestanas();
  await b.cambiarClave(NUEVA);
  const registro = storage.getItem('vlt_l6');
  a.run('lockVault()');
  await a.asentar();
  assert.equal(storage.getItem('vlt_l6'), registro);
});

test('una pestaña vieja no puede volver a cambiar la clave', async () => {
  const { a, b, storage } = await dosPestanas();
  await b.cambiarClave(NUEVA);
  const antes = storage.copia();
  await a.cambiarClave('Tercera-Clave-7-Mar');
  assert.equal(storage.getItem('vlt_v7'), antes.get('vlt_v7'));
  assert.equal(storage.getItem('vlt_e7'), antes.get('vlt_e7'));
});

test('con la misma clave, una pestaña no borra lo que agregó la otra', async () => {
  const { a, b } = await dosPestanas();
  await b.agregar({ site: 'DeB', pass: 'abc123XYZ!' });
  await a.agregar({ site: 'DeA', pass: 'abc123XYZ!' });
  a.run('lockVault()');
  await a.desbloquear(VIEJA);
  assert.equal(sitios(a), 'DeB,DeA');
});
