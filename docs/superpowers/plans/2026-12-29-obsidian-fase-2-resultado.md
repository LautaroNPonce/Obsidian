# Etapa 2: cifrado nuevo, códigos en papel y recuperación

Estado: **publicada en Vercel el 29/12/2026.** La auditoría completa queda para el final de todas las etapas.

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

Un subagente revisó dos veces. La primera encontró un caso grave (con dos ventanas abiertas se podía perder la bóveda) y seis importantes; todos se corrigieron salvo uno, que es una decisión tuya (abajo). La segunda no encontró nada grave ni importante. Los arreglos menores que se hicieron después se comprobaron con pruebas, sin otra revisión.

## Cómo quedó la comprobación

Al comprobar los códigos se escriben los **últimos 4 caracteres** de cada uno y la contraseña maestra. Un error al copiar el resto se nota recién al usar el código. Se puede cambiar para que pida los dos completos.

## Pendiente, de menor importancia

- Cambiar la clave maestra no cambia la llave de la bóveda; para eso hay que generar códigos nuevos.
- Si el navegador no tuviera WebAssembly, la bóveda no se podría abrir. Hay que probarla en tu celular antes de confiarle tus claves.
- Si el celular se apagara justo mientras se guardan códigos nuevos, la bóveda podría quedar sin abrir. Es muy improbable; un backup lo cubre.
- En un caso raro el aviso puede decir «no se cambió nada» cuando sí se guardó.
- Si Android cierra la app mientras anotás códigos nuevos, al volver no avisa que no sirven. Valen recién cuando completás la comprobación.
- Al pasar la bóveda de formato, quien agarre el celular justo después de que escribas tu clave podría elegir la suya. No dejes el celular a medio camino.

## En el celular, en este orden

1. Abrí la app. Si aparece «Hay una versión nueva», **no toques todavía**: desbloqueá y exportá un backup.
2. Tené papel y lapicera y tocá «Actualizar».
3. Desbloqueá, elegí la clave maestra y anotá los dos códigos.
4. Exportá un backup nuevo.

**No volver a la versión anterior en Vercel:** no ve las bóvedas nuevas. Si algo falla, se corrige hacia adelante.
