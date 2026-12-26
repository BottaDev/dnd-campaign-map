# Plan del rediseño UI/UX

> 24-12-2026. Punto de partida: `main` @ `08e5a0f`. Autor: Team Lead.
> Se apoya en [UI_UX_AUDIT.md](../qa/UI_UX_AUDIT.md) (hallazgos `A-`, criterios `AC-`), [MOBILE_UX_REPORT.md](../qa/MOBILE_UX_REPORT.md) (`M-`, `MC-`) y [QA_TEST_PLAN.md](../qa/QA_TEST_PLAN.md) (línea base y pruebas).
> Mientras se trabajó, todo quedó en el árbol de trabajo: sin commits, ramas, subidas ni publicación.

## 1. Qué hay que resolver

Ninguna auditoría encontró algo que bloquee. Los problemas que se repiten son cinco:

1. **Lo útil empieza tarde.** Un encabezado de 135 px y hasta seis franjas de controles. A 1366×768 la Crónica muestra una tarjeta y el calendario, ningún día.
2. **Lo vigente se pierde.** El único plazo registrado está en gris de 13 px, la última sesión queda a 10 pantallas en la Crónica y los compromisos de cada personaje, a 7 o más en su ficha.
3. **Todo se ve igual.** El dorado marca enlaces, títulos, etiquetas y estados. Las misiones no dicen de quién son. Una victoria se ve apagada.
4. **Un solo ancho.** 840 px para todo: sobra pantalla y no entran cuatro tarjetas.
5. **El teléfono acostado y la tableta** reciben medidas de escritorio, y abrir el mapa descarga 15 MB.

## 2. Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Familias (DL-1) | **Dos, como pide el encargo**: Cormorant Garamond y Source Sans 3. Se retiran Crimson Pro y Cormorant SC | El pedido es explícito y baja el peso de las fuentes. El tono de códice queda en los títulos, la inicial iluminada y las citas breves |
| Títulos de tarjetas narrativas | Cormorant 700 a unos 21 px si la comparación lo confirma; nombres y filas de datos, Source Sans 600 | Cormorant tiene la letra baja: a 21 px se ve como Source Sans a 17. Nunca en prosa ni por debajo de 21 px |
| «En curso» (DL-2) | Deja de ser dorado; sin insignia cuando el título del bloque ya lo dice | El dorado queda para lo que se pulsa y lo activo |
| Colores de la tabla | Se adoptan como base. Se aclara Peligro y se lleva Aviso al naranja | Peligro no llega a 4,5:1 sobre superficie elevada; Aviso casi no se distingue del dorado |
| Día con varias sesiones (DL-3) | Se divide por sesión. En «Recientes primero», la última sesión va primero y abierta. Dentro de cada sesión, el orden registrado no cambia | Hoy «lo más reciente» muestra la sesión 12 antes que la 17 |
| Accesos rápidos de la Crónica (DL-4) | Se reducen a un enlace al Resumen | Repiten el buscador y la ayuda de la barra. Se ajustan juntos la bienvenida, los recorridos y sus pruebas |
| Sesiones (DL-5, DL-6) | Se mantiene el orden inicial y se destaca la última arriba. La tarjeta dice cómo terminó | Sirve más para retomar la partida |
| Ahora: «urgente» | Significa «tiene un plazo registrado» | Los datos no guardan prioridades y no se inventan |
| Barra inferior (DM-1) | Se mejora la que existe: Ahora · Crónica · **Buscar** · Misiones · Más. Sesiones pasa a Más; «Más» conserva siempre su nombre | Buscar queda al alcance del pulgar. No se suma una segunda navegación |
| Barra en fichas, teléfonos (DM-2, DM-3) | Una sola barra arriba, solo con acciones (Volver, Guardar). El tipo de ficha va una vez, sobre el título, en todos los anchos. ES/EN pasa a Más en teléfonos | Libera unos 54 px, y el tipo deja de cortarse o esconderse |
| Filas de controles (AC-50) | Hasta dos antes del contenido, también en el calendario; los integrantes del grupo siguen ahí | En el calendario lo resuelve la etapa mobile |
| Atrás (DM-4) | Cierra hojas, paneles y tarjetas antes de salir de la sección | Es lo que ya hacen el buscador y la ayuda |
| Mapa grande (DM-5) | En pantallas táctiles se pide recién al acercar | Hoy son 15 MB sin tocar nada |
| Hoja de estilos | Sale de `index.html` a archivos en `css/` | Sistema de diseño en un solo lugar, un dueño por archivo y estilos en caché. Primero se mueve sin cambiar un píxel, después se rediseña |

## 3. Etapas y dependencias

| Tarea | Responsable | Depende de | Resultado |
|---|---|---|---|
| T1 Auditoría UI/UX | `ux-auditor` | — | `UI_UX_AUDIT.md` |
| T2 Auditoría mobile | `mobile-ux` | — | `MOBILE_UX_REPORT.md`, parte 1 |
| T3 Línea base y plan de pruebas | `qa` | — | `QA_TEST_PLAN.md` |
| T4 Este plan | Team Lead | T1 T2 T3 | — |
| T5 Mover los estilos a `css/` sin cambio visual | `design-system` | T4 | Comparación de píxeles igual a cero |
| T6 Tokens, tipografía, componentes, estados | `design-system` | T5 | `DESIGN_SYSTEM.md` |
| T7 Diseño de Ahora | `dashboard` | T4 | Prototipo fuera del repositorio; `questRole` disponible para otras secciones |
| T8 Diseño del resto | `app-ui` | T4 | Prototipos fuera del repositorio |
| T9 Aprobación del sistema de diseño | Team Lead | T6 | Congela tokens y componentes |
| T10 Ahora | `dashboard` | T7 T9 | Sección, pruebas y `now.md` |
| T11 Secciones, fichas, mapa, buscador, recorridos | `app-ui` | T8 T9 | Secciones y pruebas |
| T12 Optimización mobile | `mobile-ux` | T10 T11 | Parte 2 de su informe |
| T13 Integración y arquitectura | Team Lead y `design-system` | T12 | Revisión del diff completo |
| T14 QA integral | `qa` | T13 | `UI_UX_QA_REPORT.md` |
| T15 Correcciones y regresión | quien implementó; `qa` repite | T14 | Sin defectos Critical ni High |
| T16 Informe final | Team Lead | T15 | `UI_UX_FINAL_REPORT.md` |

## 4. Quién toca cada archivo

Un archivo tiene un solo dueño por etapa. Quien necesite un cambio ajeno se lo pide al dueño.

| Archivos | Etapa 2 | Etapa 3 | Etapa 4 |
|---|---|---|---|
| `css/tokens.css`, `css/base.css` | `design-system` | `design-system` | `design-system`; las reglas táctiles y de ventana baja, `mobile-ux` |
| Estilos por zona (`css/sections.css`, `css/entry.css`, `css/map.css`, `css/overlays.css`, `css/taller.css`) | `design-system` | `app-ui` | `mobile-ux` |
| `index.html` | `design-system` | `app-ui` | `mobile-ux` |
| `js/chronicle-now*.js`, `css/now.css`, `locales/now.*`, sus pruebas, `docs/now.md` | `dashboard` (solo `js/chronicle-now.js` y su prueba) | `dashboard` | `mobile-ux` |
| Calendario, arcos, combates y grafo (vistas, estilos, textos, pruebas, documentos) | `design-system` (solo colores y estados) | `app-ui` | `mobile-ux` |
| `js/chronicle-tour.js`, `js/chronicle-model.js`, `locales/en.js`, `locales/es-AR.js`, `tests/browser/smoke.mjs` | — | `app-ui` | `mobile-ux` |
| `sw.js`, `tests/design.test.js`, `docs/DESIGN_SYSTEM.md` | `design-system` | `design-system` | `design-system` |
| `CLAUDE.md`, `README*`, `docs/architecture.md`, este plan | Team Lead | Team Lead | Team Lead |
| `data/`, `tests/fixtures/`, `support.js`, `vendor/` | nadie | nadie | nadie |

`DESIGN_SYSTEM.md` reemplaza a `design-system.md`: habrá un solo documento del sistema visual, y se actualizan los enlaces.

## 5. Criterios de aceptación

Son los `AC-` y `MC-` de las auditorías, con estas precisiones:

- **AC-04 y AC-09:** texto de 13 px o más; tarjetas hasta 80 caracteres por renglón y prosa hasta 70.
- **Anchos** (contenido de la página): Ahora y Personajes 1160 px; Misiones 1060; Crónica 900; lectura 800, con la prosa limitada. El resto lo define `app-ui` dentro de esos valores.
- **AC-26 y AC-60:** todo enlace y toda ruta de hoy siguen existiendo; `data/` no cambia.
- **Pruebas existentes:** una prueba se actualiza solo si el cambio que la rompe está decidido en este plan, y se anota cuál y por qué. No se borra ni se afloja ninguna para que pase.
- **Desborde:** `document.scrollWidth` no lo detecta en esta aplicación. Se mide contra `.cc-main` y `.cc-detail`.

## 6. Prioridades

1. **P1:** A-01 a A-14, M-01 a M-04.
2. **P2:** A-15 a A-28, M-05 a M-15 y M-23.
3. **P3:** A-29 a A-31, M-16 a M-22, cuando el archivo ya esté abierto por otro cambio.

Fuera de alcance: rediseñar los formularios del Taller (hereda el sistema visual), escribir contenido de campaña y agregar dependencias.

## 7. Riesgos

| Riesgo | Cómo se controla |
|---|---|
| Al sacar los estilos de `index.html` cambia el orden de la cascada | T5 se valida con capturas idénticas antes de rediseñar |
| Sin Crimson Pro la aplicación pierde carácter | Comparación lado a lado antes de aprobar T6 |
| Plegar contenido lo esconde | AC-26, y `qa` compara los textos y enlaces de cada ficha antes y después |
| Los cambios de historial del navegador rompen Atrás | Pruebas propias para cada hoja y panel |
| Se rompen los recorridos guiados | Se actualizan en el mismo cambio que mueve su botón |
| Las pruebas se ajustan al código en vez de al revés | `qa` revisa el diff de las pruebas de forma independiente |

## 8. Línea base

Medida por `qa` sobre `08e5a0f`; el detalle y los scripts están en [QA_TEST_PLAN.md](../qa/QA_TEST_PLAN.md).

| Qué | Antes |
|---|---|
| Validador | 0 advertencias |
| Pruebas unitarias | 346 de 346 |
| Pruebas de navegador | 227 de 227 (dos corridas) |
| Rutas × idiomas | 321 × 2: 0 errores de consola, enlaces o imágenes rotos |
| Desborde lateral | 0 en 6.420 pantallas |
| Textos bajo 4,5:1 | 7 de 7.655, todos contadores del mapa |
| Textos de menos de 13 px · tamaños distintos | 866 · 38 |
| Contenido principal visible (LCP), teléfono simulado | Ahora 6,1 s · Crónica 6,1 · Acontecimiento 6,4 · Mapa 9,9 |
| Peso de la primera visita | Ahora 1.000 KB · Crónica 982 · Acontecimiento 1.800 · Mapa 1.672 más 15 MB del mapa grande |

Los tiempos solo se comparan cargando las dos versiones de forma alternada, en la misma corrida.

**Defectos previos y quién los corrige:** B-01 (High) y B-05, B-09, B-11 → `mobile-ux` · B-02, B-07, B-10 → `design-system` · B-03, B-04, B-06, B-08 → `app-ui`.
