// «Hay una versión nueva»: la app nunca cambia sola mientras se la usa.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { cargarApp } = require('./helpers/cargar-app');

const RAIZ = path.join(__dirname, '..');

function escuchable(base) {
  const escuchas = {};
  return Object.assign(base, {
    addEventListener(t, fn) { (escuchas[t] ||= []).push(fn); },
    emitir(t, e) { (escuchas[t] || []).forEach(fn => fn(e)); },
  });
}
function navegadorFalso({ controlada, esperando }) {
  const mensajes = [];
  const worker = () => escuchable({ state: 'installed', postMessage: m => mensajes.push(m) });
  const registro = escuchable({ waiting: esperando ? worker() : null, installing: null, update: async () => { } });
  const sw = escuchable({ controller: controlada ? {} : null, register: async () => registro });
  return { sw, registro, mensajes, worker };
}
async function abrir(opciones) {
  const falso = navegadorFalso(opciones);
  const app = await cargarApp({ serviceWorker: falso.sw });
  app.el('aviso-version').hidden = true;
  app.ventana('load');
  await app.asentar();
  return { app, ...falso, aviso: app.el('aviso-version'), tocar: () => app.el('aviso-actualizar').onclick() };
}

test('la primera vez no avisa nada', async () => {
  const { sw, aviso, app } = await abrir({ controlada: false, esperando: false });
  sw.emitir('controllerchange');
  assert.equal(aviso.hidden, true);
  assert.equal(app.recargas(), 0);
});

test('una versión en espera avisa y no se activa sola', async () => {
  const { aviso, mensajes } = await abrir({ controlada: true, esperando: true });
  assert.equal(aviso.hidden, false);
  assert.deepEqual(mensajes, []);
});

test('una versión que termina de bajar también avisa', async () => {
  const { registro, worker, aviso } = await abrir({ controlada: true, esperando: false });
  assert.equal(aviso.hidden, true);
  registro.installing = worker();
  registro.emitir('updatefound');
  registro.installing.emitir('statechange');
  assert.equal(aviso.hidden, false);
});

test('«Actualizar» guarda lo que está a medias, activa la versión y recarga una sola vez', async () => {
  const { app, sw, mensajes, tocar } = await abrir({ controlada: true, esperando: true });
  await app.crearBoveda('Caballo-Verde-42-Luna');
  app.el('f-site').value = 'A medias';
  await tocar();
  assert.ok(app.storage.getItem('vlt_d6'));
  assert.deepEqual(mensajes, ['activar']);
  sw.emitir('controllerchange');
  sw.emitir('controllerchange');
  assert.equal(app.recargas(), 1);
});

test('si actualizó otra pestaña, esta avisa y no se recarga sola', async () => {
  const { app, sw, aviso, tocar } = await abrir({ controlada: true, esperando: false });
  sw.emitir('controllerchange');
  assert.equal(aviso.hidden, false);
  assert.equal(app.recargas(), 0);
  await tocar();
  assert.equal(app.recargas(), 1);
});

test('la página trae el aviso escondido', () => {
  assert.match(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), /id="aviso-version"[^>]*\shidden/);
});

function cargarSw() {
  let saltos = 0;
  const pedidos = [];
  const self = escuchable({ skipWaiting: () => { saltos++; }, clients: { claim() { } }, location: { origin: 'https://app' } });
  const caches = { open: async () => ({ addAll: async l => { pedidos.push(...l); } }), keys: async () => [] };
  const ctx = vm.createContext({ self, caches, URL, Response, Request: class { constructor(url, o) { this.url = url; this.cache = o?.cache; } } });
  vm.runInContext(fs.readFileSync(path.join(RAIZ, 'sw.js'), 'utf8'), ctx);
  return { self, pedidos, saltos: () => saltos };
}

test('el service worker espera a que se lo pidan', async () => {
  const { self, saltos } = cargarSw();
  let trabajo;
  self.emitir('install', { waitUntil: p => { trabajo = p; } });
  await trabajo;
  assert.equal(saltos(), 0);
  self.emitir('message', { data: 'activar' });
  assert.equal(saltos(), 1);
});

test('el service worker guarda todos los archivos de la app, pedidos de nuevo al servidor', async () => {
  const { self, pedidos } = cargarSw();
  let trabajo;
  self.emitir('install', { waitUntil: p => { trabajo = p; } });
  await trabajo;
  const listar = dir => fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? listar(`${dir}/${e.name}`) : [`./${dir}/${e.name}`]);
  const urls = pedidos.map(p => p.url);
  for (const f of ['./', './index.html', './manifest.json', './icons/icon.svg', ...listar('css'), ...listar('js')]) {
    assert.ok(urls.includes(f), f);
  }
  for (const u of urls) assert.ok(fs.existsSync(path.join(RAIZ, u)), `sobra ${u}`);
  assert.ok(pedidos.every(p => p.cache === 'reload'));
});
