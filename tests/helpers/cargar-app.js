// Carga la app en un contexto aislado, con un DOM y un localStorage falsos, para
// probar su lógica real sin navegador. Sirve para la versión actual (módulos) y
// para la publicada antes de separar el código (un solo <script>).
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const RAIZ = path.join(__dirname, '..', '..');
const ENTRADA = /<script type="module" src="([^"]+)"><\/script>/;
const DECLARA = /^(export )?(?:async )?(?:function|const|let) (\w+)/gm;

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
  const clases = new Set();
  return {
    value: '', textContent: '', innerHTML: '', type: 'password', selectedIndex: 0, hidden: false,
    style: {}, dataset: {}, files: [],
    classList: { add: c => clases.add(c), remove: c => clases.delete(c), toggle() { }, contains: c => clases.has(c) },
    appendChild() { }, addEventListener() { }, focus() { }, click() { },
  };
}

// Deja terminar las escrituras que la app lanza sin esperar (el registro cifrado).
const asentar = () => new Promise(r => setTimeout(r, 60));

// `todoVisible` exporta además lo privado de cada archivo, para que las pruebas
// lo alcancen. Sin eso se enlaza exactamente lo que verá el navegador.
async function cargarModulos(ctx, entrada, todoVisible) {
  const cache = new Map();
  const cargar = ruta => {
    let m = cache.get(ruta);
    if (m) return m;
    let fuente = fs.readFileSync(ruta, 'utf8');
    if (todoVisible) {
      const privados = [...fuente.matchAll(DECLARA)].filter(d => !d[1]).map(d => d[2]);
      if (privados.length) fuente += `\nexport { ${privados.join(', ')} };\n`;
    }
    m = new vm.SourceTextModule(fuente, { context: ctx, identifier: ruta });
    cache.set(ruta, m);
    return m;
  };
  const principal = cargar(entrada);
  await principal.link((pedido, desde) => cargar(path.resolve(path.dirname(desde.identifier), pedido)));
  await principal.evaluate();
  return cache;
}

async function cargarApp({ html, storage = new FakeStorage(), todoVisible = true, serviceWorker } = {}) {
  const fuente = html ?? fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');

  const elementos = new Map();
  const el = id => { if (!elementos.has(id)) elementos.set(id, elemento()); return elementos.get(id); };
  const pestanas = Array.from({ length: 6 }, elemento);
  const descargas = [];
  const escuchas = {};
  const deVentana = {};
  let recargas = 0;
  const ganchos = { despuesDeDerivar: null };

  class URLFalsa extends URL {
    static createObjectURL() { return 'blob:prueba'; }
    static revokeObjectURL() { }
  }
  const subtle = {
    importKey: (...a) => webcrypto.subtle.importKey(...a),
    encrypt: (...a) => webcrypto.subtle.encrypt(...a),
    decrypt: (...a) => webcrypto.subtle.decrypt(...a),
    digest: (...a) => webcrypto.subtle.digest(...a),
    async deriveKey(...a) { const k = await webcrypto.subtle.deriveKey(...a); ganchos.despuesDeDerivar?.(); return k; },
  };
  const ctx = vm.createContext({
    document: {
      hidden: false,
      getElementById: el,
      querySelectorAll: sel => (sel === '.tab' ? pestanas
        : sel === '.screen' ? [...elementos].filter(([id]) => id.startsWith('s-')).map(([, e]) => e) : []),
      createElement: elemento,
      addEventListener(tipo, fn) { (escuchas[tipo] ||= []).push(fn); },
      removeEventListener() { },
    },
    localStorage: storage,
    navigator: { clipboard: { writeText: async () => { } }, ...(serviceWorker && { serviceWorker }) },
    location: { reload() { recargas++; } },
    crypto: { subtle, getRandomValues: a => webcrypto.getRandomValues(a), randomUUID: () => webcrypto.randomUUID() },
    TextEncoder, TextDecoder, atob, btoa, URL: URLFalsa,
    Blob: class { constructor(partes) { descargas.push(partes.join('')); } },
    FileReader: class { readAsText(f) { this.onload({ target: { result: f.contenido } }); } },
    setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, clearInterval() { },
    addEventListener(tipo, fn) { (deVentana[tipo] ||= []).push(fn); },
    confirm: () => true, console,
  });
  ctx.window = ctx;

  let run = code => vm.runInContext(code, ctx);
  const modulo = fuente.match(ENTRADA);
  if (modulo) {
    const cache = await cargarModulos(ctx, path.join(RAIZ, modulo[1]), todoVisible);
    // Un solo lugar desde donde las pruebas ven las funciones y el estado.
    const alcance = Object.create(null);
    for (const m of cache.values()) {
      for (const nombre of Object.keys(m.namespace)) Object.defineProperty(alcance, nombre, { get: () => m.namespace[nombre] });
    }
    const estado = alcance.estado;
    for (const k of Object.keys(estado)) Object.defineProperty(alcance, k, { get: () => estado[k], set: v => { estado[k] = v; } });
    ctx.__alcance = alcance;
    run = code => vm.runInContext(`with (__alcance) {\n${code}\n}`, ctx);
  } else {
    run([...fuente.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1]);
  }
  await asentar();

  const lit = v => JSON.stringify(v);
  const app = {
    run, el, storage, descargas, html: fuente, asentar, ganchos,
    recargas: () => recargas,
    ventana(tipo) { for (const fn of deVentana[tipo] || []) fn(); },
    // Dispara un evento como si viniera de un elemento con esos data-*.
    emitir(tipo, dataset, extra = {}) {
      const objetivo = { dataset };
      for (const fn of escuchas[tipo] || []) fn({ ...extra, target: { closest: sel => (dataset[sel.slice(6, -1)] ? objetivo : null) } });
    },
    // Qué pantalla está a la vista.
    pantalla: () => [...elementos].filter(([id, e]) => id.startsWith('s-') && e.classList.contains('active')).map(([id]) => id).join(','),
    async crearBoveda(clave) {
      if (!modulo) {
        run(`masterTemp = ${lit(clave)}`);
        await run('doSetupComplete()');
        await asentar();
        return null;
      }
      run('pendiente = null');
      return this.fijarClave(clave);
    },
    // Paso 1, paso 2 y los códigos: crear, pasar o recuperar una bóveda.
    async fijarClave(clave) {
      el('sm-inp').value = clave;
      run('smNext()');
      el('sc-inp').value = clave;
      await run('scNext()');
      await asentar();
      return this.anotarCodigos();
    },
    async anotarCodigos() {
      const c = run('pendiente && pendiente.codigos');
      if (!c) return null;
      el('cod-chk-equipo').value = c.equipo.texto.slice(-4);
      el('cod-chk-rec').value = c.recuperacion.texto.slice(-4);
      el('cod-chk-clave').value = run('pendiente.clave');
      await run('comprobarCodigos()');
      await asentar();
      return { equipo: c.equipo.texto, recuperacion: c.recuperacion.texto };
    },
    async desbloquear(clave) {
      el('lock-inp').value = clave;
      await run('unlockMaster()');
      await asentar();
    },
    async cambiarClave(nueva, actual = 'Caballo-Verde-42-Luna') {
      if (!modulo) {
        run(`setupMode = 'change-master'; masterTemp = ${lit(nueva)}`);
        await run('doCambiarMaster()');
      } else {
        el('m-oldmp').value = actual;
        await run('verifyOldMaster()');
        if (run('pendiente && pendiente.modo') !== 'cambiar') return;
        el('sm-inp').value = nueva;
        run('smNext()');
        el('sc-inp').value = nueva;
        await run('scNext()');
      }
      await asentar();
    },
    async agregar({ site, pass }) {
      el('f-site').value = site;
      el('f-pass').value = pass;
      await run('saveEntry()');
      await asentar();
    },
    async importar(texto, clave, equipo) {
      ctx.__entrada = { files: [{ contenido: texto }], value: '' };
      run('importBackup(__entrada)');
      el('m-impmp').value = clave;
      el('m-impeq').value = equipo ?? storage.getItem('vlt_q7') ?? '';
      await run('doImportar()');
      await asentar();
    },
  };
  return app;
}

module.exports = { cargarApp, FakeStorage };
