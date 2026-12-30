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
const LLAVES = ['vlt_v7', 'vlt_e7', 'vlt_q7'];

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
  assert.equal(app.storage.getItem('vlt_v7'), null);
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
  assert.equal(storage.getItem('vlt_v7'), antes.get('vlt_v7'));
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
  assert.notEqual(storage.getItem('vlt_v7'), antes.get('vlt_v7'));
  assert.equal(sitios(app), 'Ejemplo');
});

test('en un celular nuevo se restaura con el archivo, la clave y el código', async () => {
  const { app, codigos } = await conBoveda();
  const archivo = await exportar(app);
  assert.ok(!archivo.includes(codigos.equipo));
  const nuevo = await cargarApp();
  await restaurar(nuevo, archivo, VIEJA, 'ZZZZ');
  assert.equal(nuevo.storage.getItem('vlt_v7'), null);
  await restaurar(nuevo, archivo, NUEVA, codigos.equipo);
  assert.equal(nuevo.storage.getItem('vlt_v7'), null);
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
  assert.equal(nuevo.storage.getItem('vlt_v7'), null);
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
  app.el('cod-chk-clave').value = VIEJA;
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
  assert.equal(storage.getItem('vlt_v7'), despues.get('vlt_v7'));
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

// ── Lo que encontró la revisión ──
async function renovarCodigos(app, clave = VIEJA) {
  app.run('promptCodigosNuevos()');
  app.el('m-cod').value = clave;
  await app.run('confirmarCodigosNuevos()');
  await app.asentar();
  return app.anotarCodigos();
}
async function otraVentana(storage, clave = VIEJA) {
  const app = await cargarApp({ storage });
  await app.desbloquear(clave);
  return app;
}
// Empieza una instalación y se queda en la comprobación de los códigos.
async function hastaLaComprobacion(app, clave = VIEJA) {
  app.el('sm-inp').value = clave; app.run('smNext()');
  app.el('sc-inp').value = clave; await app.run('scNext()');
  await app.asentar();
  const c = app.run('pendiente.codigos');
  app.run('codigosAnotados()');
  app.el('cod-chk-equipo').value = c.equipo.texto.slice(-4);
  app.el('cod-chk-rec').value = c.recuperacion.texto.slice(-4);
  app.el('cod-chk-clave').value = clave;
  return c;
}
const aLas = (app, ms) => app.run(`globalThis.__real ||= Date.now; Date.now = () => globalThis.__real() + ${ms}`);

test('una ventana con llaves viejas no puede cambiar la clave ni dejar la bóveda ilegible', async () => {
  const { app: a, storage } = await conBoveda();
  const b = await otraVentana(storage);
  await renovarCodigos(b);
  const antes = storage.copia();
  await a.cambiarClave(NUEVA);
  igual(storage, antes);
  assert.equal(a.run('ck === null'), true);
  assert.equal(sitios(await otraVentana(storage)), 'Ejemplo');
});

test('importar no reemplaza una bóveda que la sesión ya no puede leer', async () => {
  const { app, storage } = await conBoveda();
  const copia = await exportar(app);
  storage.setItem('vlt_v7', 'AAAAAAAA' + storage.getItem('vlt_v7').slice(8));
  const antes = storage.copia();
  await app.importar(copia, VIEJA);
  igual(storage, antes);
});

test('la versión anterior no puede pisar la bóveda nueva', async () => {
  const storage = new FakeStorage();
  const vieja = await cargarApp({ html: ETAPA0, storage });
  await vieja.crearBoveda(VIEJA);
  await vieja.agregar({ site: 'DeAntes', pass: 'abc123XYZ!' });
  const nueva = await cargarApp({ storage });
  await nueva.desbloquear(VIEJA);
  await nueva.fijarClave(NUEVA);
  assert.equal(storage.getItem('vlt_v6'), null);
  const antes = storage.copia();
  await vieja.agregar({ site: 'Intruso', pass: 'abc123XYZ!' });
  await vieja.cambiarClave('Tercera-Clave-7-Mar');
  igual(storage, antes);
  assert.equal(sitios(await otraVentana(storage, NUEVA)), 'DeAntes');
});

test('sin la contraseña maestra los códigos en pantalla no se activan', async () => {
  const app = await cargarApp();
  await hastaLaComprobacion(app);
  app.el('cod-chk-clave').value = '';
  await app.run('comprobarCodigos()');
  assert.equal(app.storage.getItem('vlt_e7'), null);
  assert.match(app.el('cod-err').textContent, /contraseña/i);
});

test('con el archivo y el código de recuperación se entra sin la clave', async () => {
  const { app, codigos } = await conBoveda();
  const copia = await exportar(app);
  const otro = await cargarApp();
  otro.run('irRestaurar()');
  await elegirArchivo(otro, copia);
  otro.el('res-rec').value = codigos.recuperacion;
  await otro.run('doRestaurar()');
  await otro.asentar();
  assert.equal(otro.run('pendiente.modo'), 'restaurar');
  await otro.fijarClave(NUEVA);
  assert.equal(sitios(otro), 'Ejemplo');
});

test('tras renovar los códigos se avisa que los backups viejos piden los de antes', async () => {
  const { app } = await conBoveda();
  const viejo = await exportar(app);
  await renovarCodigos(app);
  assert.match(app.el('m-title').innerHTML, /Códigos guardados/);
  assert.match(app.el('m-body').innerHTML, /backup/i);
  app.run('closeModal()');
  await app.importar(viejo, VIEJA, '');
  assert.match(app.el('toast-msg').textContent, /de ese momento/);
});

test('si lo pendiente se descarta por tiempo, se avisa que los códigos no sirven', async () => {
  const app = await cargarApp();
  await hastaLaComprobacion(app);
  app.run('document.hidden = true'); app.emitir('visibilitychange', {});
  aLas(app, 11 * 60 * 1000);
  app.run('document.hidden = false'); app.emitir('visibilitychange', {});
  assert.equal(app.run('pendiente'), null);
  assert.match(app.el('toast-msg').textContent, /no sirven/);
});

test('un código de dispositivo dañado en el celular se puede reemplazar escribiéndolo', async () => {
  const { app, storage, codigos } = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  storage.setItem('vlt_q7', 'basura');
  app.el('lock-equipo').value = codigos.equipo;
  await app.desbloquear(VIEJA);
  assert.equal(sitios(app), 'Ejemplo');
  assert.equal(storage.getItem('vlt_q7'), codigos.equipo);
});

test('volver atrás mientras se comprueba un código no sigue adelante', async () => {
  const { app, codigos } = await conBoveda();
  const copia = await exportar(app);
  app.run('lockVault()'); await app.asentar();
  app.el('rec-inp').value = codigos.recuperacion;
  let tarea = app.run('doRecuperar()');
  app.run('cancelarFlujo()');
  await tarea; await app.asentar();
  assert.equal(app.run('pendiente'), null);
  assert.equal(app.pantalla(), 's-lock');
  const otro = await cargarApp();
  otro.run('irRestaurar()');
  await elegirArchivo(otro, copia);
  otro.el('res-clave').value = VIEJA;
  otro.el('res-equipo').value = codigos.equipo;
  tarea = otro.run('doRestaurar()');
  otro.run('cancelarFlujo()');
  await tarea; await otro.asentar();
  assert.equal(otro.storage.getItem('vlt_e7'), null);
});

test('un backup con iteraciones desmedidas se rechaza', async () => {
  const app = await cargarApp();
  const archivo = JSON.stringify({ vaults: 'AAAA', salt: 'AAAA', iter: 4e9 });
  assert.equal(app.run(`leerArchivo(${JSON.stringify(archivo)})`), null);
});

test('si lo cifrado no se puede volver a abrir, no se reemplaza nada', async () => {
  const storage = new FakeStorage();
  const vieja = await cargarApp({ html: ETAPA0, storage });
  await vieja.crearBoveda(VIEJA);
  const app = await cargarApp({ storage });
  await app.desbloquear(VIEJA);
  await hastaLaComprobacion(app);
  const antes = storage.copia();
  app.run("crypto.subtle.decrypt = () => Promise.reject(new Error('x'))");
  await app.run('comprobarCodigos()');
  assert.deepEqual([...storage.m], [...antes]);
  assert.match(app.el('cod-err').textContent, /No se pudo guardar/);
});

test('cambiar la clave avisa que para cambiar la llave hay que renovar los códigos', async () => {
  const { app } = await conBoveda();
  app.run('startCambiarMaster()');
  assert.match(app.el('m-sub').innerHTML, /códigos nuevos/i);
});

// ── Lo que ninguna prueba cuidaba ──
test('la clave escrita con acentos descompuestos abre igual', async () => {
  const { app } = await conBoveda(new FakeStorage());
  await app.cambiarClave('árbol-cafe\u0301-limón-niño'.normalize('NFD'));
  app.run('lockVault()'); await app.asentar();
  await app.desbloquear('árbol-café-limón-niño'.normalize('NFC'));
  assert.equal(sitios(app), 'Ejemplo');
});

test('una bóveda nueva usa los parámetros fuertes de Argon2id', async () => {
  const { storage } = await conBoveda();
  assert.deepEqual(JSON.parse(storage.getItem('vlt_e7')).kdf, { m: 65536, t: 3, p: 1 });
});

test('cancelar mientras se cifra no escribe nada', async () => {
  const app = await cargarApp();
  await hastaLaComprobacion(app);
  const tarea = app.run('comprobarCodigos()');
  app.run('cancelarFlujo()');
  await tarea; await app.asentar();
  assert.equal(app.storage.getItem('vlt_e7'), null);
});

test('bloquear descarta lo pendiente y borra los códigos de la pantalla', async () => {
  const app = await cargarApp();
  app.el('sm-inp').value = VIEJA; app.run('smNext()');
  app.el('sc-inp').value = VIEJA; await app.run('scNext()');
  app.run('lockVault()');
  assert.equal(app.run('pendiente'), null);
  assert.equal(app.el('cod-equipo').textContent + app.el('cod-rec').textContent, '');
});

test('los dos códigos del papel tienen que coincidir', async () => {
  for (const campo of ['cod-chk-equipo', 'cod-chk-rec']) {
    const app = await cargarApp();
    await hastaLaComprobacion(app);
    app.el(campo).value = 'ZZZZ';
    await app.run('comprobarCodigos()');
    assert.equal(app.storage.getItem('vlt_e7'), null, campo);
  }
});

test('un backup cuyo contenido no abre no se restaura', async () => {
  const { app, codigos } = await conBoveda();
  const d = JSON.parse(await exportar(app));
  d.vaults = 'AAAAAAAA' + d.vaults.slice(8);
  const otro = await cargarApp();
  await restaurar(otro, JSON.stringify(d), VIEJA, codigos.equipo);
  assert.equal(otro.storage.getItem('vlt_e7'), null);
});

test('después de 5 claves equivocadas hay que esperar', async () => {
  const { app } = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  for (let i = 0; i < 5; i++) await app.desbloquear('Clave-Equivocada-000');
  await app.desbloquear(VIEJA);
  assert.match(app.el('lock-err').textContent, /Esperá/);
  assert.equal(app.run('ck === null'), true);
});

// Llama a `fn` una vez, cuando ya se está calculando la llave.
const alDerivar = (app, fn) => { app.ganchos.despuesDeDerivar = () => { app.ganchos.despuesDeDerivar = null; fn(); }; };

test('cancelar con la llave ya calculada no escribe nada', async () => {
  const app = await cargarApp();
  await hastaLaComprobacion(app);
  let cancelado = false;
  alDerivar(app, () => { cancelado = true; app.run('cancelarFlujo()'); });
  await app.run('comprobarCodigos()'); await app.asentar();
  assert.ok(cancelado);
  assert.equal(app.storage.getItem('vlt_e7'), null);
});

test('volver atrás con el backup ya abriéndose no lo restaura', async () => {
  const { app, codigos } = await conBoveda();
  const copia = await exportar(app);
  const otro = await cargarApp();
  otro.run('irRestaurar()');
  await elegirArchivo(otro, copia);
  otro.el('res-clave').value = VIEJA;
  otro.el('res-equipo').value = codigos.equipo;
  let cancelado = false;
  alDerivar(otro, () => { cancelado = true; otro.run('cancelarFlujo()'); });
  await otro.run('doRestaurar()'); await otro.asentar();
  assert.ok(cancelado);
  assert.equal(otro.storage.getItem('vlt_e7'), null);
});

test('un código guardado equivocado se reemplaza por el escrito', async () => {
  const { app, storage, codigos } = await conBoveda();
  const otra = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  storage.setItem('vlt_q7', otra.codigos.equipo);
  app.el('lock-equipo').value = codigos.equipo;
  await app.desbloquear(VIEJA);
  assert.equal(sitios(app), 'Ejemplo');
  assert.equal(storage.getItem('vlt_q7'), codigos.equipo);
});

// ── Segunda pasada de la revisión ──
test('después de restaurar un archivo se avisa que hay que exportar uno nuevo', async () => {
  const { app, codigos } = await conBoveda();
  const copia = await exportar(app);
  const otro = await cargarApp();
  otro.run('irRestaurar()');
  await elegirArchivo(otro, copia);
  otro.el('res-rec').value = codigos.recuperacion;
  await otro.run('doRestaurar()'); await otro.asentar();
  await otro.fijarClave(NUEVA);
  assert.match(otro.el('m-title').innerHTML, /Códigos guardados/);
});

test('si la clave falla al desbloquear, se puede escribir el código de dispositivo', async () => {
  const { app } = await conBoveda();
  app.run('lockVault()'); await app.asentar();
  app.el('lock-equipo-wrap').hidden = true; // como está en el HTML
  await app.desbloquear('Clave-Equivocada-000');
  assert.equal(app.el('lock-equipo-wrap').hidden, false);
});

test('restaurar con el código de recuperación tampoco pisa una bóveda existente', async () => {
  const { app, codigos } = await conBoveda();
  const copia = await exportar(app);
  const { storage } = await conBoveda();
  const otro = await cargarApp({ storage });
  const antes = storage.copia();
  otro.run('irRestaurar()');
  await elegirArchivo(otro, copia);
  otro.el('res-rec').value = codigos.recuperacion;
  await otro.run('doRestaurar()'); await otro.asentar();
  assert.equal(otro.run('pendiente'), null);
  igual(storage, antes);
});

test('una restauración pendiente no pisa una bóveda creada mientras tanto', async () => {
  const { app, codigos } = await conBoveda();
  const copia = await exportar(app);
  const storage = new FakeStorage();
  const otro = await cargarApp({ storage });
  otro.run('irRestaurar()');
  await elegirArchivo(otro, copia);
  otro.el('res-rec').value = codigos.recuperacion;
  await otro.run('doRestaurar()'); await otro.asentar();
  await conBoveda(storage); // otra ventana crea una bóveda
  const antes = storage.copia();
  otro.run('pendiente.foto = foto()'); // aun si la foto no la delatara
  await otro.fijarClave(NUEVA);
  igual(storage, antes);
});

test('volver atrás con el código de recuperación a medio comprobar no sigue', async () => {
  const { app, codigos } = await conBoveda();
  const copia = await exportar(app);
  const otro = await cargarApp();
  otro.run('irRestaurar()');
  await elegirArchivo(otro, copia);
  otro.el('res-rec').value = codigos.recuperacion;
  const tarea = otro.run('doRestaurar()');
  otro.run('cancelarFlujo()');
  await tarea; await otro.asentar();
  assert.equal(otro.run('pendiente'), null);
});
