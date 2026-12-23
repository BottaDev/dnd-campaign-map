# Pruebas funcionales y de integración

> Auditoría del 23-12-2026 sobre `main` @ `699ddc5`. No se modificó código ni datos.
> Índice general: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) · Orden de arreglos: [PRIORITIZED_FIX_PLAN.md](PRIORITIZED_FIX_PLAN.md)

## Resultado

Los flujos principales funcionan. Ningún bloqueo (P0) ni falla alta (P1). Hay **7 bugs confirmados** (2 P2 y 5 P3) y **1 mejora**.

Los dos P2 importan porque son silenciosos:

- **FUN-01:** una falla momentánea del servidor borra favoritos e historial para siempre.
- **FUN-02:** un compromiso que se registre como «vencido» desaparece de Ahora y del calendario. Va a pasar con la próxima sesión que supere el día 41.

## Cómo se probó

- Microsoft Edge real (sin ventana), manejado con Playwright, contra los archivos del repositorio.
- Perfil nuevo en cada prueba; los datos del repositorio no se tocaron. Los datos alterados (archivos rotos, vacíos, sesión 18) se sirvieron desde la prueba o desde una copia aparte.
- Para saber si un resultado era correcto, se comparó lo que muestra la pantalla con lo que calcula el modelo de datos (`js/chronicle-model.js`).

## 1. Qué se probó, por sección

| Área | Qué se comprobó | Resultado |
|---|---|---|
| Todas las páginas | 311 pantallas (cada ficha, sección, modo y centro del grafo), en 5 tamaños en español y 2 en inglés: enlaces muertos, errores de consola, texto sin traducir, imágenes rotas | ✅ 0 en todo (entre 1.171 y 1.722 enlaces distintos por recorrido) |
| Crónica: filtros | 131 opciones individuales y 60 combinaciones al azar (42 quedan vacías) contra el modelo | ✅ Coinciden. El estado vacío ofrece salida |
| Crónica: orden y agrupación | Día/sesión, recientes/antiguas; recarga; otra pestaña | ✅ Se conservan |
| Filtros guardados | Recarga; filtros viejos que apuntan a algo que ya no existe | ✅ Sin errores |
| Calendario | Mes, agenda, día, mes anterior/siguiente, fecha actual, direcciones inválidas | ✅ |
| Sesiones, Misiones, Personajes, Lugares | Buscador de cada sección, vacío, limpiar, volver sin perder la búsqueda | ✅ |
| Misiones | Estado + búsqueda + cambio de idioma a la vez | ✅ Se conservan los tres |
| Grafo | Cambiar centro, filtros, expandir, tarjeta, lista equivalente | ✅ |
| Lugares | Expandir y contraer todo (27 → 33 → 12 filas) | ✅ |
| Arcos | 33 opciones del filtro por personaje contra el modelo | ✅ (ver FUN-05) |
| Combates | 4 filtros; ninguna opción deja la lista vacía por sí sola | ✅ |
| Buscador global | 217 entidades buscadas por su nombre, en los dos idiomas y con la interfaz en los dos idiomas; acentos, mayúsculas, teclado | ✅ Todas aparecen. 16 acontecimientos y 1 misión salen entre el 2.º y el 4.º lugar |
| Favoritos | Guardar, recargar y quitar los 8 tipos de ficha | ✅ (ver FUN-01) |
| Historial reciente | Cuenta después de 1,2 s; sin repetidos; borrar | ✅ |
| Almacenamiento | Datos corruptos, bloqueado o lleno | ✅ Sigue funcionando y lo avisa |
| Datos incompletos | Campaña mínima, vacía, y archivos de arcos/combates/compromisos rotos o ausentes | ✅ Sin errores |
| Tutoriales | Bienvenida, 3 recorridos completos (8, 7 y 5 pasos), Esc, foco | ✅ a 360 y 1366 px |
| Idioma | Cambiar en cualquier pantalla conserva ruta, filtros y posición | ✅ |
| Dirección inexistente | Muestra «No se encontró esta página» | ✅ |

## 2. Escenarios de integración

Cada uno se recorrió con clics, a 1366×768 y a 390×844, y después se volvió paso a paso con Atrás. **Los 7 pasan en los dos tamaños.**

| # | Escenario | Resultado |
|---|---|---|
| 1 | Ahora → personaje → combate → acontecimiento | ✅ |
| 2 | Combate → calendario → sesión | ✅ |
| 3 | Personaje → grafo → relación → acontecimiento | ✅ |
| 4 | Misión → arco narrativo → personaje | ✅ |
| 5 | Compromiso → misión → acontecimiento | ✅ |
| 6 | Buscador global → ficha → ficha relacionada | ✅ Atrás no deja pasos muertos |
| 7 | Favoritos → detalle → otras fichas | ✅ |

## 3. Hallazgos

### FUN-01 · Una falla momentánea del servidor borra favoritos e historial
**P2 · Bug confirmado · Integridad de datos del usuario · Favoritos, Historial reciente**

- **Descripción:** si uno de los archivos opcionales (`arcs`, `battles`, `commitments`, `npcs`, `locations`) falla al cargar, la página lo toma como «no hay registros» y elimina del navegador los favoritos y el historial de ese tipo. En la visita siguiente el archivo carga bien, pero lo guardado ya no está.
- **Evidencia:** se guardó el arco «El conflicto con Torog», se recargó con `data/arcs.json` respondiendo 500 y se volvió a cargar normal. Contenido de `chronicle-favorites`:

  ```
  guardado:                 [{"kind":"arc","id":"torog"}]
  recarga normal:           [{"kind":"arc","id":"torog"}]
  recarga con un error 500: []
  siguiente visita normal:  []
  ```

  Se repitió con el service worker activo y el resultado es el mismo: `sw.js` devuelve la respuesta con error aunque tenga una copia buena guardada.
- **Pasos:** 1) Marcar un arco con la estrella. 2) Recargar con `data/arcs.json` bloqueado o con error (herramientas de desarrollo → Red → bloquear URL). 3) Quitar el bloqueo y recargar. 4) Abrir Guardados.
- **Esperado:** una falla de carga no toca lo guardado.
- **Observado:** se pierde sin aviso y no se recupera.
- **Archivos:** [index.html:2850](../../index.html), `:2861`, `:2871`; [chronicle-library.js](../../js/chronicle-library.js); [sw.js:90](../../sw.js)
- **Solución:** distinguir «el archivo no existe» (404) de cualquier otra falla, y limpiar solo los tipos cuyo archivo cargó bien. En `sw.js`, usar la copia guardada ante una respuesta 5xx.

### FUN-02 · Un compromiso registrado como «vencido» desaparece de Ahora y del calendario
**P2 · Bug confirmado · Lógica · Ahora, Calendario**

- **Descripción:** cuando un compromiso pendiente pasa su fecha, la página lo muestra bien como vencido, y el validador sugiere registrarlo así (`calendar.overdueNotMarked`). Pero si se sigue esa sugerencia y se pone `status: "overdue"`, deja de aparecer en Ahora y en «Compromisos abiertos», porque la lista solo admite `pending`.
- **Evidencia:** con una sesión de prueba en el día 45:

  | Estado en los datos | Enlaces a compromisos en Ahora | Calendario |
  |---|---|---|
  | `pending` (calculado como vencido) | 5 | «Compromisos abiertos (4)» |
  | `overdue` (registrado) | 0 | El bloque no aparece |
- **Pasos:** en una copia, agregar una sesión con un acontecimiento en el día 45, pasar los cuatro compromisos de Ashardalon a `overdue` y abrir `#/now` y `#/chronicle/calendar`.
- **Esperado:** un vencido sin resolver sigue a la vista, esté calculado o registrado. [docs/now.md](../now.md) promete «overdue first».
- **Observado:** desaparece de los dos lugares y el validador queda conforme.
- **Alcance:** hoy no se ve, porque ningún compromiso está en `overdue`. Los cuatro abiertos vencen el día 41.
- **Archivos:** [chronicle-calendar.js:385](../../js/chronicle-calendar.js), `:488`; [chronicle-now.js:188](../../js/chronicle-now.js); [chronicle-calendar-view.js:82](../../js/chronicle-calendar-view.js)
- **Solución:** que `openCommitments` incluya `pending` y `overdue`, con una prueba que compare los dos caminos.

### FUN-03 · «Volver» saltea una ficha cuando se vuelve por un enlace a la ficha anterior
**P3 · Bug confirmado · Navegación · Detalle de cualquier ficha**

- **Descripción:** la página lleva su propia lista de pasos. Si desde la ficha B se toca un enlace a la ficha A, de donde se venía, lo interpreta como «Atrás» y recorta la lista, aunque el navegador haya agregado un paso.
- **Evidencia:** entrar con un enlace directo a un acontecimiento → tocar su misión → en la misión, tocar ese mismo acontecimiento → «Volver» lleva a la lista de la sección y no a la misión. Pasa a 1366 y a 390 px.
- **Pasos:** los mismos, empezando en una pestaña nueva.
- **Esperado:** vuelve a la misión. **Observado:** vuelve a la lista. El botón Atrás del navegador sí funciona.
- **Archivos:** [index.html:2971](../../index.html) (`_routeChanged`)
- **Solución:** reconocer un «Atrás» real por el evento `popstate` o por un número de paso en `history.state`, no por coincidencia de dirección.

### FUN-04 · Se pierde la posición de lectura al pasar de la lista al calendario o al grafo
**P3 · Bug confirmado · Navegación · Crónica ↔ Calendario, Personajes ↔ Grafo**

- **Descripción:** la altura de lectura se guarda por sección, no por vista. La otra vista pisa el valor.
- **Evidencia:** Crónica a 4.000 px → Calendario → Atrás: queda en 3.376 en una prueba y en 15 en otra. Personajes a 1.500 px → Grafo → Atrás: queda en 306.
- **Pasos:** bajar en Crónica, tocar «Calendario», usar Atrás.
- **Esperado:** vuelve a la misma altura, como dice [docs/features.md](../features.md) («with filters and scroll position kept»). **Observado:** otra altura.
- **Archivos:** [index.html:2801](../../index.html), `:3003`
- **Solución:** guardar la posición por sección y vista, y restaurarla también al cambiar de vista.

### FUN-05 · Los arcos muestran un rango de sesiones continuo que no es tal
**P3 · Bug confirmado · Información · Arcos narrativos**

- **Descripción:** la lista escribe «primera–última» aunque haya huecos. Calendario y Combates sí enumeran las sesiones.
- **Evidencia:** «El origen de Sorfon» dice «Sesiones 1–16»; sus momentos son de las sesiones 1, 2, 12, 13 y 16. Los cuatro arcos tienen huecos, y las sesiones 3–7 y 9 ni siquiera tienen registro.
- **Pasos:** abrir `#/arcs` y comparar con «Evolución» dentro de cada arco.
- **Esperado:** «Sesiones 1, 2, 12, 13, 16». **Observado:** un rango que sugiere presencia continua.
- **Archivos:** [chronicle-arcs-view.js:17](../../js/chronicle-arcs-view.js)
- **Solución:** una sola función para escribir sesiones, compartida por las cuatro vistas que hoy tienen la suya (ver ARQ-05 y ARQ-06 en [ARCHITECTURE_REVIEW.md](ARCHITECTURE_REVIEW.md)).

### FUN-06 · El Taller no avisa que un acontecimiento está en uso
**P3 · Bug confirmado · Taller del Cronista**

- **Descripción:** antes de borrar, el Taller lista qué depende del registro, pero no conoce arcos, combates ni compromisos.
- **Evidencia:** en `#/taller/event/s17_13` (momento del arco de Torog) el diálogo dice «…se elimina en el borrador. Desaparecerá de la crónica cuando se publique el cambio», sin nombrar el arco. Lo mismo con `s1_02`. De los 55 acontecimientos que usan esas funciones, en 27 el Taller no lista ninguna dependencia.
- **Pasos:** Taller → ese acontecimiento → opciones avanzadas → «Eliminar acontecimiento».
- **Esperado:** nombra el arco, combate o compromiso. **Observado:** no lo menciona. El problema se detecta después, en la validación, con un mensaje técnico en inglés y sin registro asociado.
- **Archivos:** [chronicle-editor.js:700](../../js/chronicle-editor.js) (`referencesTo`), [chronicle-taller.js:561](../../js/chronicle-taller.js)
- **Solución:** que cada función declare sus referencias al registrarse y que `referencesTo` las recorra.

### FUN-07 · Falta un texto de interfaz en Arcos
**P3 · Bug confirmado · Localización · Buscador de Arcos**

- **Descripción:** al buscar una sesión en Arcos se pide la clave `arcs.field.session`, que no existe en ningún idioma.
- **Evidencia:** aviso en consola `[i18n] missing key "arcs.field.session"`. La etiqueta en pantalla sale bien porque se completa por otro camino.
- **Pasos:** `#/arcs`, buscar «17», mirar la consola.
- **Esperado:** consola limpia. **Observado:** un aviso.
- **Archivos:** [chronicle-arcs-view.js:33](../../js/chronicle-arcs-view.js), `locales/arcs.en.js`, `locales/arcs.es-AR.js`
- **Solución:** agregar la clave o no pedirla para ese campo.

### FUN-08 · La pantalla de error de carga no deja reintentar
**P3 · Mejora · Estados de error · Carga inicial**

- **Descripción:** si falla un archivo obligatorio, la pantalla explica el problema con una indicación para programadores (`npx serve .`) y no ofrece reintentar.
- **Evidencia:** prueba con `data/events.json` respondiendo 500.
- **Pasos:** bloquear `data/events.json` y recargar.
- **Esperado:** un mensaje para quien lee y un botón «Reintentar». **Observado:** solo texto técnico.
- **Archivos:** [index.html](../../index.html) (pantalla de error), `locales/en.js`, `locales/es-AR.js`
- **Solución:** botón «Reintentar»; mostrar la indicación técnica solo en `localhost`.

## 4. Límites

- Se probó solo en Edge. No en Firefox ni Safari.
- No se usó un teléfono físico: los tamaños táctiles se emularon.
- Los formularios del Taller y el editor de mapa se cubrieron con la suite existente (18 pruebas) y con FUN-06; no se rediseñó un recorrido propio.
- Los tres recorridos guiados se completaron a 360 y 1366 px. La suite existente los cubre en seis tamaños más, hasta 768 px. A 1920 px no quedaron verificados de punta a punta.
