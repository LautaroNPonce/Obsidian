# Etapa 2: cifrado nuevo, códigos en papel y recuperación

Estado: programada y revisada en la rama `etapa-2`. **No se subió ni se publicó.**

## Qué cambia para vos

- Al crear la bóveda anotás **dos códigos en papel**:
  - **de dispositivo:** para un celular nuevo;
  - **de recuperación:** si olvidás la clave maestra.
- La clave maestra ahora pide **14 caracteres o 4 palabras**.
- La clave se procesa con **Argon2id**, que hace mucho más lento probar claves a la fuerza.
- Pantallas nuevas: anotar los códigos, «Olvidé mi clave maestra» y «Tengo un backup».
- En Ajustes podés generar códigos nuevos.
- Tu bóveda y tus backups de antes se siguen abriendo. Al desbloquear, la bóveda pasa al formato nuevo. Hasta que no comprobás los códigos, no cambia nada.

El color oro y el rediseño son de la etapa 4.

## Cómo probarla

En la PC, abrir <http://localhost:8000> en una ventana de incógnito, con **contraseñas de prueba**.

1. Crear la bóveda, anotar los códigos y completar la comprobación.
2. Agregar una entrada, bloquear y desbloquear.
3. «Olvidé mi clave maestra», con el código de recuperación.
4. Exportar un backup.
5. En otra ventana de incógnito: «Tengo un backup».

## Qué cuidar

- **Un backup ya exportado pide la clave y los códigos del día en que se creó.** Después de cambiarlos, exportá uno nuevo.
- **Si alguien vio tus códigos**, generá otros y borrá los backups viejos.
- Sin la clave maestra **y** sin el código de recuperación no hay forma de entrar.

## Revisión

Un subagente encontró un caso grave (con dos ventanas abiertas se podía perder la bóveda) y seis importantes. Se corrigieron todos menos uno, que es una decisión tuya (abajo).

## Para decidir

Al comprobar los códigos se escriben solo los **últimos 4 caracteres** de cada uno. Si copiaste mal otra parte, te enterás recién cuando lo necesitás. La alternativa es escribir los dos códigos completos (56 caracteres en total), que detecta cualquier error.

## Pendiente, de menor importancia

- Cambiar la clave maestra no cambia la llave de la bóveda; para eso hay que generar códigos nuevos.
- Si el navegador no tuviera WebAssembly, la bóveda no se podría abrir. Hay que probarla en tu celular antes de confiarle tus claves.
- Si el celular se apagara justo mientras se guardan códigos nuevos, la bóveda podría quedar sin abrir. Es muy improbable; un backup lo cubre.
- En un caso raro el aviso puede decir «no se cambió nada» cuando sí se guardó.

## Antes de publicar

1. Desactivar Netlify.
2. Exportar un backup desde el celular.
3. Después de publicar, tocar «Actualizar» en el aviso de versión nueva.
4. Tener papel y lapicera: al desbloquear va a pedir los códigos.
