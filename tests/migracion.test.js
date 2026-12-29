const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { cargarApp, FakeStorage } = require('./helpers/cargar-app');

const RAIZ = path.join(__dirname, '..');
const PUBLICADA = execFileSync('git', ['show', '1e2c72f:index.html'], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
const CLAVE = 'Caballo-Verde-42-Luna';

// Una pestaña vieja guardó después de migrar: bóveda a 310.000 y anotado 600.000.
async function bovedaVieja() {
  const storage = new FakeStorage();
  const vieja = await cargarApp({ html: PUBLICADA, storage });
  await vieja.crearBoveda(CLAVE);
  await vieja.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  return { vieja, storage };
}

test('dos pestañas que pasan de formato a la vez: la segunda no pisa a la primera', async () => {
  const { storage } = await bovedaVieja();
  storage.setItem('vlt_i6', '600000');
  const a = await cargarApp({ storage });
  await a.desbloquear(CLAVE);
  const b = await cargarApp({ storage });
  await b.desbloquear(CLAVE);
  await a.fijarClave(CLAVE);
  const despues = storage.copia();
  await b.fijarClave('Otra-Clave-99-Sol');
  for (const k of ['vlt_v6', 'vlt_e7', 'vlt_q7']) assert.equal(storage.getItem(k), despues.get(k), k);
  assert.match(b.el('toast-msg').textContent, /otra ventana/);
  const c = await cargarApp({ storage });
  await c.desbloquear(CLAVE);
  assert.equal(c.run('entries[0]?.site'), 'DeAntes');
});

test('un backup con la bóveda en el formato anterior se puede importar', async () => {
  const { vieja } = await bovedaVieja();
  await vieja.run('exportBackup()');
  const backup = JSON.stringify({ ...JSON.parse(vieja.descargas[0]), iter: 600000 });
  const nueva = await cargarApp();
  await nueva.crearBoveda('Otra-Clave-99-Sol');
  await nueva.importar(backup, CLAVE);
  assert.equal(nueva.run('entries[0]?.site'), 'DeAntes');
  nueva.run('lockVault()');
  await nueva.desbloquear('Otra-Clave-99-Sol'); // importar no cambia tu clave
  assert.equal(nueva.run('entries[0]?.site'), 'DeAntes');
});

test('una pestaña que todavía ve la bóveda anterior no la vuelve a escribir', async () => {
  const { vieja, storage } = await bovedaVieja();
  const app = await cargarApp({ storage });
  await app.desbloquear(CLAVE);
  await vieja.agregar({ site: 'Mientras', pass: 'abc123XYZ!' });
  await app.fijarClave(CLAVE);
  // Lo agregado a mitad del paso no se pierde: se avisa y se empieza de nuevo.
  assert.equal(app.run('ck === null'), true);
  await app.desbloquear(CLAVE);
  await app.fijarClave(CLAVE);
  assert.equal(app.run('entries.map(e => e.site).join(",")'), 'DeAntes,Mientras');
});
