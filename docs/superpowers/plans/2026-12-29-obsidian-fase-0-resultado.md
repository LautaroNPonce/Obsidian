# Etapa 0: qué quedó y cómo probarlo

Estado: programada en la rama `fase-0`. **No se subió a GitHub ni se publicó.** 43 pruebas automáticas pasan. La revisó un subagente tres veces; la última no encontró nada grave.

El diseño **todavía es el de antes**: el color oro llega en la etapa 4. Lo que cambió es cómo cuida tus claves.

## Para probar (usá datos inventados)

Abrí <http://localhost:8000> en la PC, mejor en una ventana de incógnito. Arranca vacía.

| Hacé esto | Tiene que pasar |
|---|---|
| Crear la contraseña maestra y agregar 2 entradas | Aparecen en la lista |
| Ajustes → cambiar contraseña, y en el medio tocar «Volver» | No se borra nada |
| Terminar el cambio y bloquear | Abre con la nueva, no con la vieja |
| Editar una entrada y cambiarle el nombre del sitio | Pregunta si reemplaza o guarda aparte |
| Escribir una entrada sin guardarla, bloquear y desbloquear | Vuelve lo que habías escrito |
| Generador → generar, copiar, bloquear y desbloquear | Vuelve la contraseña generada |
| Exportar backup e importarlo | Vuelven las mismas entradas |
| Crear un segundo vault, eliminarlo y tocar «Cancelar» enseguida | No se elimina |

## Antes de publicar

1. Cerrar las otras pestañas de OBSIDIAN, **exportar un backup** desde el celular y confirmar que el archivo existe.
2. Cerrar **todas** las pestañas y la app instalada antes de abrir la versión nueva.
3. Confirmarme cómo se publica `obsidiansecure.netlify.app`.
4. No volver a la versión vieja después: rechazaría tu contraseña correcta.

## Decisiones que tomé por mi cuenta

| Decisión | Si está mal |
|---|---|
| Cada cambio se aplica sobre lo último guardado, así dos pestañas no se pisan | Una pestaña puede bloquearse sin necesidad |
| La versión publicada no se guarda como copia en la carpeta; las pruebas la leen del historial de git | Las pruebas necesitan el historial |
| Al pasar al cifrado más fuerte se conserva la sal | Ninguna práctica: la contraseña es la misma |
| Una edición abandonada solo se cierra si no tiene cambios | Puede quedar abierta una edición |
| Si una pestaña vieja guarda después, pisa lo agregado en la nueva (se evita cerrándola) | Se pierde lo cargado entre medio |
| Si otra pestaña cambió la clave, lo escrito en esta se pierde | Hay que volver a escribirlo |
| Cambiar la clave en la nueva con una pestaña vieja abierta no tiene arreglo | Podrías quedarte afuera; se evita cerrándola |

## Detalles menores que quedan anotados

Los dos primeros los haría al empezar la etapa 1.

1. Si dos pestañas nuevas desbloquean en el mismo instante después de que escribió una vieja, la app puede no leer la bóveda (los datos quedan intactos).
2. Un backup exportado justo después de que guardó una pestaña vieja no se puede importar.
3. En ese mismo caso se descarta el borrador y el registro de actividad.
4. Una contraseña copiada y nunca guardada vuelve en cada desbloqueo.
5. Un backup armado a mano y vacío puede reemplazar la bóveda.
6. Al bloquear a mitad de un cambio de clave, la nueva queda escrita en los campos.
7. No se puede cancelar un cambio de clave desde el primer paso, y «Cancelar» no frena la comprobación de la actual.
8. El vault «Personal» borrado reaparece vacío.
9. Se recortan los espacios al principio y al final de una contraseña guardada.
10. La pantalla todavía dice 310.000 iteraciones.
11. Editar otra entrada descarta una nueva a medio escribir sin preguntar.
12. Dos pestañas comparten un solo borrador; puede volver el de una entrada ya guardada.
13. Guardar durante la migración no avisa y un segundo toque duplica.
14. Cambiar solo la categoría y salir descarta el cambio.
15. Aviso del navegador por `interest-cohort`.
16. En Netlify se servirían también `docs/`, `tests/` y la auditoría.

No se probó en un celular real, en iPhone, en Firefox ni con la app instalada.
