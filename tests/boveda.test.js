const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./helpers/cargar-app');

test('crea la bóveda y la abre con la misma clave', async () => {
  const app = await cargarApp();
  await app.crearBoveda('Caballo-Verde-42-Luna');
  await app.agregar({ site: 'Ejemplo', pass: 'abc123XYZ!' });
  app.run('lockVault()');
  await app.desbloquear('Caballo-Verde-42-Luna');
  assert.equal(app.run('entries.length'), 1);
});
