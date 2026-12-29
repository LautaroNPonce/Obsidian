const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { cargarApp, FakeStorage } = require('./helpers/cargar-app');

const RAIZ = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const CLAVE = 'Caballo-Verde-42-Luna';

// La versión que está publicada, sacada del historial: no se guarda una copia en
// la carpeta porque es vulnerable y podría terminar servida junto a la app.
const PUBLICADA = execFileSync('git', ['show', '1e2c72f:index.html'], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

async function conDatosPublicados(storage) {
  const vieja = await cargarApp({ html: PUBLICADA, storage });
  await vieja.crearBoveda(CLAVE);
  await vieja.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  return vieja;
}

test('los datos de la versión publicada abren y migran', async () => {
  const storage = new FakeStorage();
  await conDatosPublicados(storage);
  const nueva = await cargarApp({ storage });
  await nueva.desbloquear(CLAVE);
  assert.equal(nueva.run('entries[0].site'), 'DeAntes');
  assert.equal(storage.getItem('vlt_i6'), '600000');
  nueva.run('lockVault()');
  await nueva.desbloquear(CLAVE);
  assert.equal(nueva.run('entries[0].site'), 'DeAntes');
});

test('un backup de la versión publicada se importa', async () => {
  const vieja = await conDatosPublicados(new FakeStorage());
  await vieja.run('exportBackup()');
  const nueva = await cargarApp();
  await nueva.crearBoveda('Otra-Clave-99-Sol');
  await nueva.importar(vieja.descargas[0], CLAVE);
  assert.equal(nueva.run('entries[0].site'), 'DeAntes');
});

test('la caché del service worker cambió', () => {
  assert.ok(leer('sw.js').includes("'obsidian-v4'"));
});

test('_headers repite las cabeceras de vercel.json', () => {
  const texto = leer('_headers');
  for (const regla of JSON.parse(leer('vercel.json')).headers) {
    for (const { key, value } of regla.headers) assert.ok(texto.includes(`${key}: ${value}`), key);
  }
});
