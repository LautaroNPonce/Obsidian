# Etapa 1: código ordenado en carpetas

Estado: programada y revisada en la rama `etapa-1`. **No se subió ni se publicó.**

## Qué cambió

- `index.html` solo tiene las pantallas. Los estilos están en `css/` y el código en `js/`, por lo que hace cada parte.
- El navegador solo puede ejecutar archivos de la app (`script-src 'self'`).
- Aviso «Hay una versión nueva»: la app no cambia sola mientras se usa.
- Se quitó el archivo de Netlify; la auditoría pasó a `docs/` y la presentación a `landing/` (la versión publicada, que solo se diferenciaba en tres enlaces).
- Arreglos: desbloqueo en dos pestañas, backup con formato anterior y el texto de 600.000 iteraciones.

Se ve y funciona igual que antes.

## Probar en la PC

Abrir <http://localhost:8000> en una ventana de incógnito (arranca vacía): crear la clave, agregar entradas, editar, copiar, generar, bloquear, exportar e importar.

## Revisión

Un subagente comparó cada función con la versión publicada, recorrió todos los botones en un navegador real, comparó capturas y probó la actualización y el modo sin conexión. No encontró nada crítico ni importante.

No se probó en un celular real, app instalada, iPhone ni Firefox.

## Al publicar

1. Desactivar Netlify antes: sin su archivo, serviría la app sin parte de las cabeceras de seguridad.
2. Exportar un backup.
3. Esta vez no aparece el aviso (la versión publicada no lo tiene): cerrar **todas** las pestañas o la app del todo y volver a abrir. Desde la siguiente publicación sí aparece.
