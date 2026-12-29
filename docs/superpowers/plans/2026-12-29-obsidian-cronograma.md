# OBSIDIAN — Cronograma por etapas

Diseño: [2026-12-29-obsidian-design.md](../specs/2026-12-29-obsidian-design.md)

**Cómo trabajamos:** yo escribo el código; al terminar cada etapa, un subagente que no lo escribió corre las pruebas y lo revisa; se corrige lo que encuentre; vos probás y das el sí. Nada se publica sin ese sí.

Los tiempos son una estimación gruesa de mi trabajo, incluida la revisión. No cuentan tus pruebas ni tus trámites.

| Etapa | Qué hago | Qué hacés vos | Termina cuando | Mi tiempo |
|---|---|---|---|---|
| **0. Urgente** | Git, pruebas y arreglo de los errores que pueden hacer perder claves | Exportar un backup; decirme cómo se publica en Netlify; dar el sí para publicar | La versión publicada es la corregida | 30 a 60 min |
| **1. Ordenar** | Separar `index.html` en archivos, sin cambiar funciones | Probar que todo sigue igual | La app anda igual, sin código «en línea» | 30 a 60 min |
| **2. Cifrado nuevo** | Argon2id, códigos en papel, recuperación e importar el backup viejo | Probar con datos inventados | Se crea, se bloquea, se recupera y se importa | 1 a 2 h |
| **3. Nube** | Supabase, sincronización, celular nuevo y corrección de la fecha de 90 días | Crear el proyecto, pegar el SQL y las plantillas de correo | Recuperás todo desde otro navegador | 1 a 2 h |
| **4. Diseño** | Bocetos de cada pantalla y después el diseño en oro | Aprobar los bocetos | Todas las pantallas nuevas | 1 a 2 h |
| **5. Android** | APK, huella, bloqueo de capturas y aviso de versión nueva | Instalarlo y migrar tus claves | Usás la app en tu celular | 1 a 2 h |
| **6. Cierre** | Auditoría completa, landing nueva y retirar las versiones web | Confirmar que ya no usás la web | Solo quedan el APK y la landing | 30 a 60 min |

## Cosas que vas a tener que conseguir

| Para | Qué falta | Cuándo |
|---|---|---|
| Probar y programar | Nada: ya tenés Git, Node y Python | — |
| La nube | Un proyecto de Supabase aparte | Etapa 3 |
| Armar el APK | Java y Android Studio (no están instalados), o armarlo en GitHub | Etapa 5; lo decidimos ahí |
| Instalar el APK | Ver los requisitos de Google vigentes | Etapa 5 |

Cada etapa tiene su plan detallado, que escribo justo antes de empezarla. El de la etapa 0 ya está: [fase-0.md](2026-12-29-obsidian-fase-0.md).
