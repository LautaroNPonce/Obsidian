// Los recorridos nuevos de punta a punta: códigos, recuperación, celular nuevo.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { cargarApp, FakeStorage } = require('./helpers/cargar-app');

const RAIZ = path.join(__dirname, '..');
// La etapa 0 publicada: es el formato que hoy tienen los datos reales.
const ETAPA0 = execFileSync('git', ['show', 'a157e39:index.html'], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
const VIEJA = 'Caballo-Verde-42-Luna';
const NUEVA = 'Otra-Clave-99-Sol';
const LLAVES = ['vlt_v6', 'vlt_e7', 'vlt_q7'];

async function conBoveda(storage = new FakeStorage()) {
  const app = await cargarApp({ storage });
  const codigos = await app.crearBoveda(VIEJA);
  await app.agregar({ site: 'Ejemplo', pass: 'abc123XYZ!' });
  return { app, codigos, storage };
}
const sitios = app => app.run('entries.map(e => e.site).join(",")');
const igual = (storage, antes) => { for (const k of LLAVES) assert.equal(storage.getItem(k), antes.get(k), k); };
async function exportar(app) { await app.run('exportBackup()'); return app.descargas.at(-1); }
async function elegirArchivo(app, texto) {
  app.run(`__f = { files: [{ name: 'copia.vault', contenido: ${JSON.stringify(texto)} }], value: '' }`);
  app.run('elegirBackup(__f)');
}
async function restaurar(app, texto, clave, equipo = '') {
  app.run('irRestaurar()');
  await elegirArchivo(app, texto);
  app.el('res-clave').value = clave;
  app.el('res-equipo').value = equipo;
  await app.run('doRestaurar()');
  await app.asentar();
}

test('nada se guarda hasta comprobar que los códigos se anotaron', async () => {
  const app = await cargarApp();
  app.el('sm-inp').value = VIEJA; app.run('smNext()');
  app.el('sc-inp').value = VIEJA; await app.run('scNext()');
  assert.equal(app.pantalla(), 's-codigos');
  assert.match(app.el('cod-equipo').textContent, /-/);
  app.run('codigosAnotados()');
  assert.equal(app.el('cod-equipo').textContent, '');
  app.el('cod-chk-equipo').value = 'ZZZZ';
  app.el('cod-chk-rec').value = 'ZZZZ';
  await app.run('comprobarCodigos()');
  assert.equal(app.storage.getItem('vlt_v6'), null);
  assert.equal(app.storage.getItem('vlt_e7'), null);
  assert.match(app.el('cod-err').textContent, /no coincide/);
});

test('lo guardado no contiene la clave, el código de recuperación ni los sitios', async () => {
  const { storage, codigos } = await conBoveda();
  const todo = [...storage.m.values()].join('\n');
  for (const secreto of [VIEJA, codigos.recuperacion, codigos.recuperacion.replaceAll('-', ''), 'Ejemplo']) {
    assert.ok(!todo.includes(secreto), secreto);
  }
  assert.equal(storage.getItem('vlt_s6'), null);
});

test('cambiar la clave no cambia los códigos ni vuelve a cifrar la bóveda', async () => {
  const { app, storage, codigos } = await conBoveda();
  const antes = storage.copia();
  await app.cambiarClave(NUEVA);
  assert.equal(storage.getItem('vlt_v6'), antes.get('vlt_v6'));
  assert.equal(storage.getItem('vlt_q7'), codigos.equipo);
  app.run('lockVault()'); await app.asentar();
  await app.desbloquear(VIEJA);
  assert.equal(app.run('ck === null'), true);
  await app.desbloquear(NUEVA);
  assert.equal(sitios(app), 'Ejemplo');
});

test('con el código de recuperación se crea una clave nueva y códigos nuevos', async () => {
  const { app, storage, codigos } = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  app.el('rec-inp').value = codigos.recuperacion.toLowerCase();
  await app.run('doRecuperar()');
  const nuevos = await app.fijarClave(NUEVA);
  assert.notEqual(nuevos.recuperacion, codigos.recuperacion);
  assert.notEqual(nuevos.equipo, codigos.equipo);
  assert.equal(sitios(app), 'Ejemplo');
  app.run('lockVault()'); await app.asentar();
  await app.desbloquear(NUEVA);
  assert.equal(sitios(app), 'Ejemplo');
  // El código usado deja de servir.
  app.run('lockVault()'); await app.asentar();
  app.el('rec-inp').value = codigos.recuperacion;
  await app.run('doRecuperar()');
  assert.equal(app.run('pendiente'), null);
  assert.match(app.el('rec-err').textContent, /no es el de esta bóveda/);
});

test('cancelar la recuperación deja todo como estaba', async () => {
  const { app, storage, codigos } = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  const antes = storage.copia();
  app.el('rec-inp').value = codigos.recuperacion;
  await app.run('doRecuperar()');
  app.run('cancelarFlujo()');
  assert.equal(app.pantalla(), 's-lock');
  assert.equal(app.run('pendiente'), null);
  igual(storage, antes);
});

test('pedir códigos nuevos exige la clave y reemplaza los anteriores', async () => {
  const { app, storage, codigos } = await conBoveda();
  const antes = storage.copia();
  app.el('m-cod').value = NUEVA;
  await app.run('confirmarCodigosNuevos()');
  assert.equal(app.run('pendiente'), null);
  igual(storage, antes);
  app.el('m-cod').value = VIEJA;
  await app.run('confirmarCodigosNuevos()');
  assert.equal(app.run('ck === null'), true);
  const nuevos = await app.anotarCodigos();
  assert.notEqual(nuevos.equipo, codigos.equipo);
  assert.notEqual(storage.getItem('vlt_v6'), antes.get('vlt_v6'));
  assert.equal(sitios(app), 'Ejemplo');
});

test('en un celular nuevo se restaura con el archivo, la clave y el código', async () => {
  const { app, codigos } = await conBoveda();
  const archivo = await exportar(app);
  assert.ok(!archivo.includes(codigos.equipo));
  const nuevo = await cargarApp();
  await restaurar(nuevo, archivo, VIEJA, 'ZZZZ');
  assert.equal(nuevo.storage.getItem('vlt_v6'), null);
  await restaurar(nuevo, archivo, NUEVA, codigos.equipo);
  assert.equal(nuevo.storage.getItem('vlt_v6'), null);
  await restaurar(nuevo, archivo, VIEJA, codigos.equipo);
  assert.equal(sitios(nuevo), 'Ejemplo');
  // Los códigos del papel siguen valiendo.
  nuevo.run('lockVault()'); await nuevo.asentar();
  await nuevo.desbloquear(VIEJA);
  assert.equal(sitios(nuevo), 'Ejemplo');
  nuevo.run('lockVault()'); await nuevo.asentar();
  nuevo.el('rec-inp').value = codigos.recuperacion;
  await nuevo.run('doRecuperar()');
  assert.equal(nuevo.run('pendiente.modo'), 'recuperar');
});

test('restaurar nunca pisa una bóveda que ya existe', async () => {
  const { app, codigos } = await conBoveda();
  const archivo = await exportar(app);
  const otra = await conBoveda();
  const antes = otra.storage.copia();
  await restaurar(otra.app, archivo, VIEJA, codigos.equipo);
  igual(otra.storage, antes);
});

test('un backup anterior se restaura en un celular nuevo pidiendo clave y códigos nuevos', async () => {
  const vieja = await cargarApp({ html: ETAPA0 });
  await vieja.crearBoveda(VIEJA);
  await vieja.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  const archivo = await exportar(vieja);
  const nuevo = await cargarApp();
  await restaurar(nuevo, archivo, VIEJA);
  assert.equal(nuevo.storage.getItem('vlt_v6'), null);
  await nuevo.fijarClave(NUEVA);
  assert.equal(sitios(nuevo), 'DeAntes');
});

test('importar con la app abierta cambia las entradas, no la clave ni los códigos', async () => {
  const otra = await conBoveda();
  await otra.app.agregar({ site: 'DelArchivo', pass: 'abc123XYZ!' });
  const archivo = await exportar(otra.app);
  const { app, storage } = await conBoveda();
  const antes = storage.copia();
  await app.importar(archivo, VIEJA, otra.codigos.equipo);
  assert.equal(sitios(app), 'Ejemplo,DelArchivo');
  assert.equal(storage.getItem('vlt_e7'), antes.get('vlt_e7'));
  assert.equal(storage.getItem('vlt_q7'), antes.get('vlt_q7'));
});

test('un archivo que no es un backup se rechaza', async () => {
  const app = await cargarApp();
  app.run('irRestaurar()');
  for (const malo of ['hola', '{}', '{"v":8,"vaults":"<b>","llaves":{}}', '{"v":8,"vaults":"AAAA","llaves":{"v":1}}']) {
    await elegirArchivo(app, malo);
    assert.equal(app.run('archivo'), null, malo);
  }
});

test('si falta el código en el celular, se pide al desbloquear', async () => {
  const { app, storage, codigos } = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  storage.removeItem('vlt_q7');
  await app.desbloquear(VIEJA);
  assert.equal(app.run('ck === null'), true);
  assert.equal(app.el('lock-equipo-wrap').hidden, false);
  assert.equal(storage.getItem('vlt_f6'), null);
  app.el('lock-equipo').value = codigos.equipo;
  await app.desbloquear(VIEJA);
  assert.equal(sitios(app), 'Ejemplo');
  assert.equal(storage.getItem('vlt_q7'), codigos.equipo);
});

test('si falla la escritura al instalar, no queda nada a medias', async () => {
  const storage = new FakeStorage();
  storage.fallarEnClave = 'vlt_e7';
  const app = await cargarApp({ storage });
  await app.crearBoveda(VIEJA);
  assert.deepEqual([...storage.m.keys()].filter(k => k !== 'vlt_c6'), []);
  assert.equal(app.run('ck === null'), true);
  assert.match(app.el('cod-err').textContent, /No se pudo guardar/);
});

test('doble toque al comprobar los códigos guarda una sola vez', async () => {
  const app = await cargarApp();
  app.el('sm-inp').value = VIEJA; app.run('smNext()');
  app.el('sc-inp').value = VIEJA; await app.run('scNext()');
  const c = app.run('pendiente.codigos');
  app.el('cod-chk-equipo').value = c.equipo.texto.slice(-4);
  app.el('cod-chk-rec').value = c.recuperacion.texto.slice(-4);
  await app.run('Promise.all([comprobarCodigos(), comprobarCodigos()])');
  await app.asentar();
  app.run('lockVault()'); await app.asentar();
  await app.desbloquear(VIEJA);
  assert.equal(app.run('ck !== null'), true);
});

test('pasar la bóveda anterior: hasta el final no se toca nada', async () => {
  const storage = new FakeStorage();
  const vieja = await cargarApp({ html: ETAPA0, storage });
  await vieja.crearBoveda(VIEJA);
  await vieja.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  const antes = storage.copia();
  const app = await cargarApp({ storage });
  await app.desbloquear(VIEJA);
  assert.equal(app.run('pendiente.modo'), 'anterior');
  assert.equal(app.run('ck === null'), true);
  app.el('sm-inp').value = NUEVA; app.run('smNext()');
  app.el('sc-inp').value = NUEVA; await app.run('scNext()');
  for (const [k, v] of antes) if (k !== 'vlt_f6') assert.equal(storage.getItem(k), v, k);
  await app.anotarCodigos();
  assert.equal(sitios(app), 'DeAntes');
  for (const k of ['vlt_s6', 'vlt_i6', 'vlt_k6']) assert.equal(storage.getItem(k), null, k);
  assert.ok(app.run('logCache.length') >= 2, 'conserva el registro de actividad');
  // Una pestaña con la versión anterior ya no puede pisar la bóveda nueva.
  const despues = storage.copia();
  await vieja.agregar({ site: 'Tarde', pass: 'abc123XYZ!' });
  assert.equal(storage.getItem('vlt_v6'), despues.get('vlt_v6'));
});

test('si la versión anterior importó encima, su clave todavía abre', async () => {
  const { app, storage } = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  const otra = await cargarApp({ html: ETAPA0 });
  await otra.crearBoveda(NUEVA);
  await otra.agregar({ site: 'Importado', pass: 'abc123XYZ!' });
  for (const k of ['vlt_v6', 'vlt_s6', 'vlt_i6', 'vlt_k6']) storage.setItem(k, otra.storage.getItem(k));
  const nueva = await cargarApp({ storage });
  await nueva.desbloquear(NUEVA);
  await nueva.fijarClave(NUEVA);
  assert.equal(sitios(nueva), 'Importado');
});

test('con la app en segundo plano la espera antes de cifrar igual termina', async () => {
  const app = await cargarApp();
  // Oculta, el navegador deja de dibujar: requestAnimationFrame no llama nunca.
  app.run('globalThis.requestAnimationFrame = () => {}');
  // El entorno de pruebas no corre temporizadores; acá hace falta que corran.
  app.run('globalThis.setTimeout = f => { Promise.resolve().then(f); return 1; }');
  const llego = await Promise.race([
    app.run('ceder()').then(() => 'sigue'),
    new Promise(r => setTimeout(() => r('colgada'), 2000)),
  ]);
  assert.equal(llego, 'sigue');
});
