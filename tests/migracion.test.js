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

test('dos pestañas que desbloquean a la vez no dejan la bóveda ilegible', async () => {
  const { storage } = await bovedaVieja();
  storage.setItem('vlt_i6', '600000');
  const antes = storage.copia();
  // La pestaña A migra; se guarda cómo queda y se vuelve al estado anterior.
  await (await cargarApp({ storage })).desbloquear(CLAVE);
  const migrado = storage.copia();
  storage.m = new Map(antes);

  // B lee la bóveda vieja y, antes de escribir nada, A termina de migrar.
  const b = await cargarApp({ storage });
  const leer = storage.getItem.bind(storage);
  let lecturas = 0;
  storage.getItem = k => {
    const v = leer(k);
    if (k === 'vlt_v6' && ++lecturas === 2) storage.m = new Map(migrado);
    return v;
  };
  await b.desbloquear(CLAVE);
  storage.getItem = leer;

  const c = await cargarApp({ storage });
  await c.desbloquear(CLAVE);
  assert.equal(c.run('ck !== null'), true);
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
  await nueva.desbloquear(CLAVE);
  assert.equal(nueva.run('entries[0]?.site'), 'DeAntes');
});

test('si otra pestaña migra justo al desbloquear, la clave correcta sigue abriendo', async () => {
  const { storage } = await bovedaVieja();
  const antes = storage.copia();
  await (await cargarApp({ storage })).desbloquear(CLAVE);
  const migrado = storage.copia();
  storage.m = new Map(antes);

  // B anota las iteraciones viejas y, antes de comprobar, A termina de migrar.
  const b = await cargarApp({ storage });
  const leer = storage.getItem.bind(storage);
  let migro = false;
  storage.getItem = k => {
    const v = leer(k);
    if (k === 'vlt_i6' && !migro) { migro = true; storage.m = new Map(migrado); }
    return v;
  };
  await b.desbloquear(CLAVE);
  storage.getItem = leer;

  assert.equal(b.el('lock-err').textContent, '');
  assert.equal(b.run('entries[0]?.site'), 'DeAntes');
  assert.equal(storage.getItem('vlt_f6'), null);
});
