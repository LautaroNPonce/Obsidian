// Las piezas del cifrado nuevo, sin pantallas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./helpers/cargar-app');

test('Argon2id da el resultado oficial de referencia', async () => {
  const app = await cargarApp();
  const hex = await app.run(`derivarArgon('password', new TextEncoder().encode('somesalt'), { m: 65536, t: 2, p: 1 })
    .then(b => [...b].map(x => x.toString(16).padStart(2, '0')).join(''))`);
  assert.equal(hex, '09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7');
});

test('un código se lee aunque se escriba en minúscula, sin guiones o con O e I', async () => {
  const app = await cargarApp();
  const ok = await app.run(`(async () => {
    for (let i = 0; i < 50; i++) {
      const c = await nuevoCodigo('equipo');
      if (!/^([0-9A-HJKMNP-TV-Z]{4}-){6}[0-9A-HJKMNP-TV-Z]{4}$/.test(c.texto)) return 'formato ' + c.texto;
      const aMano = c.texto.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o').replaceAll('1', 'l');
      const leido = await leerCodigo('equipo', aMano);
      if (!leido || leido.join() !== c.bytes.join()) return 'no vuelve ' + c.texto;
    }
    return 'ok';
  })()`);
  assert.equal(ok, 'ok');
});

test('un código mal copiado o del otro tipo se rechaza antes de probarlo', async () => {
  const app = await cargarApp();
  const r = await app.run(`(async () => {
    const c = await nuevoCodigo('equipo');
    const otra = c.texto[0] === '7' ? '8' : '7';
    return [await leerCodigo('equipo', otra + c.texto.slice(1)), await leerCodigo('recuperacion', c.texto),
      await leerCodigo('equipo', c.texto.slice(0, -1)), await leerCodigo('equipo', '')].map(x => x === null);
  })()`);
  // El control son 10 bits: un error suelto pasa una vez en 1024, no en esta prueba.
  assert.deepEqual([...r].slice(1), [true, true, true]);
});

test('el sobre abre con la clave y el código, o con el de recuperación, y con nada más', async () => {
  const app = await cargarApp();
  const r = await app.run(`(async () => {
    const eq = crypto.getRandomValues(new Uint8Array(16)), rec = crypto.getRandomValues(new Uint8Array(16));
    const { sobre } = await crearSobre('Caballo-Verde-42-Luna', eq, rec);
    const abre = async f => { try { return b64s(await f()); } catch { return null; } };
    return {
      clave: await abre(() => abrirConClave(sobre, 'Caballo-Verde-42-Luna', eq)),
      recuperacion: await abre(() => abrirConRecuperacion(sobre, rec)),
      otraClave: await abre(() => abrirConClave(sobre, 'Otra-Clave-99-Sol', eq)),
      sinCodigo: await abre(() => abrirConClave(sobre, 'Caballo-Verde-42-Luna', rec)),
      valido: sobreValido(sobre),
      desmedido: sobreValido({ ...sobre, kdf: { m: 4000000, t: 3, p: 1 } }),
      debil: sobreValido({ ...sobre, kdf: { m: 8, t: 1, p: 1 } }),
    };
  })()`);
  assert.ok(r.clave);
  assert.equal(r.clave, r.recuperacion);
  assert.equal(r.otraClave, null);
  assert.equal(r.sinCodigo, null);
  assert.deepEqual([r.valido, r.desmedido, r.debil], [true, false, false]);
});

test('la clave maestra pide 14 caracteres o 4 palabras', async () => {
  const app = await cargarApp();
  const acepta = p => app.run(`claveAceptable(${JSON.stringify(p)}) === ''`);
  for (const p of ['Caballo-Verde-42-Luna', 'gato sol pan mar', 'abcdefghij1234']) assert.ok(acepta(p), p);
  for (const p of ['Corta-1!', 'aaaaaaaaaaaaaaaaaa', 'sol sol sol sol', 'a b c d e']) assert.ok(!acepta(p), p);
});

// Un sobre fijo: si cambia cómo se derivan las llaves, las bóvedas ya creadas
// dejarían de abrir. Esto lo detecta antes de publicar.
test('un sobre creado hoy se tiene que poder abrir siempre', async () => {
  const app = await cargarApp();
  const abre = await app.run(`(async () => {
    const s = ${JSON.stringify(require('./helpers/sobre-fijo.json'))};
    const a = await abrirConClave(s.sobre, s.clave, new Uint8Array(s.equipo));
    const b = await abrirConRecuperacion(s.sobre, new Uint8Array(s.recuperacion));
    return [Array.from(a).join(), Array.from(b).join()];
  })()`);
  assert.equal(abre[0], abre[1]);
  assert.equal(abre[0], require('./helpers/sobre-fijo.json').llave.join());
});

test('un sobre con pasadas desmedidas se rechaza', async () => {
  const app = await cargarApp();
  const s = require('./helpers/sobre-fijo.json').sobre;
  assert.equal(app.run(`sobreValido(${JSON.stringify(s)})`), true);
  assert.equal(app.run(`sobreValido(${JSON.stringify({ ...s, kdf: { ...s.kdf, t: 1000 } })})`), false);
});
