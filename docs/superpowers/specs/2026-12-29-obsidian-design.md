# OBSIDIAN — Diseño de la reestructuración

Fecha: 2026-12-29 · Estado: **aprobado para planificar** (color oro)

## En una línea

Un gestor de contraseñas para tu Android, al estilo 1Password: todo se cifra en el celular, una copia ilegible queda en Supabase, y podés recuperarlo en un celular nuevo.

## Qué se agrega, qué se cambia y qué queda afuera

### Se agrega
- Cuenta con correo y copia cifrada en Supabase, con sincronización.
- Código de dispositivo (en papel), para entrar desde un celular nuevo.
- Código de recuperación (en papel), para cuando olvidás la clave maestra.
- App instalable (APK) para Android, con huella.
- Bloqueo de capturas de pantalla dentro de la app.
- Aviso de «hay una versión nueva»: la app consulta en Supabase cuál es la última y avisa; el APK nuevo lo instalás vos.
- Pruebas automáticas.
- Diseño nuevo, pensado solo para celular, con otro color.

### Se cambia
- El código pasa de un solo `index.html` a archivos separados (cierra el riesgo principal que dejó la auditoría).
- Cifrado de la clave maestra: de PBKDF2 a Argon2id.
- Clave maestra: de mínimo 8 caracteres a mínimo 14, o 4 palabras (recomendado 5 o 6).
- Navegación: de 6 pestañas arriba a una barra abajo.
- Iconos y fuentes pasan a estar dentro de la app, sin pedirlos a otros sitios.

### Se mantiene
Varias bóvedas, generador, alertas, historial de contraseñas, auto-bloqueo, portapapeles que se borra, backup `.vault` cifrado y registro de actividad (queda solo en el celular).

### Se arregla
- «Volver» al cambiar la clave maestra puede reemplazar la bóveda por una vacía.
- El cambio de clave guarda datos nuevos antes de terminar de cifrar; si falla en el medio, podés quedar afuera.
- La alerta de 90 días cuenta desde que se creó la entrada, no desde el último cambio.
- El texto dice 310.000 iteraciones y la landing afirma cosas que no son ciertas.

### Se saca
- Las dos versiones web de la app (Netlify y `obsidianapp.vercel.app`), recién cuando confirmes que tus claves ya están en la app nueva.
- Las instrucciones para iPhone.
- Los testimonios y los porcentajes de la landing.

### Queda afuera por ahora
| Cosa | Por qué |
|---|---|
| Autocompletar en otras apps y en el navegador | Requiere código nativo; es la mejora más grande para después |
| iPhone y computadora | Querés solo tu Android |
| Compartir claves con otras personas | No lo pediste y complica la seguridad |
| Guardar códigos de doble factor | Mejor tenerlos separados de las claves |
| Revisar contraseñas filtradas en internet | Suma una conexión más |
| Captcha | Con el código de dispositivo, adivinar la clave de acceso no es viable |

## Objetivo y límites

**Éxito:** usás la app todos los días; si perdés el celular, la recuperás en otro; quien robe la base de datos o el celular no puede leer tus claves.

**Sería un fracaso** que funcione pero puedas perder claves por un error de la app, o que algo legible llegue a Supabase.

**Límites honestos:** no existe «inhackeable». Un celular infectado puede capturar lo que escribís. Sin una auditoría externa, no la consideraría tan confiable como 1Password o Bitwarden.

## Caminos que consideramos

| Camino | A favor | En contra | |
|---|---|---|---|
| Solo en el celular (tipo KeePass) | No hay copia en internet | Si no hiciste backup, perdés todo | Descartado por vos |
| Celular + copia cifrada en Supabase (tipo 1Password) | Recuperás en un celular nuevo, sin acordarte del backup | Hay una copia en internet que alguien puede intentar robar | **Elegido por vos** |

Forma de la app (propuesta mía, falta tu sí):

| Camino | A favor | En contra | |
|---|---|---|---|
| Web instalable (lo de hoy) | Ya existe | Quien controle el hosting puede cambiarte el código | Descartado |
| APK que reutiliza tu código (Capacitor) | El código cambia solo cuando instalás una versión; permite huella y bloquear capturas | Hay que armar e instalar cada versión | **Recomendado** |
| App nativa desde cero | La más integrada | Reescribir todo | Descartado |

## Cómo se protege

### Las llaves

| Llave | La sabés o la guardás | Para qué |
|---|---|---|
| Clave maestra | En tu cabeza | Abrir la app |
| Código de dispositivo | En papel; el celular guarda una copia protegida | Instalar en un celular nuevo |
| Código de recuperación | En papel | Crear una clave maestra nueva |

Reglas:
- La clave maestra y los códigos **nunca salen del celular**.
- De la clave maestra y el código de dispositivo salen dos llaves distintas: una para iniciar sesión en Supabase y otra para abrir la bóveda. Supabase solo conoce la primera.
- La bóveda se cifra con una llave propia al azar. Esa llave se guarda envuelta dos veces: con la clave maestra y con el código de recuperación.
- **Nunca se borra lo viejo hasta confirmar que lo nuevo abre** (cambio de clave, recuperación, migración).

### Situaciones

| Situación | Qué necesitás | Qué pasa |
|---|---|---|
| Uso diario | Huella o clave maestra | La app abre, con o sin internet |
| Celular nuevo | Correo, clave maestra, código de dispositivo | Baja la copia y la abre |
| Olvidaste la clave maestra | Correo y código de recuperación | Creás una clave nueva; se generan códigos nuevos |
| Falla Supabase | Archivo `.vault`, clave maestra, código de dispositivo | Restaurás desde el archivo |
| Perdiste clave maestra y código de recuperación | — | No se recupera |

### Riesgos que quedan

- Quien tenga el papel de recuperación y tu correo puede entrar. Guardalo en casa, lejos del celular.
- Quien controle tu correo, aun sin códigos, puede pisar o intentar borrar la copia en la nube, pero no leerla. Por eso se guardan versiones anteriores 30 días y el celular conserva la suya.
- Protegé correo, GitHub, Supabase y Vercel con verificación en dos pasos.

## Cómo se arma

### Supabase
- Proyecto **aparte**, en el plan gratis (confirmar que haya cupo).
- Una tabla por cuenta con: llaves envueltas, bóveda cifrada, número de versión y fecha. Todo lo sensible, incluidos los nombres de los sitios, va dentro de lo cifrado.
- Reglas por fila: cada cuenta ve solo lo suyo. La app no puede borrar ni editar versiones anteriores.
- **Registro cerrado** después de crear tu cuenta (propuesta mía: la app es solo para vos).
- Tarea de GitHub para que el proyecto no se pause.
- Los cambios de SQL los pegás vos.

### Sincronización
La app trabaja con su copia local y sube los cambios cuando hay internet. Si la versión de la nube avanzó, junta las entradas por fecha de modificación; los borrados se registran para que no «revivan».

### Huella
Opcional. La clave maestra se vuelve a pedir después de reiniciar, cada 14 días y si se agrega una huella nueva al celular.

### Instalación del APK
Lo que encontré (fuentes secundarias, conviene confirmarlo antes de la fase 5): Google está pidiendo desarrolladores verificados. Hay una cuenta gratuita para aficionados, y también se puede instalar desde la PC con un cable. No hay fecha publicada para Argentina.

La llave con la que se firma el APK se guarda con copia: sin ella no se puede actualizar la app.

### Orden de carpetas
```
app/        la aplicación (cifrado, bóveda, sincronización y pantallas por separado)
android/    lo necesario para generar el APK
supabase/   el esquema de la base
tests/      pruebas
landing/    la página de presentación
docs/       diseño, planes y auditoría
```

### Cómo se trabaja
Repositorio con ramas; nada entra a `main` ni se publica sin tu sí; prueba antes del arreglo; boceto antes de programar algo visual.

**El código lo escribo yo. La revisión y las pruebas finales las hace un subagente** que no participó en escribirlo, al terminar cada fase. Lo que encuentre se corrige y se vuelve a revisar antes de pedirte el sí.

Recomiendo pasar el repositorio a **privado**: GitHub apaga las tareas programadas en repositorios públicos sin actividad.

## Diseño visual

Solo celular. Barra inferior con Bóveda, Generador, Alertas y Ajustes; botón grande «+» para agregar; la actividad pasa a Ajustes. Pocas animaciones y cortas.

**Color:** oro sobre negro (elegido por vos). Como el oro se parece al ámbar de los avisos, las advertencias pasan a naranja y llevan siempre un icono además del color.

## Orden de trabajo

Cada fase tiene su propio plan y termina en algo que funciona.

| Fase | Qué incluye | Skills |
|---|---|---|
| 0. Urgente | Git, arreglar los dos errores que pueden hacer perder claves y, con tu permiso, publicar la versión corregida | Superpowers |
| 1. Ordenar | Separar archivos y agregar pruebas, sin cambiar funciones | Superpowers, Thermos |
| 2. Cifrado nuevo | Argon2id, códigos, recuperación e importar tu backup actual | Superpowers, Security Audit |
| 3. Nube | Supabase, sincronización y celular nuevo | Superpowers, Security Audit |
| 4. Diseño | Color y pantallas nuevas, con bocetos antes | Impeccable, Emil Kowalski, Anti Slop |
| 5. Android | APK, huella y bloqueo de capturas; recién acá se migran tus claves | Superpowers |
| 6. Cierre | Auditoría completa, landing nueva y retirar las versiones web | Security Audit, Thermos, Taste Skill |

## Queda a criterio de quien programa
Librerías concretas (incluidas dentro de la app, sin CDN), ajustes de Argon2id para que tarde cerca de un segundo en tu celular, nombres de archivos y detalle de las pantallas dentro de lo aprobado en los bocetos.
