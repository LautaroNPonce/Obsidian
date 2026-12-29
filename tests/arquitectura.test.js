// Cuida el orden del código: cada archivo en su carpeta, con sus importaciones,
// y sin código dentro del HTML.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cargarApp } = require('./helpers/cargar-app');

const RAIZ = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const listar = dir => fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? listar(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
const JS = listar('js');
const sinComentarios = t => t.replace(/(^|\s)\/\/.*$/gm, '$1');

test('la página no tiene código adentro', () => {
  const html = leer('index.html');
  assert.equal(html.match(/<script(?![^>]*\ssrc=)[^>]*>/g), null);
  assert.equal(html.match(/<style/g), null);
  for (const f of ['index.html', ...JS]) {
    assert.deepEqual(sinComentarios(leer(f)).match(/[\s"']on[a-z]+="/g), null, f);
  }
});

test('el navegador no puede ejecutar código que no sea de la app', () => {
  const politicas = [leer('index.html').match(/script-src[^;]*/)[0],
    JSON.parse(leer('vercel.json')).headers[0].headers[0].value.match(/script-src[^;]*/)[0]];
  for (const p of politicas) assert.equal(p.trim(), "script-src 'self' 'wasm-unsafe-eval'");
});

test('los archivos enlazan tal como los carga el navegador', async () => {
  const app = await cargarApp({ todoVisible: false });
  assert.equal(app.run('typeof iniciar'), 'undefined'); // lo privado queda privado
  assert.equal(app.run('typeof unlockMaster'), 'function');
});

test('cada archivo importa todo lo que usa de otros', () => {
  const exportado = new Map();
  for (const f of JS) for (const [, n] of leer(f).matchAll(/^export (?:async )?(?:function|const|let) (\w+)/gm)) exportado.set(n, f);
  for (const f of JS) {
    const texto = sinComentarios(leer(f));
    const importados = [...texto.matchAll(/^import \{([^}]*)\}/gm)].flatMap(m => m[1].split(',').map(s => s.trim()));
    const cuerpo = texto.replace(/^import .*$/gm, '').replace(/'[^'\n]*'/g, "''"); // lo entre comillas es texto
    for (const [nombre, origen] of exportado) {
      if (origen === f || importados.includes(nombre)) continue;
      const usa = new RegExp(`(?<![\\w$-])(?<!(?<!\\.\\.)\\.)${nombre}(?![\\w$-])(?!\\s*:)`).test(cuerpo);
      assert.ok(!usa, `${f} usa «${nombre}» sin importarlo de ${origen}`);
    }
  }
});

test('cifrado y datos no dependen de las pantallas', () => {
  for (const f of JS.filter(f => /^js\/(cifrado|datos)\//.test(f))) {
    assert.doesNotMatch(leer(f), /from '\.\.\/(pantallas|ui|sesion|pwa)\//, f);
  }
});

test('todo botón y campo marcado tiene su acción', async () => {
  const app = await cargarApp();
  const textos = [leer('index.html'), ...JS.map(leer)].join('\n');
  const tablas = { accion: 'acciones', input: 'alEscribir', change: 'alCambiar', enter: 'alEnter' };
  let total = 0;
  for (const [atributo, tabla] of Object.entries(tablas)) {
    for (const [, nombre] of textos.matchAll(new RegExp(`\\sdata-${atributo}="([\\w-]+)"`, 'g'))) {
      assert.equal(typeof app.run(`${tabla}['${nombre}']`), 'function', `data-${atributo}="${nombre}"`);
      total++;
    }
  }
  assert.ok(total > 40, String(total));
});

test('un clic en un botón marcado ejecuta su acción', async () => {
  const app = await cargarApp();
  app.el('sm-inp').value = 'Caballo-Verde-42-Luna';
  app.emitir('click', { accion: 'paso-1' });
  assert.equal(app.run('pendiente.clave'), 'Caballo-Verde-42-Luna');
});

test('Enter en un campo marcado hace lo mismo que su botón; otra tecla no', async () => {
  const app = await cargarApp();
  app.el('sm-inp').value = 'Caballo-Verde-42-Luna';
  app.emitir('keydown', { enter: 'paso-1' }, { key: 'a' });
  assert.equal(app.run('pendiente'), null);
  app.emitir('keydown', { enter: 'paso-1' }, { key: 'Enter' });
  assert.equal(app.run('pendiente.clave'), 'Caballo-Verde-42-Luna');
});
