// Carga el script principal de index.html en un contexto aislado, con un DOM y un
// localStorage falsos, para probar la lógica real de la app sin navegador.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const RAIZ = path.join(__dirname, '..', '..');

class FakeStorage {
  constructor() { this.m = new Map(); this.fallarEnClave = null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    if (k === this.fallarEnClave) {
      const e = new Error('almacenamiento lleno'); e.name = 'QuotaExceededError'; throw e;
    }
    this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
  copia() { return new Map(this.m); }
}

function elemento() {
  return {
    value: '', textContent: '', innerHTML: '', type: 'password', selectedIndex: 0,
    style: {}, dataset: {}, files: [],
    classList: { add() { }, remove() { }, toggle() { }, contains: () => false },
    appendChild() { }, addEventListener() { }, focus() { }, click() { },
  };
}

// Deja terminar las escrituras que la app lanza sin esperar (el registro cifrado).
const asentar = () => new Promise(r => setTimeout(r, 60));

async function cargarApp({ html, storage = new FakeStorage() } = {}) {
  const fuente = html ?? fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
  const script = [...fuente.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];

  const elementos = new Map();
  const el = id => { if (!elementos.has(id)) elementos.set(id, elemento()); return elementos.get(id); };
  const pestanas = Array.from({ length: 6 }, elemento);
  const descargas = [];

  class URLFalsa extends URL {
    static createObjectURL() { return 'blob:prueba'; }
    static revokeObjectURL() { }
  }
  const ctx = vm.createContext({
    document: {
      hidden: false,
      getElementById: el,
      querySelectorAll: sel => (sel === '.tab' ? pestanas : []),
      createElement: elemento,
      addEventListener() { }, removeEventListener() { },
    },
    localStorage: storage,
    navigator: { clipboard: { writeText: async () => { } } },
    crypto: webcrypto,
    TextEncoder, TextDecoder, atob, btoa, URL: URLFalsa,
    Blob: class { constructor(partes) { descargas.push(partes.join('')); } },
    FileReader: class { readAsText(f) { this.onload({ target: { result: f.contenido } }); } },
    setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, clearInterval() { },
    confirm: () => true, console,
  });
  ctx.window = ctx;

  const run = code => vm.runInContext(code, ctx);
  run(script);
  await asentar();

  const lit = v => JSON.stringify(v);
  const app = {
    run, el, storage, descargas, html: fuente, asentar,
    async crearBoveda(clave) {
      run(`masterTemp = ${lit(clave)}`);
      await run('doSetupComplete()');
      await asentar();
    },
    async desbloquear(clave) {
      el('lock-inp').value = clave;
      await run('unlockMaster()');
      await asentar();
    },
    async cambiarClave(nueva) {
      run(`setupMode = 'change-master'; masterTemp = ${lit(nueva)}`);
      await run('doCambiarMaster()');
      await asentar();
    },
    async agregar({ site, pass }) {
      el('f-site').value = site;
      el('f-pass').value = pass;
      await run('saveEntry()');
      await asentar();
    },
    async importar(texto, clave) {
      ctx.__entrada = { files: [{ contenido: texto }], value: '' };
      run('importBackup(__entrada)');
      el('m-impmp').value = clave;
      await run('doImportar()');
      await asentar();
    },
  };
  return app;
}

module.exports = { cargarApp, FakeStorage };
