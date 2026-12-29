<div align="center">

# 🔐 OBSIDIAN

**Un gestor de contraseñas que cifra todo en tu dispositivo y no habla con ningún servidor.**
Tus credenciales nunca salen de tu navegador, y la contraseña maestra vive solo en tu cabeza.

![Cifrado](https://img.shields.io/badge/cifrado-AES--256--GCM-6366f1?style=flat-square)
![Dependencias](https://img.shields.io/badge/dependencias-0-2ea043?style=flat-square)
![PBKDF2](https://img.shields.io/badge/PBKDF2-600k_iteraciones-3b82f6?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-offline-8b5cf6?style=flat-square)

</div>

<!--
  ↓ CAPTURA DE PANTALLA ↓
  Cuando tengas una captura linda:
    1. Creá la carpeta  docs/  en la raíz.
    2. Guardá la imagen como  captura.png
    3. Borrá este comentario para que se vea.

<div align="center">
  <img src="docs/captura.png" alt="Bóveda de OBSIDIAN" width="380">
</div>
-->

---

## Qué es

OBSIDIAN es un gestor de contraseñas que corre entero en el navegador. Guardás tus credenciales, generás contraseñas fuertes y las tenés siempre a mano —en el celular o en la compu— sin cuenta, sin registro y sin cuota mensual. Se instala como app (PWA) y, una vez cargada, funciona sin conexión.

Lo que lo distingue: **todo se cifra localmente con AES-256-GCM y la contraseña maestra no se guarda en ningún lado.** No hay servidor que hackear porque no hay servidor. Es un modelo de conocimiento cero real: sin la maestra, los datos son ruido —ni siquiera vos podés recuperarlos si la perdés.

### Funciona

| | |
|---|---|
| 🗄 **Bóvedas cifradas** | Múltiples bóvedas independientes, cada credencial con sitio, usuario, URL, categoría y notas. Guarda el historial de los últimos 10 cambios de cada contraseña. |
| 🔑 **Generador sin sesgo** | Contraseñas de 8 a 64 caracteres con muestreo por rechazo (sin el sesgo del operador módulo) y evaluación de fortaleza en 7 niveles. |
| 🚨 **Alertas de higiene** | Detecta contraseñas reutilizadas y avisa cuando una pasa los 90 días, con priorización visual por nivel de riesgo. |
| 📋 **Portapapeles que se borra solo** | Al copiar una contraseña, el portapapeles se limpia a los 30 segundos y te avisa. |
| 🔒 **Auto-bloqueo agresivo** | Se bloquea por inactividad configurable y también tras 60 s con la pestaña en segundo plano. Al bloquear, borra toda la bóveda descifrada de memoria y del DOM. |
| 🕵️ **Registro cifrado** | Auditoría de accesos, copiados, ediciones y backups con timestamp —cifrada con la misma clave que la bóveda, no en texto plano. |
| 💾 **Backup `.vault`** | Exportación cifrada con validación estricta al importar (rechaza archivos manipulados antes de tocar nada). |
| 🛡 **Anti fuerza bruta** | Backoff exponencial a partir del quinto intento fallido, con tope de 5 minutos. |

---

## Stack y decisiones

**HTML5 + CSS3 + JavaScript vanilla + Web Crypto API. Cero frameworks, cero build, cero backend.**

El código está separado en módulos de JavaScript por lo que hace cada uno. No hay `npm install`, no hay bundler, no hay paso de compilación: lo que está en el repositorio es lo que corre. La criptografía la hace el navegador con primitivas nativas, no una librería de terceros.

<details>
<summary><b>Por qué</b> (clic para abrir)</summary>

<br>

- **Web Crypto API en vez de una librería de cripto** → AES-256-GCM y PBKDF2 los provee el navegador, auditados y acelerados por hardware. La regla de oro es *no inventes tu propio cifrado*; acá directamente no se implementa ninguno.
- **Sin backend** → no hay base de datos que filtrar ni servidor que comprometer. La superficie de ataque del lado servidor es literalmente cero porque no existe.
- **Sin frameworks ni build** → menos dependencias es menos cadena de suministro que vigilar. El código que leés es el código que corre.
- **`localStorage` cifrado** → los datos persisten en el dispositivo; lo único que se guarda es blob cifrado + salt + un canary de verificación. Sin la maestra, todo eso es ruido.

**Lo honesto:** hoy los iconos (`bootstrap-icons`) y las fuentes (Google Fonts) se cargan desde CDN, así que la promesa "100% offline / sin servidores" todavía no es literal en la primera carga. El service worker cachea los assets propios, y self-hostear esas dependencias está en el [roadmap](#roadmap) (P-2) para cerrar el círculo.

</details>

---

## Estructura

```
index.html        Solo las pantallas: sin código adentro
sw.js             Sin conexión y actualizaciones (tiene que estar en la raíz)
manifest.json     Datos para instalarla como app
vercel.json       Cabeceras de seguridad
css/              Estilos, un archivo por zona
js/
  app.js          Arranque
  acciones.js     Qué hace cada botón y campo
  estado.js       Lo que hay en memoria mientras está abierta
  cifrado/        PBKDF2 y AES-256-GCM
  datos/          Bóveda guardada, preferencias y registro
  sesion/         Claves, bloqueo e inactividad
  pantallas/      Una por pantalla o pestaña
  ui/             Diálogo, avisos, portapapeles y medidor
  pwa/            Instalación y aviso de versión nueva
icons/            Ícono
landing/          Página de presentación (se publica aparte)
tests/            Pruebas
docs/             Diseño, planes y auditoría
```

**Reglas del orden** (las comprueban las pruebas): `cifrado/` y `datos/` no dependen de las pantallas; cada archivo importa lo que usa; el HTML no lleva código.

---

## Desarrollo

**Requisitos:** un navegador moderno y un servidor estático local. Node solo para las pruebas; sin dependencias.

| Para | Hacé |
|---|---|
| Levantar local | `python -m http.server 8000` y abrí `http://localhost:8000` |
| Correr las pruebas | `npm test` |
| Ver la landing | Abrí `landing/index.html` |

Abrir `index.html` con `file://` no funciona: el navegador no carga módulos así.

### Al cambiar un archivo de la app

Subí el número en `sw.js` (`const CACHE = 'obsidian-vN'`) y, si el archivo es nuevo, sumalo a `ASSETS`. Las pruebas avisan si falta en la lista. Quien ya usa la app ve «Hay una versión nueva» y elige cuándo actualizar.

---

## Publicar

Vercel publica solo lo que llega a `main`. No hay comando de build y las cabeceras salen de `vercel.json`. Antes de unir a `main`: `npm test`.

🔗 **App:** https://obsidianapp.vercel.app/ · 🔗 **Presentación:** https://obsidians-web.vercel.app/

---

## Datos / Configuración

Todo vive en el `localStorage` del navegador, bajo el prefijo `vlt_`. No hay archivos de config: la app se autoconfigura en el primer arranque.

> ### 🚨 Lo que NUNCA hay que tocar
> **El salt (`vlt_s6`), el canary (`vlt_k6`) y las iteraciones (`vlt_i6`).** Son los que permiten derivar y verificar la clave. Si borrás o modificás cualquiera de estos a mano, la bóveda cifrada (`vlt_v6`) queda **irrecuperable**: no hay servidor de respaldo ni forma de regenerar la clave. Antes de tocar `localStorage`, exportá un backup `.vault`.

<details>
<summary><b>Claves de <code>localStorage</code></b> (detalle técnico)</summary>

<br>

```js
const K = {
  V:    'vlt_v6',   // bóveda cifrada (blob AES-256-GCM en base64)
  SALT: 'vlt_s6',   // salt de 128 bits para PBKDF2
  CFG:  'vlt_c6',   // configuración (auto-bloqueo, preferencias)
  LOG:  'vlt_l6',   // registro de actividad — cifrado
  ITER: 'vlt_i6',   // iteraciones de PBKDF2 (600000 en instalaciones nuevas)
  CHK:  'vlt_k6',   // canary cifrado para verificar la clave siempre
  FAIL: 'vlt_f6'    // contador de intentos fallidos (backoff)
};
```

**Parámetros de cifrado:** AES-256-GCM · IV aleatorio de 96 bits por operación · salt de 128 bits · PBKDF2-HMAC-SHA256.

**Versionado de iteraciones:** las instalaciones nuevas usan **600.000** (recomendación OWASP actual). Las viejas de **310.000** se detectan como *legacy*, desbloquean normal y se **migran solas** en el primer unlock exitoso, conservando el salt y re-cifrando todo. Por eso el número vive en `vlt_i6` en vez de estar hardcodeado.

</details>

---

## Mantenimiento

<details>
<summary><b>Actualizar el service worker tras un cambio</b></summary>

<br>

```bash
# No es un comando: es editar sw.js
const CACHE = 'obsidian-vN'   # subí N
```

Hacelo cada vez que toques un archivo de la app (`index.html`, `manifest.json`, `css/`, `js/` o `icons/`). Al activarse, el worker nuevo purga las cachés anteriores. Si no lo subís, los usuarios siguen viendo la versión vieja hasta que la caché expire.

</details>

<details>
<summary><b>Revisar la auditoría antes de un cambio de seguridad</b></summary>

<br>

Antes de tocar cualquier cosa que renderice datos del usuario o maneje la clave, leé [`docs/AUDITORIA-SEGURIDAD.md`](docs/AUDITORIA-SEGURIDAD.md). Documenta 20 hallazgos ya corregidos y las trampas exactas de cada función.

> La CSP solo permite ejecutar archivos de la app (`script-src 'self'`). Aun así, todo dato del usuario que vaya a `innerHTML` pasa **siempre** por `esc()`.

</details>

---

## Roadmap

Los pendientes salen de la auditoría y del [diseño](docs/superpowers/specs/2026-12-29-obsidian-design.md):

- [x] Separar el código en archivos y prohibir el código dentro del HTML.
- [ ] **Servir iconos y fuentes desde la app**, para no depender de terceros.
- [ ] **Argon2id** como reemplazo de PBKDF2.
- [ ] Copia cifrada en la nube, códigos de recuperación y app para Android.

---

## Créditos

- Iconografía: [**Bootstrap Icons**](https://icons.getbootstrap.com/) (MIT).
- Tipografías: [**Plus Jakarta Sans**](https://fonts.google.com/specimen/Plus+Jakarta+Sans), [**JetBrains Mono**](https://www.jetbrains.com/lp/mono/) e [**Instrument Serif**](https://fonts.google.com/specimen/Instrument+Serif) (SIL Open Font License).
- Criptografía: [**Web Crypto API**](https://developer.mozilla.org/es/docs/Web/API/Web_Crypto_API), nativa del navegador.

Desarrollado por **Lautaro N. Ponce**.

<div align="center">
<br>
<sub>Sin servidores. Sin seguimiento. Sin suscripciones. El control de los datos es tuyo, y de nadie más.</sub>
</div>
