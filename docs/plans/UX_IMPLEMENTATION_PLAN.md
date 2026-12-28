# Plan de implementación UX/UI

> 27-12-2026 · Team Lead. Punto de partida: `main` @ `e039161`. **aprobado por el DM el 27-12-2026, con las cinco recomendaciones (D1–D5).**
> Se apoya en [UX_AUDIT.md](../qa/UX_AUDIT.md) (hallazgos `U-`).

## 1. Enfoque

El rediseño «Grimorio» se conserva entero: tema oscuro, cuero, papel, dorado, cinta roja, sellos y las dos tipografías. Este plan agrega lo que le falta: **una capa de lectura rápida.**

1. **Cada dato, un ícono y un valor.** Las frases que se repiten pasan a «ícono + dato»; la frase entera queda para el lector de pantalla y para la ficha.
2. **Dos densidades en todas las listas.** Compacta (nivel 1) y Detallada (nivel 2). La ficha es el nivel 3 y ya existe: no se agregan ventanas nuevas.
3. **Un concepto, un ícono**, desde un solo archivo.

![Boceto a 390 px: Ahora, Crónica compacta y Misiones compactas](../images/ux-overhaul/propuesta-telefono.jpg)

*Boceto con datos reales. Muestra la dirección, no el acabado.*

## 2. Decisiones que necesitan tu aprobación

| | Decisión | Recomiendo | Alternativa |
|---|---|---|---|
| **D1** | Barra inferior del teléfono | Ahora · Crónica · Misiones · **Personajes** · Más, como pide el encargo. Buscar pasa arriba a la derecha, en las secciones y en las fichas | Dejar Buscar abajo, al alcance del pulgar, y Personajes en *Más* |
| **D2** | Vista con la que se abre por primera vez | **Compacta**. La elección se guarda y vale para todas las listas | Detallada, como hoy |
| **D3** | Íconos de los compromisos | Un campo opcional `icon` en `data/commitments.json`, de una lista cerrada (`heart`, `gem`, `page`, `castle`, `forge`, `axe`). Es solo presentación: ningún texto, fecha ni vínculo cambia. Sin el campo, reloj de arena | No tocar `data/`: todos con reloj de arena |
| **D4** | Íconos que cambian | Los de la tabla de §4. El más visible: Crónica deja el libro abierto, que pasa a Arcos, como pide el encargo | Que Crónica conserve el libro y Arcos el suyo |
| **D5** | Herramientas y ramas | Instalar lo necesario para el QA (§8) y trabajar en una rama local `ux-visual`, con un commit por etapa. Nada se sube ni llega a `main` sin tu visto bueno | – |

## 3. Cambios por sección

**Ahora** (U-04, U-05, U-06)
- Encabezado: día, fecha y sesión hasta la que está al día.
- Franja de cuatro contadores: Compromisos, Misiones, Arcos y Lugares. El primero baja a su bloque; los otros abren Misiones en curso, Arcos activos y el mapa.
- Orden: con plazo → Bund Der Vier → Para recordar, con el último descanso largo → Última sesión → sin plazo → misiones → arcos → secuelas. Las cuatro últimas se pliegan; lo que tiene plazo, nunca.
- Tarjeta de integrante: retrato, nombre, clase, lugar, situación y contadores con ícono. El lugar pasa del encabezado a la tarjeta y conserva «por separado».
- La situación se corta en el primer punto, punto y coma o dos puntos del registro, sin reescribirlo. Completa, al abrir la tarjeta.

**Crónica** (U-01)
- Un selector: **Compacta · Detallada · Calendario**.
- Compacta: ícono del tipo, título y retratos de quienes participan. Detallada: la tarjeta actual más lugar y retratos.
- Con una búsqueda activa, la fila compacta agrega el renglón con las palabras encontradas.
- Búsqueda, filtros, agrupación, orden y calendario no cambian.

**Sesiones** (U-03): número, título y tres datos con ícono (fecha jugada, día, acontecimientos). El final de la sesión, en Detallada. Siguen la última destacada y los tramos sin crónica.

**Misiones** (U-02, U-08): título, de quién es y datos con ícono (plazo, compromisos, última sesión). Las que tienen un plazo registrado van primero, bajo «Con plazo». El resumen y quién la encargó, en Detallada.

**Personajes** (U-09): grupo con clase; deidades, criaturas y facciones con símbolo y marco propios; las personas conservan su inicial. Filtros por tipo, vínculo registrado con el grupo, desenlace en combate y situación actual (aparece en la última sesión o en un compromiso abierto). El grafo no cambia.

**Arcos y Combates** (U-10, U-11): mismas densidades. Resultado, bandos y desenlaces con ícono y número; cada desenlace sigue enlazado al acontecimiento que lo respalda. Las secuelas se agrupan por desenlace.

**Fichas** (U-13, U-14): en sesiones y resúmenes, los hilos se abren uno por uno. Datos con ícono y enlaces de 44 px.

**Teléfono** (U-12): D1, filtros en hoja también en Misiones y Personajes, títulos largos sin cortar datos.

## 4. Íconos

Se reutilizan los dibujos propios; los nuevos se hacen en el mismo trazo. Sin dependencias.

| Concepto | Hoy | Pasa a |
|---|---|---|
| Combate (sección, fichas, acontecimiento) | escudo y espadas | espadas |
| Compromiso | calendario y reloj de arena | reloj de arena |
| Vencimiento | – | calendario con reloj |
| Arco narrativo | curva | libro abierto |
| Crónica | libro abierto | línea de tiempo |
| Sesión | calendario y libro | libro cerrado con cinta |
| Calendario | calendario | igual, ya sin doble |
| Revelación | destello | pergamino |
| Decisión | balanza | bifurcación |
| Resultado ambiguo | bifurcación | signo de pregunta |
| Descanso | fogata | luna |
| Sueño | luna y estrella | luna con nube |
| Viaje | poste indicador | camino |
| Cautiverio | rejas | candado |
| Escape | puerta | huellas |
| Objeto importante | – | gema |

Sin cambios: conversación, visión, descubrimiento, misión, ubicación, muerte, completado y relaciones.

## 5. Colores

Los siete significados pedidos se definen como nombres sobre colores que ya existen y ya pasaron contraste: peligro, urgencia, bien, información, magia, relato y desconocido.

**Una excepción:** el dorado hoy quiere decir «se pulsa» o «es lo actual». Si además marcara lo importante, volvería a no distinguir nada, que fue el hallazgo A-07 de la auditoría anterior. Lo narrativo usa el dorado pálido de los medallones.

## 6. Piezas compartidas

| Pieza | Qué es | Dónde |
|---|---|---|
| `js/chronicle-icons.js` (nuevo) | Los dibujos y el mapa concepto → ícono. Datos puros, probados | lo leen `index.html` y las vistas |
| Dato con ícono | ícono + valor + frase completa accesible | `ui.fact()`, `css/base.css` |
| Selector de densidad | Compacta / Detallada; guarda `view` en `chronicle-prefs` | `ui.density()`, `normalizePrefs` |
| Fila compacta y retratos apilados | la base de todas las listas compactas | `css/base.css` |
| Primera frase, clase | cortes literales de textos registrados | `js/chronicle-model.js` |

## 7. Etapas, agentes y archivos

| Etapa | Quién | Archivos | Depende de |
|---|---|---|---|
| 1 Fundaciones | Agent 1 · Design System | `js/chronicle-icons.js`, `css/tokens.css`, `css/base.css`, `js/chronicle-model.js`, facade de `index.html`, `sw.js`, `DESIGN_SYSTEM.md` | aprobación |
| Revisión y congelado de piezas | Team Lead | – | 1 |
| 2a Arcos y Combates | Agent 1 | vistas, estilos, textos y pruebas de `arcs` y `battles` | 1 |
| 2b Ahora, compromisos, Personajes | Agent 2 · Dashboard | `now`, `calendar`, `data/commitments.json` (solo `icon`); en `index.html`, `_buildPeople` y su plantilla | 1 |
| 2c Crónica, Sesiones, Misiones y sus fichas | Agent 3 · Chronicle | `css/sections.css`, `css/entry.css`; en `index.html`, `_buildChronicle` a `_buildQuests` y sus plantillas | 1 |
| 3 Teléfono y accesibilidad | Agent 4 · Mobile | barras, hojas, `css/overlays.css`, `css/map.css`, `js/chronicle-tour.js` | 2a, 2b, 2c unidas |
| 4 Integración | Team Lead | revisión del diff completo | 3 |
| 5 QA independiente | Agent 5 · QA | solo pruebas e informes | 4 |
| 6 Correcciones y segundo QA | quien implementó; Agent 5 repite | – | 5 |

- 2a, 2b y 2c van en paralelo, cada una en su propia copia de trabajo. `index.html` se reparte por función y el Team Lead une las partes.
- `locales/es-AR.js` y `locales/en.js`: cada agente toca solo las claves de su sección. Lo compartido lo agrega Agent 1 en la etapa 1.
- Nadie toca `support.js`, `vendor/`, `tests/fixtures/` ni, salvo D3, `data/`.
- Una prueba existente se cambia solo si este plan decide el cambio que la rompe, y se anota cuál y por qué. Se corrige además el límite de espera de `tour.test.js`.

## 8. QA

Hoy esta Mac no tiene con qué correr las pruebas de navegador. Con tu aprobación se descargan:

| Qué | De dónde | Tamaño |
|---|---|---|
| Node 26.15.0 y sus 18 dependencias | Homebrew | 21 MB + dependencias |
| `playwright-core` 1.52.0, ya declarado en `package.json` | npm | 8 MB |
| Chromium para Playwright 1.52 | cdn.playwright.dev | 132 MB |

Con eso: validador, unitarias y las tres suites de navegador; los 8 anchos en Chromium y WebKit; tacto real en Safari del simulador de iPhone; teclado, contraste, nombres accesibles, peso y red lenta. La integridad se comprueba comparando `data/` byte a byte y los textos y enlaces de cada ficha antes y después.

## 9. Criterios de aceptación

| Qué, a 390 × 844 salvo aclaración | Hoy | Meta |
|---|---|---|
| Crónica compacta: acontecimientos enteros en la primera pantalla | 3 | 10 o más |
| Crónica compacta: largo | 9 pantallas | 4 o menos |
| Misiones: tarjetas enteras · palabras en la página | 3 · 749 | 6 o más · 220 o menos |
| Sesiones: tarjetas enteras · palabras en la página | 2 · 369 | 6 o más · 150 o menos |
| Ahora: palabras en la página | 305 | 230 o menos |
| Ahora a 1440 × 900: palabras en la primera pantalla | 359 | 260 o menos |
| Textos cortados en vista compacta | todos | 0 |
| Controles de menos de 44 px, salvo enlaces dentro de una oración | 27 en la sesión 17 | 0 |
| Conceptos con más de un ícono, o íconos con más de un concepto | 7 | 0, con prueba automática |
| Desborde horizontal · errores de consola | 0 · 0 | 0 · 0 |
| Textos y enlaces perdidos en las fichas | – | 0 |
| Peso de arranque comprimido | 770 KB | 5 % más como máximo |

También: cada frase acortada conserva su versión completa accesible, en los dos idiomas; «≈», «(?)» y «No consta…» siguen a la vista; todas las direcciones actuales siguen funcionando.

## 10. Riesgos

| Riesgo | Cómo se controla |
|---|---|
| Cambiar íconos conocidos desorienta | Siempre con su nombre al lado en la navegación; glosario y recorridos se actualizan en el mismo cambio |
| Solo con íconos no se entiende | Ningún dato queda sin nombre accesible; en la vista detallada, con palabras |
| La vista compacta esconde algo | Todo sigue a un toque; el QA compara textos y enlaces |
| Choques en `index.html` | Reparto por función y una sola persona que une |

**Fuera de alcance:** formularios del Taller, contenido nuevo de campaña, retratos de PNJ y reescribir lo que ya funciona.

## 11. Entregables

Este plan y la auditoría, y al terminar `docs/qa/UX_CHANGELOG.md`, `docs/qa/QA_UX_REPORT.md` y `docs/qa/QA_TEST_CASES.md`, con capturas de antes y después. Se actualizan `DESIGN_SYSTEM.md`, `features.md`, `data-model.md`, `now.md` y `CLAUDE.md` donde corresponda.
