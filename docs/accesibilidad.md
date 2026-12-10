# Accesibilidad en AyudaYa

Qué se agregó en la rama `feat/accesibilidad`, por qué y cómo comprobarlo. Cada ítem tiene una casilla para marcar cuando el equipo lo haya revisado.

Referencia: pautas **WCAG 2.1, nivel AA** (las que toma la Ley 26.653 de accesibilidad web en Argentina).

## Antes de probar nada: aplicar el cambio de base

La preferencia de contacto agrega una columna. Sin ella, las pantallas de solicitudes fallan.

- [ ] Base local de desarrollo (`ayudaya`), con el usuario `postgres`:
  ```powershell
  & "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -U postgres -d ayudaya -f database\cambios\002_preferencia_contacto.sql
  ```
- [ ] Base local de pruebas (`ayudaya_test`): el mismo comando con `-d ayudaya_test`. Después correr `dotnet test`.
- [ ] Base compartida (Neon): la aplica quien la administra, desde la consola SQL de Neon, **antes** de desplegar en Render.

El script se puede correr más de una vez sin problema.

---

## 1. Pedir ayuda sin usar el mapa (personas ciegas)

**Problema.** Crear una solicitud exigía marcar el punto en el mapa. Con lector de pantalla, la única salida era escribir latitud y longitud, o depender de que el navegador diera la ubicación.

**Qué cambió.** El punto en el mapa es opcional: alcanza con la dirección exacta (que sigue siendo obligatoria). Si se cargan coordenadas, tienen que venir las dos y en rango. Quien atiende recibe la dirección aunque no haya punto, y el botón "Cómo llegar" busca por dirección.

**Criterio:** WCAG 2.1.1 Teclado (A): todo lo que se hace con el mouse tiene que poder hacerse sin él.

**Archivos:** `SolicitudAppService.CrearAsync` y `ObtenerUbicacionExactaAsync`, `NuevaSolicitudViewModel`, `Solicitudes/Nueva.cshtml`, `Solicitudes/Detalle.cshtml`.

- [ ] **Consultar con el equipo:** cambia una regla de negocio. Sin punto exacto, quien atiende depende de que la dirección esté bien escrita. ¿Estamos de acuerdo?
- [ ] Verificar: crear una solicitud sin tocar el mapa → se crea; en el detalle dice "Punto en el mapa: No marcado".
- [ ] Verificar: escribir solo la latitud → error "completá la latitud y la longitud".
- [ ] Verificar: un voluntario toma esa solicitud → ve la dirección y "Cómo llegar" abre la búsqueda por dirección.

## 2. "Usar mi ubicación" avisa el resultado en voz alta

**Problema.** Si funcionaba, el lector de pantalla no decía nada. Si fallaba, aparecía un `alert()`, que corta la navegación.

**Qué cambió.** Hay una zona de estado (`role="status"`) debajo del botón. Dice "Buscando tu ubicación…", "Listo, marcamos tu ubicación actual" o el error, y también avisa cuando se marca o mueve el punto con el mouse. El `alert()` se sacó.

**Criterio:** WCAG 4.1.3 Mensajes de estado (AA).

**Archivos:** `wwwroot/js/selector-ubicacion.js`, `Solicitudes/Nueva.cshtml`, `Organizacion/FormularioCentro.cshtml`.

- [ ] Verificar con NVDA (gratis) o el Narrador de Windows: tocar "Usar mi ubicación" → se escucha el resultado sin mover el foco.
- [ ] Verificar: bloquear la ubicación en el navegador → aparece el mensaje en la página, sin ventana emergente.

## 3. El mapa ya no se presenta como "aplicación"

**Problema.** Los mapas para elegir ubicación tenían `role="application"`. Eso le dice al lector de pantalla que el mapa se maneja con teclado, pero el marcador no se puede poner con teclado: la persona quedaba en un lugar sin salida clara.

**Qué cambió.** Ahora es una región con nombre (`role="region"`) que remite a la ayuda, y la ayuda explica las alternativas: el botón de ubicación, la dirección o las coordenadas.

**Criterio:** WCAG 4.1.2 Nombre, función, valor (A).

- [ ] Verificar con lector de pantalla: al llegar al mapa se anuncia "Mapa para elegir tu ubicación, región" y se lee la ayuda.

## 4. Preferencia de contacto (personas sordas o hipoacúsicas)

**Problema.** El único contacto es el teléfono, y quien atiende tiende a llamar. Una persona sorda no puede atender una llamada.

**Qué cambió.** Al pedir ayuda se elige "¿Cómo preferís que te contacten?": llamada, mensaje de texto o WhatsApp (al mismo número). Si no es llamada, quien atiende ve el aviso **"No llames: escribí un mensaje"**; con SMS el número abre un mensaje en vez de una llamada. La persona ve su preferencia en el detalle. Las solicitudes viejas quedan como "llamada".

**Criterio:** va más allá de WCAG (que trata la página, no el servicio): es igualdad de acceso a la ayuda.

**Archivos:** columna `solicitud_contacto.preferencia_contacto` (esquema + `database/cambios/002_preferencia_contacto.sql`), `ReglasNegocio.PreferenciasContacto`, `SolicitudAppService`, DTOs de contacto, `Nueva.cshtml`, `_DetalleAsignacion.cshtml`, `Solicitudes/Detalle.cshtml`.

- [ ] **Consultar con el equipo:** ¿alcanzan estas tres opciones? (Se podría sumar correo electrónico más adelante.)
- [ ] **Consultar:** WhatsApp se muestra como texto, sin enlace directo, porque el enlace exige el número en formato internacional (54 9 11…) y los números se cargan en formato local.
- [ ] Verificar: pedir ayuda eligiendo "Mensaje de texto" → el voluntario ve el aviso y el número como enlace `sms:`.
- [ ] Verificar: con "Llamada" todo se ve como antes.

---

## 5. Modo oscuro: ¿es accesibilidad?

**No es obligatorio.** WCAG no pide modo oscuro. Pide que el texto tenga suficiente contraste **en el modo que se muestre** (4,5 a 1 para texto normal).

Sí ayuda a algunas personas: con fotofobia, migraña o algunos tipos de baja visión. Por eso, si se agrega, conviene hacerlo bien:

- [ ] **Consultar con el equipo:** se agregó como opción del panel (ítem 5 bis), no como cambio automático. ¿Queremos además que siga sola la preferencia del sistema (`prefers-color-scheme`)?
- Los mosaicos del mapa siguen siendo claros en modo oscuro.

## 5 bis. Panel de accesibilidad (botón en la esquina)

**Problema:** cada persona necesita algo distinto (más contraste, letra más grande, más espacio entre líneas) y no todas saben usar el zoom o los ajustes del sistema.

**Cambio:** un botón redondo fijo en la esquina inferior derecha de todas las pantallas abre un panel con:

- Colores: predeterminados, modo oscuro, alto contraste (negro, blanco y amarillo) y fondo crema.
- Colores propios: color de fondo y de texto a elección, con el contraste calculado en el momento (avisa si queda debajo de 4,5 a 1).
- Tamaño de letra de 90 % a 200 %, y tipo de letra: con serifas, sin serifas o "lectura fácil".
- Espaciado entre letras, entre palabras y altura de línea.
- Resaltar enlaces, limitar el ancho de los párrafos, alinear a la izquierda y detener animaciones.
- "Restablecer todo".

En el celular el botón es más chico (48 px) y el panel sube desde abajo, al alcance del pulgar, con el título fijo arriba. Las animaciones (aparición del panel, pasar el puntero sobre el botón, fundido al cambiar de colores) usan las mismas curvas que el resto de la app y se apagan con "reducir movimiento" o con "Detener animaciones".

Las preferencias se guardan **solo en el navegador** (`localStorage`), sin cuenta y sin enviar nada al servidor. Se aplican antes de pintar la página, así que no hay parpadeo al cambiar de pantalla. Sin JavaScript el botón no aparece y la página se ve como siempre.

**Criterios WCAG relacionados:** 1.4.3 Contraste, 1.4.4 Cambio de tamaño del texto, 1.4.8 Presentación visual (AAA), 1.4.12 Espaciado del texto, 2.3.3 Animación por interacciones.

**Archivos:** `Views/Shared/_PanelAccesibilidad.cshtml`, `wwwroot/js/accesibilidad.js`, `wwwroot/css/accesibilidad.css`, `_Layout.cshtml` y una línea en `movimiento.js` (deja de contar las cifras si se detienen las animaciones).

- [ ] **Consultar:** "Lectura fácil" usa Verdana con más espaciado. No se descargó una fuente especial para dislexia (por ejemplo OpenDyslexic, licencia libre): habría que alojarla en `wwwroot` porque la política de seguridad no permite fuentes externas. ¿Vale la pena?
- [ ] **Consultar:** ¿agregamos un enlace "Accesibilidad" en el pie además del botón flotante?
- [ ] Verificar: abrir el panel con Tab + Enter, cambiar opciones con flechas y Espacio, cerrar con Escape → el foco vuelve al botón.
- [ ] Verificar: elegir alto contraste y cambiar de página → se mantiene.
- [ ] Verificar: letra al 200 % en el celular → no hay desplazamiento horizontal.
- [ ] Verificar: el botón no tapa nada importante en el mapa ni en los formularios (en el celular).

Contrastes medidos de los temas: oscuro ≥ 5,47 (texto 15,8; secundario 11,7; enlaces 11,7), alto contraste ≥ 8,1 (amarillo sobre negro 19,6), crema ≥ 4,9.

Más importante que el modo oscuro, y no implementado todavía:

- [ ] Verificar con el **modo de alto contraste de Windows** (Configuración → Accesibilidad → Temas de contraste) que se vean el foco, los botones y los íconos.
- [ ] Verificar con **zoom al 200 %** y en un celular angosto que no haya que desplazarse de costado para leer.

## 6. Lo que ya cumplía antes de esta rama

Para la defensa: idioma `es-AR`, enlace "Saltar al contenido", foco visible, íconos decorativos ocultos al lector y siempre con texto, urgencia que no depende solo del color, formularios con etiquetas y resumen de errores, avisos con `role="status"`/`"alert"`, diálogos que devuelven el foco, animaciones que respetan "reducir movimiento", y lista equivalente al mapa público.

Contraste de los colores principales (medido): principal sobre blanco 5,47; texto suave sobre fondo 7,24; advertencia 4,73; peligro 5,30; éxito 6,52. Todos pasan AA.

## 7. Prueba general antes de presentar

- [ ] Recorrer "pedir ayuda" de principio a fin **solo con teclado** (Tab, Shift+Tab, Enter, Espacio).
- [ ] Recorrer lo mismo con **NVDA**.
- [ ] Pasar **Lighthouse** (Chrome → F12 → Lighthouse → Accesibilidad) en inicio, mapa, pedir ayuda y detalle.

No se probó todavía con lector de pantalla real ni en el navegador; lo verificado hasta ahora es compilación, sintaxis del JS y las pruebas que no usan base de datos.
