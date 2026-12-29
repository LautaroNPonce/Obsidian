# OBSIDIAN Fase 0 (urgente) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. El código lo escribe la sesión principal; la revisión final la hace un subagente nuevo (pedido del usuario).

**Goal:** Que ningún camino de la app actual pueda perder las claves, y publicar la versión con las correcciones de la auditoría.

**Architecture:** Sigue siendo un solo `index.html`. Las pruebas cargan su último `<script>` en `node:vm` con un DOM y un `localStorage` falsos, sin dependencias.

**Tech Stack:** JavaScript sin armado, Web Crypto, `node --test` (Node 24), Git.

**Spec:** `docs/superpowers/specs/2026-12-29-obsidian-design.md`

## Global Constraints

- Sin dependencias ni paso de armado.
- Pruebas: `node --test "tests/*.test.js"`. Primero la prueba, se ve fallar, después el arreglo.
- Trabajo en la rama `fase-0`. Nada se sube ni se une a `main` sin un «sí» del usuario.
- Nunca entran al repositorio archivos `.vault` ni datos reales.
- Textos de la app en castellano rioplatense.
- **Nunca se borra lo viejo hasta confirmar que lo nuevo abre.**

## Review Focus

1. La app se bloquea en medio de un cambio de clave: la bóveda queda como estaba (Tarea 3).
2. Falla la escritura en el almacenamiento: la clave anterior sigue abriendo (Tarea 3).
3. La app está abierta en dos pestañas y una cambia la clave: la otra no pisa nada (Tarea 4).
4. La bóveda guardada no se puede leer: no se reemplaza por una vacía (Tarea 4).
5. Datos o backup creados con la versión publicada: abren en la nueva (Tarea 5).

---

### Task 1: Repositorio y banco de pruebas

**Files:**
- Create: `.gitignore`, `tests/helpers/cargar-app.js`, `tests/boveda.test.js`

**Interfaces:**
- Produces:
  - `cargarApp({ html?: string, storage?: FakeStorage } = {}): Promise<App>` (por defecto lee `index.html`)
  - `App = { run(code: string): any, el(id: string): FakeElement, storage: FakeStorage, descargas: string[], crearBoveda(clave): Promise<void>, desbloquear(clave): Promise<void>, cambiarClave(nueva): Promise<void>, agregar({site, pass}): Promise<void>, importar(texto, clave): Promise<void> }`
  - `FakeStorage`: `getItem`, `setItem`, `removeItem`, `fallarEnClave: string | null` (si coincide, `setItem` lanza `QuotaExceededError`), `copia(): Map`
  - Stubs: `setTimeout`/`setInterval` no ejecutan; `FileReader` entrega `file.contenido`; `Blob` guarda el texto en `descargas`; `confirm` devuelve `true`.

- [ ] **Step 1:** Unir la carpeta con el historial de GitHub sin tocar archivos:
  `git init -b main`, `git config core.autocrlf false`, `git remote add origin https://github.com/LautaroNPonce/Obsidian.git`, `git fetch origin`, `git reset origin/main`, `git switch -c fase-0`.
  Verificar: `git status --short` muestra `index.html` y `sw.js` modificados y `vercel.json`, `AUDITORIA-SEGURIDAD.md`, `docs/` nuevos.
- [ ] **Step 2:** `.gitignore` con `.claude/`, `*.vault`, `node_modules/`. Commit local: `aplicar correcciones de la auditoría` (sin subir: la auditoría describe fallas que siguen publicadas).
- [ ] **Step 3:** Prueba en `tests/boveda.test.js`:
  ```js
  test('crea la bóveda y la abre con la misma clave', async () => {
    const app = await cargarApp();
    await app.crearBoveda('Caballo-Verde-42-Luna');
    await app.agregar({ site: 'Ejemplo', pass: 'abc123XYZ!' });
    app.run('lockVault()');
    await app.desbloquear('Caballo-Verde-42-Luna');
    assert.equal(app.run('entries.length'), 1);
  });
  ```
- [ ] **Step 4:** Correr: debe fallar porque no existe `cargarApp`.
- [ ] **Step 5:** Escribir `tests/helpers/cargar-app.js`. Correr: PASS. Commit.

### Task 2: «Volver» no puede reemplazar la bóveda

**Files:**
- Modify: `index.html` (botón «Volver» de `s-confirm`, `doSetupComplete`)
- Test: `tests/cambio-clave.test.js`

**Interfaces:**
- Produces: `volverAlPaso1(): void` (muestra `s-setup` sin tocar `setupMode`)

- [ ] **Step 1:** Pruebas:
  - `volver durante el cambio de clave conserva el modo`: con `setupMode='change-master'`, `volverAlPaso1()` deja `setupMode === 'change-master'`.
  - `el botón Volver usa volverAlPaso1`: el HTML contiene `onclick="volverAlPaso1()"` y no contiene `setupMode='new';showS`.
  - `la instalación nunca pisa una bóveda existente`: con bóveda creada, `masterTemp='Otra-Clave-99-Sol'` y `await doSetupComplete()`; `vlt_v6` y `vlt_s6` no cambian.
- [ ] **Step 2:** Correr: las tres fallan.
- [ ] **Step 3:** Implementar. `doSetupComplete` sale a `s-lock` si ya existe `vlt_s6`.
- [ ] **Step 4:** Correr: PASS. Commit.

### Task 3: Cambio de clave, todo o nada

**Files:**
- Modify: `index.html` (`doCambiarMaster`, `upgradeKdf`, `doImportar`)
- Test: `tests/cambio-clave.test.js`

**Interfaces:**
- Produces:
  - `escribirTodoONada(cambios: Record<string,string>): void` (si un `setItem` falla, restaura los valores anteriores y relanza)
  - `reencriptarCon(password: string): Promise<boolean>` (prepara sal, clave, bóveda, canario y registro en memoria; si `ck` cambió o es `null` al terminar, devuelve `false` sin escribir)

- [ ] **Step 1:** Pruebas:
  - `si falla al guardar, la clave anterior sigue abriendo`: `fallarEnClave='vlt_k6'`, `cambiarClave(nueva)`; después, con la vieja, `entries.length === 1`.
  - `si la app se bloquea a mitad del cambio, no se escribe nada`: llamar `doCambiarMaster()` sin esperar, `lockVault()`, esperar; `vlt_v6`, `vlt_s6`, `vlt_i6`, `vlt_k6` iguales a antes.
  - `si falla la migración a 600000, se sigue abriendo con 310000`.
  - `si falla la importación, la bóveda anterior sigue abriendo`.
- [ ] **Step 2:** Correr: fallan.
- [ ] **Step 3:** Implementar. Todos los `await` van antes de la primera escritura; las tres funciones escriben solo con `escribirTodoONada`.
- [ ] **Step 4:** Correr: PASS. Commit.

### Task 4: Nunca pisar lo que no se puede leer

**Files:**
- Modify: `index.html` (`loadVaults`, `saveVaults`, `unlockMaster`)
- Test: `tests/proteccion.test.js`

**Interfaces:**
- Produces:
  - `loadVaults()` lanza `Error('boveda-ilegible')` si `vlt_v6` existe y no se puede descifrar.
  - `saveVaults()`: si hay canario y `ck` no lo abre, llama `lockVault()`, avisa «La clave cambió en otra ventana» y no escribe.

- [ ] **Step 1:** Pruebas:
  - `una bóveda ilegible no se reemplaza`: corromper `vlt_v6`, desbloquear; `vlt_v6` igual, `lock-err` contiene «No se pudo leer» y `vlt_f6` no existe.
  - `una pestaña con la clave vieja no pisa a la nueva`: dos apps sobre el mismo `storage`; B cambia la clave; A agrega una entrada; `vlt_v6` es el de B y `ck === null` en A.
- [ ] **Step 2:** Correr: fallan.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Correr: PASS. Commit.

### Task 5: Compatibilidad y archivos de publicación

**Files:**
- Create: `tests/fixtures/index-publicado.html` (`git show origin/main:index.html`), `tests/compat.test.js`, `_headers`, `.vercelignore`
- Modify: `sw.js`

- [ ] **Step 1:** Pruebas:
  - `los datos de la versión publicada abren y migran`: crear con el fixture, abrir con la nueva sobre el mismo `storage`; la entrada está y `vlt_i6 === '600000'`.
  - `un backup de la versión publicada se importa`: exportar desde el fixture (`descargas[0]`), `importar` en una app vacía ya creada; la entrada está.
  - `la caché del service worker cambió`: `sw.js` contiene `'obsidian-v4'`.
  - `_headers repite las cabeceras de vercel.json`: cada `key: value` de la regla `/(.*)` aparece en `_headers`.
- [ ] **Step 2:** Correr: fallan las dos últimas; si falla una de compatibilidad, es un error real y se arregla antes de seguir.
- [ ] **Step 3:** Implementar. `.vercelignore`: `docs/`, `tests/`, `AUDITORIA-SEGURIDAD.md`, `README.md`.
- [ ] **Step 4:** Correr todo: PASS. Commit.

### Task 6: Revisión independiente y publicación

- [ ] **Step 1:** Subagente nuevo (modelo más capaz). Recibe el diseño, este plan y `git diff origin/main..fase-0`. Corre las pruebas, busca fallas en los puntos de «Review Focus» y hace en un navegador, sobre `python -m http.server 8000`, las siete pruebas manuales de `AUDITORIA-SEGURIDAD.md`.
- [ ] **Step 2:** Corregir lo que encuentre, con su prueba, y pedirle que revise de nuevo.
- [ ] **Step 3:** Averiguar cómo se publica cada sitio (proyectos de Vercel por el conector; Netlify lo confirma el usuario).
- [ ] **Step 4:** Pedir al usuario que exporte un backup desde el celular y confirme que lo tiene.
- [ ] **Step 5:** Con su «sí»: subir `fase-0`, revisar la vista previa (iconos y fuentes cargan), unir a `main`.
- [ ] **Step 6:** Verificar que los archivos publicados sean iguales a los del repositorio en cada dirección.
