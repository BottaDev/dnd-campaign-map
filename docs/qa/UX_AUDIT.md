# Auditoría UX/UI — punto de partida

> 27-12-2026 · Team Lead. Estado auditado: `main` @ `e039161`, idéntico a lo publicado en GitHub Pages.
> Plan que sale de esta auditoría: [UX_IMPLEMENTATION_PLAN.md](../plans/UX_IMPLEMENTATION_PLAN.md).

## 1. En pocas palabras

El 26-12 se publicó un rediseño completo ([informe](UI_UX_FINAL_REPORT.md)). Resolvió tipografías, colores, orden por urgencia, barra inferior y accesibilidad. **Esa base sirve y se conserva.** Lo que no resolvió es lo que ahora pide el encargo: la aplicación todavía se lee más de lo que se mira.

1. **Todas las listas son párrafos cortados.** En el teléfono están cortados los 21 resúmenes de Misiones, los 12 de Sesiones, los 6 de Arcos y los 40 extractos que la Crónica muestra al abrir.
2. **Entran pocas cosas por pantalla.** A 390 px: 3 acontecimientos, 3 misiones o 2 sesiones enteras.
3. **No hay forma de pedir menos texto.** Existe una sola vista por sección.
4. **Los datos se escriben en frases que se repiten.** «Terminó» y «Jugada el» aparecen 12 veces cada una en Sesiones; «sesión», 21 en Misiones.
5. **Un mismo concepto tiene varios íconos, y un mismo ícono, varios conceptos** (§5).

## 2. Cómo se midió

- 17 páginas × 8 anchos (320, 375, 390, 430, 768, 1024, 1440 y 1920 px), con los datos reales de la campaña, en español: 136 cargas en WebKit, el motor de Safari. Después, 19 páginas a 390 y 1440 para contar palabras y tarjetas.
- **Palabras a la vista:** solo las que se dibujan. Las que quedan detrás de un corte no cuentan.
- Contraste, teclado, foco y red lenta no se volvieron a medir: valen los números del [QA del 26-12](UI_UX_QA_REPORT.md) hasta que el QA de esta etapa los repita.
- WebKit de escritorio usa puntero de mouse. El tacto real se prueba en el QA.

## 3. Estado inicial

![Ahora, Crónica, Misiones, Sesiones y Personajes a 390 px](../images/ux-overhaul/antes-telefono.jpg)

![Ahora, Crónica y Misiones a 1440 px](../images/ux-overhaul/antes-escritorio.jpg)

A 390 × 844:

| Página | Palabras en la primera pantalla | Palabras a la vista en toda la página | Textos cortados | Elementos enteros en la primera pantalla | Largo en pantallas |
|---|---|---|---|---|---|
| Ahora | 150 | 305 | 4 | – | 2 |
| Crónica | 117 | 1.078 | 40 de 40 | 3 | 9 |
| Sesiones | 116 | 369 | 12 de 12 | 2 | 2,5 |
| Misiones | 114 | 749 | 21 de 21 | 3 | 4,4 |
| Personajes | 58 | 286 | 0 | 8 | 4 |
| Arcos | 121 | 233 | 6 de 6 | 3 | 1,5 |
| Combates | 86 | 86 | 2 de 2 | 2 | 0,9 |
| Sesión 17 | 201 | 1.938 | 17 | – | 8,6 |
| Resumen de la 17 | 184 | 915 | 23 | – | 4,5 |
| Combate (Elías) | 121 | 665 | 0 | – | 4,5 |
| Arco (Torog) | 142 | 775 | 0 | – | 4,6 |

A 1440 × 900, en la primera pantalla: Ahora 359 palabras, Misiones 370, Sesiones 193, Crónica 170 con 4 tarjetas.

**Lo que ya está bien:** en las 136 cargas no hubo desborde horizontal ni errores de consola.

| Prueba del proyecto | Resultado en esta Mac |
|---|---|
| Validador de datos | 0 advertencias |
| Unitarias | 364 de 366 |
| Navegador (Playwright) | **sin ejecutar**: no hay Node, Edge, Chrome ni Chromium instalados |

Las dos unitarias que fallan tienen una sola causa: `tests/tour.test.js` espera cada paso 400 vueltas de 2 ms, que en Windows duran unos 6 s y en macOS menos de 1. En una copia con más margen pasan las 16 del archivo. Es un defecto de la prueba, no de la aplicación.

Peso de arranque (lo que guarda `sw.js`): 1.944 KB, 770 KB comprimidos.

## 4. Hallazgos

**P1** impide el objetivo del encargo · **P2** molesta o confunde · **P3** detalle.

### P1

| Id | Dónde | Qué pasa |
|---|---|---|
| U-01 | Crónica | Una sola vista: categoría, título y dos renglones cortados. 97 acontecimientos en 9 pantallas |
| U-02 | Misiones | Cada tarjeta suma resumen cortado, plazos en frases, quién la encargó y cuándo se movió. La página carga 3.613 palabras para mostrar 749 |
| U-03 | Sesiones | La tarjeta gasta dos renglones en un fragmento cortado de cómo terminó |
| U-04 | Ahora | Sin resumen numérico: para saber cuántas misiones o arcos hay activos hay que recorrer la página. Los plazos y los compromisos sin fecha compiten arriba |
| U-05 | Ahora, tarjetas del grupo | La clase no figura. Los contadores son frases («5 compromisos · 3 misiones · 1 arco»). Las situaciones de Ereldra y Sorfon se cortan a mitad de una idea |
| U-06 | Compromisos | Los cuatro de Ashardalon son viñetas iguales: no se distinguen sin leerlos |
| U-07 | Toda la aplicación | Íconos cruzados entre conceptos (§5) |

### P2

| Id | Dónde | Qué pasa |
|---|---|---|
| U-08 | Misiones | No se separan las que tienen un plazo registrado. El azul de «en curso» se repite en las 14 tarjetas |
| U-09 | Personajes | 51 fichas con la inicial en un círculo igual: una diosa, un dragón y una facción se ven como una persona. Sin filtros; «Personas» son 33 seguidas |
| U-10 | Combates | Los desenlaces se cuentan en frases («1 murió: Cassandra de Rolo»). La ficha dice «Conocido por la sesión 8» con el libro de la Crónica |
| U-11 | Arcos | «Activo» en los 6 y dos renglones de metadatos por tarjeta |
| U-12 | Teléfono, barra inferior | Personajes está a dos toques, dentro de *Más*. La barra de arriba queda casi vacía |
| U-13 | Teléfono, fichas de sesión y de combate | Quedan enlaces de menos de 44 px: «Misión ›» mide 24 y las fuentes de un combate, 19 |
| U-14 | Fichas de sesión y resumen | 8,6 y 4,5 pantallas, con la lista de hilos completa a la vista |
| U-15 | Toda la aplicación | Frases que un ícono y un dato dicen mejor (§6) |

### P3

| Id | Dónde | Qué pasa |
|---|---|---|
| U-16 | `index.html` | Los cuatro juegos de íconos viven dentro de la página, sin un mapa de qué ícono es de cada concepto |
| U-17 | `tests/tour.test.js` | El límite de espera depende del sistema operativo (§3) |

## 5. Íconos

Hay un juego propio y consistente: 77 dibujos de trazo, 24 × 24, en línea y sin dependencias. **No hace falta Lucide.** El problema es la asignación:

| Concepto | Hoy | Conflicto |
|---|---|---|
| Combate | espadas en el acontecimiento, escudo en la sección y sus fichas | dos íconos |
| Compromiso | reloj de arena en Ahora, calendario en Misiones, fichas y buscador | dos íconos |
| Sesión | calendario en la barra y las fichas, libro en Combates | dos íconos |
| Calendario | casi el mismo dibujo que Sesión, uno al lado del otro | se confunden |
| Libro abierto | Crónica, «Cronología», sesiones en Combates | tres conceptos |
| Bifurcación | «resultado ambiguo» | el encargo la pide para Decisión |
| Vencimiento, objeto, descanso | sin ícono propio, o una fogata | faltan |

## 6. Textos que se pueden acortar

| Hoy | Dónde | Propuesta |
|---|---|---|
| Novedad: sesión 17 | Ahora, 7 veces o más | ícono de sesión + S17 |
| última vez en la sesión 16 · novedades en la última sesión, la 17 | Misiones, todas | ícono + S16 |
| Encargada por Bahamut | Misiones, 12 | a la ficha y a la vista detallada |
| Jugada el 10 dic 2026 | Sesiones, 12 | ícono + 10 dic 2026 |
| 17 acontecimientos | Sesiones, 12 | ícono + 17 |
| Terminó · … | Sesiones, 12 | a la vista detallada |
| Sin plazo conocido | Ahora, Misiones, fichas | ícono + Sin plazo |
| Plazo: ≈ Día 41 · Vence alrededor del día siguiente; la hora no está registrada | Ahora, Misiones, fichas | ícono + ≈ Día 41 · hora no registrada; la frase entera, en la ficha del compromiso |
| Actualizado en la sesión 17 | Arcos, 6 | ícono + S17 |
| 2 cayeron en cautiverio, 1 escapó | Ahora | ícono + 2 cautivos · ícono + 1 escapó |
| Registro de la sesión 17 · Como los deja el registro de la sesión 17 | Ahora | ícono + Sesión 17, una vez |

**Se quedan como están**, porque cambian lo que se entiende: «≈», «(?)», «No consta quién responde», «por separado», «a más tardar el Día 32» y «sospechado».

## 7. Lo que los datos no permiten afirmar

| Pedido | Qué hay registrado | Consecuencia |
|---|---|---|
| Tipo de objetivo de un compromiso (corazón, gema…) | Nada: solo título y resumen | Hace falta un campo nuevo, elegido a mano. Decisión del DM |
| Condiciones mecánicas de los personajes | Los «efectos activos» mezclan ficción y reglas sin distinguirlos. Solo el último descanso largo tiene campo propio | No se clasifican. El descanso se muestra aparte |
| Resumen breve de la situación | Una frase larga del registro | Se corta en el primer punto, punto y coma o dos puntos. Nunca se reescribe |
| Estado de un personaje | Solo cómo salió de un combate registrado | El filtro dice eso y nada más |
| Prioridad de una misión | Nada | «Con plazo» significa que un compromiso suyo tiene fecha registrada |
| Relación con el grupo | 19 de los 51 tienen un vínculo registrado con un integrante | El filtro no opina sobre los otros 32 |
| Retratos de PNJ | Ninguno. Hay íconos propios de los 4 integrantes y del grupo | Símbolo por categoría |

## 8. Riesgos de regresión

- **Los recorridos guiados** señalan elementos concretos: `.cc-evlist .cc-card`, `.cc-scard`, `.cc-statusbar` y Buscar en la barra inferior.
- **Las pruebas** nombran las tarjetas de las tres listas en 65 líneas.
- **La búsqueda de la Crónica** muestra el extracto de lo que encuentra: la vista compacta no puede dejar un resultado sin explicación.
- **`index.html`** reúne Crónica, Sesiones, Misiones y Personajes en un solo archivo de 3.455 líneas: es el punto de choque entre agentes.
- **Una pestaña de la barra inferior** cambia un hábito que se fijó hace un día.
