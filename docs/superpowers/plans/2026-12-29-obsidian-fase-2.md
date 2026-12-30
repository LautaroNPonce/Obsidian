# Etapa 2: cifrado nuevo, códigos en papel y recuperación

**Objetivo:** Argon2id, código de dispositivo, código de recuperación e importar los backups anteriores, sin nube.
**Diseño:** [obsidian-design.md](../specs/2026-12-29-obsidian-design.md). Rama `etapa-2`. No se sube sin permiso.

## Restricciones

- Nunca se borra lo viejo hasta que lo nuevo quedó escrito entero (todo o nada).
- La clave maestra y los códigos no salen del celular ni van al registro.
- Los datos y backups de la versión publicada tienen que seguir abriendo.
- Única librería: `hash-wasm` 4.13.0 (autorizada), solo `argon2.umd.min.js`, copiada en `vendor/`.

## Llaves

| Dato | Cómo |
|---|---|
| Llave de la bóveda | 32 bytes al azar, AES-256-GCM |
| Por clave maestra | Argon2id (64 MiB, 3 pasadas) + código de dispositivo → HKDF → envuelve la llave |
| Por recuperación | Código de recuperación → HKDF → envuelve la llave |
| Códigos | 128 bits + 2 letras de control, 7 grupos de 4, sin O/I/L/U |
| Guardado | `vlt_e7` (sobre), `vlt_q7` (código de dispositivo), `vlt_v7` (bóveda; `vlt_v6` es la anterior y se borra al pasar) |

## Flujos

| Flujo | Qué pasa |
|---|---|
| Crear | clave → repetir → anotar códigos → comprobarlos → se escribe |
| Pasar una bóveda anterior | desbloquear → clave nueva → códigos → se escribe |
| Cambiar la clave | solo se vuelve a envolver la llave (una escritura) |
| Olvidé la clave | código de recuperación → clave nueva → códigos nuevos → llave nueva |
| Códigos nuevos | pide la clave → códigos nuevos → llave nueva |
| Celular nuevo | archivo + clave + código de dispositivo |
| Importar con la app abierta | reemplaza las entradas; la clave y los códigos no cambian |

## Decisiones propias

- **Pasar la bóveda anterior es obligatorio** al desbloquear. Si se cierra antes de comprobar los códigos, todo queda como estaba.
- **El backup incluye el sobre de recuperación**, para que los códigos sigan valiendo al restaurar. Costo: archivo + código de recuperación alcanzan para entrar.
- **El código de dispositivo queda guardado en el celular** sin cifrar (como en 1Password). Protege las copias, no un celular abierto. En la etapa 5 pasa al almacén seguro de Android.
- **CSP:** se agrega `'wasm-unsafe-eval'`, que permite WebAssembly y no `eval` de JavaScript.
- **Clave maestra:** 14 caracteres o 4 palabras; se normaliza (NFKC).
- **Pantallas con el estilo actual.** El rediseño es la etapa 4.

## Tareas

1. `js/cifrado/argon.js`, `codigos.js`, `sobre.js` (pruebas: vector oficial de Argon2id, ida y vuelta de códigos y sobre).
2. `js/datos/almacen.js`, `js/sesion/claves.js`: formato, escritura todo o nada, instalar y cambiar clave.
3. Pantallas: crear, códigos, desbloquear, pasar, recuperar, restaurar, cambiar, backup.
4. Ajustar las pruebas anteriores, `sw.js` (v6), CSP y README.
5. Revisión con un subagente y correcciones.

## Casos a revisar

- Cerrar o fallar la escritura en la mitad de cualquier flujo.
- Dos pestañas: una cambia las llaves mientras la otra guarda.
- Código mal escrito, o el de recuperación puesto donde va el de dispositivo.
- Backup dañado o con parámetros desmedidos.
- Doble toque en los botones que derivan la clave.
