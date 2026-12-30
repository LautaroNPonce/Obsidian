<div align="center">

# 🔐 OBSIDIAN

**Un gestor de contraseñas que cifra todo en tu dispositivo y no habla con ningún servidor.**
Tus credenciales nunca salen de tu navegador, y la contraseña maestra vive solo en tu cabeza.

![Cifrado](https://img.shields.io/badge/cifrado-AES--256--GCM-6366f1?style=flat-square)
![Dependencias](https://img.shields.io/badge/dependencias-0-2ea043?style=flat-square)
![Argon2id](https://img.shields.io/badge/Argon2id-64_MiB-3b82f6?style=flat-square)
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

Lo que lo distingue: **todo se cifra localmente con AES-256-GCM y la contraseña maestra no se guarda en ningún lado.** No hay servidor que hackear porque no hay servidor. Es un modelo de conocimiento cero real: sin la maestra, los datos son ruido. Si la olvidás, solo tu código de recuperación puede abrirlos.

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

El código está separado en módulos de JavaScript por lo que hace cada uno. No hay `npm install`, no hay bundler, no hay paso de compilación: lo que está en el repositorio es lo que corre. La criptografía la hace el navegador, salvo Argon2id.

<details>
<summary><b>Por qué</b> (clic para abrir)</summary>

<br>

- **Web Crypto API para casi todo** → AES-256-GCM, HKDF y SHA-256 los provee el navegador. La única pieza de terceros es Argon2id ([hash-wasm](https://github.com/Daninet/hash-wasm) 4.13.0, MIT), copiada en `vendor/`: el navegador no lo trae. No se implementa cifrado propio.
- **Sin backend** → no hay base de datos que filtrar ni servidor que comprometer. La superficie de ataque del lado servidor es literalmente cero porque no existe.
- **Sin frameworks ni build** → menos dependencias es menos cadena de suministro que vigilar. El código que leés es el código que corre.
- **`localStorage` cifrado** → se guarda la bóveda cifrada, la llave envuelta y el código de dispositivo. Sin la clave maestra o el código de recuperación, la bóveda no se abre.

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
  cifrado/        Argon2id, AES-256-GCM, códigos en papel y sobre de la llave
  datos/          Bóveda guardada, preferencias y registro
  sesion/         Claves, bloqueo e inactividad
  pantallas/      Una por pantalla o pestaña
  ui/             Diálogo, avisos, portapapeles y medidor
  pwa/            Instalación y aviso de versión nueva
icons/            Ícono
vendor/           La librería de Argon2id, con su licencia
landing/          Página de presentación (se publica aparte)
tests/            Pruebas
docs/             Diseño, planes y auditoría
```

**Reglas del orden** (las comprueban las pruebas): `cifrado/` y `datos/` no dependen de las pantallas; cada archivo importa lo que usa; el HTML no lleva código.

---

## Desarrollo

**Requisitos:** un navegador moderno y un servidor estático local. Node solo para las pruebas; no hay nada que instalar.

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

Todo vive en el `localStorage` del navegador, bajo el prefijo `vlt_`. No hay archivos de configuración.

> ⚠️ **No borres los datos del sitio sin un backup.** Ahí están la bóveda y la llave.

| Clave | Qué es |
|---|---|
| `vlt_v7` | Bóveda cifrada |
| `vlt_e7` | Sobre: la llave de la bóveda envuelta con la clave maestra y con el código de recuperación |
| `vlt_q7` | Código de dispositivo (sin cifrar: protege las copias, no un celular abierto) |
| `vlt_c6`, `vlt_l6`, `vlt_d6`, `vlt_f6` | Preferencias, registro cifrado, borrador cifrado e intentos fallidos |

**Cómo se abre.** La bóveda se cifra con una llave al azar (AES-256-GCM). La clave maestra pasa por Argon2id (64 MiB, 3 pasadas), se combina con el código de dispositivo por HKDF y abre esa llave. El código de recuperación la abre por otro camino. Los dos códigos se anotan en papel al crear la bóveda.

**La clave maestra** tiene 14 caracteres o más, o 4 palabras.

**Bóvedas anteriores** (PBKDF2, `vlt_s6`): se abren con su clave y en el momento pasan al formato nuevo. Hasta comprobar los códigos no se cambia nada. Sus backups también se pueden restaurar e importar.

**Backup `.vault`:** lleva la bóveda y el sobre. En otro celular se restaura con la clave maestra y el código de dispositivo, o solo con el código de recuperación. Un archivo ya exportado sigue pidiendo la clave y los códigos del día en que se creó.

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

> La CSP solo permite ejecutar archivos de la app (`script-src 'self' 'wasm-unsafe-eval'`; lo segundo es para WebAssembly y no habilita `eval`). Aun así, todo dato del usuario que vaya a `innerHTML` pasa **siempre** por `esc()`.

</details>

---

## Roadmap

Los pendientes salen de la auditoría y del [diseño](docs/superpowers/specs/2026-12-29-obsidian-design.md):

- [x] Separar el código en archivos y prohibir el código dentro del HTML.
- [ ] **Servir iconos y fuentes desde la app**, para no depender de terceros.
- [x] **Argon2id** como reemplazo de PBKDF2, con códigos de dispositivo y de recuperación.
- [ ] Copia cifrada en la nube y app para Android.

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
