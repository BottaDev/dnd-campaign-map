# QA de la revisión visual

> Etapa 5 · QA independiente, sin participación en el desarrollo. **Primera ronda**, 27-12-2026, sobre `c0c00b1`, comparado con lo publicado (`e039161`).
> Casos: [QA_TEST_CASES.md](QA_TEST_CASES.md). Metas: [plan, §9](../plans/UX_IMPLEMENTATION_PLAN.md#9-criterios-de-aceptación).

## 1. Resumen

**La base está bien, pero faltan correcciones antes de publicar.** No hay fallas bloqueantes: los datos están intactos, no se perdió ningún enlace y todas las direcciones siguen funcionando. Hay 2 hallazgos altos, 6 medios y 6 bajos.

Lo que hay que resolver primero:

1. **La ficha de un personaje ubica en un lugar a gente que solo fue nombrada ahí** (QA-01). Strahd figura con «Última escena: Templo de Sarenrae».
2. **«14 Misiones» y «6 Arcos», en Ahora, pueden abrir otra cosa** (QA-02), porque respetan el filtro o la búsqueda que quedó puesta.
3. **Ahora supera las 230 palabras de la meta** (QA-07): tiene 246 en español y 233 en inglés.

De las 12 metas del plan se cumplen 9. No se cumplen las palabras de Ahora, un ícono por concepto y los textos de las fichas.

## 2. Entorno

- macOS, Chromium 136 con Playwright 1.52. Además, 15 pantallas en WebKit, el motor de Safari.
- 320, 375, 390, 430, 768, 1024, 1440 y 1920 px, y 844 × 390. Español e inglés, vista compacta y detallada, mouse y tacto simulado.
- La versión original y la nueva se sirvieron en paralelo y se midieron con los mismos scripts.
- **Palabras:** las que se dibujan, sin lo plegado ni los textos para lectores de pantalla.

## 3. Hallazgos

| Id | Severidad | Qué | Responsable sugerido |
|---|---|---|---|
| QA-01 | **Alta** | «Última escena» da un lugar a quien solo fue mencionado | Agent 2 |
| QA-02 | **Alta** | Los contadores de Misiones y Arcos abren listas filtradas | Agent 2 |
| QA-03 | Media | «Lugares» cambia con los filtros de la Crónica y Ahora no lo dice | Agent 2 |
| QA-04 | Media | El mismo ícono da números distintos en Ahora y en la ficha | Agent 2 |
| QA-05 | Media | Botones con solo un ícono en teléfono y tableta | Agent 4 |
| QA-06 | Media | Textos que desaparecieron de las fichas | Agents 1 y 2 |
| QA-07 | Media | Ahora supera el límite de palabras | Agent 2 |
| QA-08 | Media | Un ícono con dos significados | Agents 1 y 3 |
| QA-09 | Baja | En la ficha de un combate, los nombres quedan en una columna muy angosta | Agent 1 |
| QA-10 | Baja | «Crónica» queda casi pegado a «Resumen» entre 380 y 388 px | Agent 3 |
| QA-11 | Baja | «En la última sesión (17) (19)» | Agent 2 |
| QA-12 | Baja | Filtrar misiones por persona lleva un toque más que antes | Agent 3 |
| QA-13 | Baja | Dos pestañas pueden pisarse la vista elegida | Agent 1 |
| QA-14 | Baja | Una palabra muy larga desborda Ahora a 320 px | Agent 2 |

![Misiones filtrada desde Ahora, Ahora sin «Lugares» y la ficha de Strahd](../images/ux-overhaul/qa-ronda1-telefono.jpg)

*A 390 px. Izquierda, QA-02: «14 Misiones» abre 7 completadas. Centro, QA-03: con un filtro sin resultados desaparece «Lugares». Derecha, QA-01: la última escena de Strahd.*

### Altas

**QA-01 · «Última escena» da un lugar a quien solo fue mencionado.**
- **Pasos:** abrir `#/characters/character/strahd`.
- **Se ve:** «Última escena: Barovia no figura en ningún mapa · Templo de Sarenrae · Sesión 13».
- **Se espera:** que no se afirme que estuvo ahí. En ese acontecimiento, Percy dice que nunca oyó hablar de Strahd.
- **Por qué pasa:** se usa el último acontecimiento de `npcIds`, que reúne a todos los nombrados, presentes o no (`index.html`, línea 3263).
- **Alcance:** el bloque aparece en unas 44 fichas y es un texto nuevo. Casos comprobados: Strahd, Sylas Briarwood, Haftifaflmorhen, Ashardalon, Baba Yaga, la Reina Cuervo, Torog, Percy, Ripley, Zerxus, Dargan, Elira y Sarenrae.
- **Sugerencia:** llamarlo «Última mención» y quitar el lugar, salvo para los miembros del grupo.

**QA-02 · Los contadores de Misiones y Arcos abren listas filtradas.**
- **Pasos:** en Misiones, elegir «Completada»; volver a Ahora; tocar «14 Misiones».
- **Se ve:** 7 misiones completadas. Con «briarwood» escrito en Arcos, «6 Arcos» abre 1.
- **Se espera:** las 14 en curso y los 6 activos, como promete el contador. `docs/features.md` dice que cada contador lleva a lo que cuenta.
- **Atenuante:** la lista avisa del filtro («7 de 21 misiones · Completada · Borrar filtros»).

### Medias

**QA-03 · «Lugares» cambia con los filtros de la Crónica.** El número sigue al mapa a propósito y coincide con sus marcadores. Pero Ahora no avisa que está filtrado: con «Elías» en la búsqueda de la Crónica dice 3, y sin resultados el contador desaparece. Además, cuenta puntos del mapa (16), mientras que la sección Lugares dice 33. Sugerencia: contar siempre sin filtros, o avisar que hay uno puesto.

**QA-04 · El mismo ícono da números distintos.** En Ahora y en Personajes, Ereldra tiene 5 compromisos, 3 misiones y 1 arco. En su ficha, con los mismos íconos: 7, 18 y 6. Los primeros cuentan lo que es suyo; los segundos, todo lo que la nombra, incluso lo cumplido. Pasa lo mismo con el resto del grupo. Sugerencia: decir en la ficha qué se cuenta («la nombran 18»).

**QA-05 · Botones con solo un ícono en pantallas táctiles.** En el teléfono, Compacta, Detallada, Calendario, Grafo y Filtros no muestran ninguna palabra, y «Íconos y colores» tampoco los explica. Entre 720 y 860 px, en español, el resumen de la Crónica es solo «, aunque sobra lugar; a 768 px, la misma vista tiene palabras en Misiones y no en Crónica ni en Personajes. La versión original ya usaba íconos solos para cambiar de vista; ahora hay más. Los nombres accesibles están bien.

**QA-06 · Textos que desaparecieron de las fichas.** Se compararon 243 fichas. No se perdió ningún enlace, pero estos textos ya no están, ni siquiera para un lector de pantalla:
- el tipo de arco, «Individual» o «Mundo», en las filas de arcos de personajes, lugares y misiones;
- el estado «Pendiente» en las filas de compromisos de personajes, acontecimientos y misiones;
- «Responsable» en el compromiso del hacha, que conserva «No consta quién responde».

En vista compacta, las fichas de sesión y de resumen muestran solo los títulos de los acontecimientos. Los textos vuelven con «Detallada», y así está documentado.

**QA-07 · Ahora supera el límite de palabras.** 246 en español y 233 en inglés; la meta es 230. Antes eran 306.

**QA-08 · Un ícono con dos significados.** La hoja (`page`) es la página 666 en los compromisos y la cantidad de notas en los hilos de una sesión (`index.html`, línea 3182). Conviene revisar también la mira (`target`), que hoy es «ver en el mapa», «centrar» y «Objetivos».

### Bajas

- **QA-09.** A 1024 px, la columna de nombres de un combate mide 88 px: «Cassandra de Rolo — "La vigilia por Cassandra"» ocupa cuatro renglones y «Haftifaflmorhen» toca el borde. Se acomoda desde unos 1180 px.
- **QA-10.** Entre el título y el botón quedan 9 px en español y 5 en inglés a 380 px, y 13 y 9 a 384, un ancho común en Android. A 376 px hay unos 40.
- **QA-11.** El filtro de Personajes muestra dos números entre paréntesis: la sesión y la cantidad.
- **QA-12.** Para ver las misiones de Mortis en el teléfono hacen falta 4 toques; antes, 3.
- **QA-13.** La vista elegida en una pestaña no llega a la otra. Si en la segunda se toca la opción ya marcada, no se guarda, y al recargar gana la primera.
- **QA-14.** Con una palabra de 36 letras en un compromiso, Ahora desborda 22 px. No pasa con los datos actuales.

![Resumen sin palabra a 768 px y ficha de combate a 1024 px](../images/ux-overhaul/qa-ronda1-tableta.jpg)

*QA-05 a 768 px y QA-09 a 1024 px.*

### Documentación

`docs/features.md` ya no coincide en dos puntos: dice que el resumen es una línea debajo del título (es un botón al lado) y que cada contador lleva a lo que cuenta (QA-02).

## 4. Criterios de aceptación

Medidos con scripts propios, a 390 × 844 salvo aclaración, con la definición de palabras de la auditoría. Un solo número vale para los dos idiomas.

| Qué | Antes | Meta | Ahora | Resultado |
|---|---|---|---|---|
| Crónica compacta: acontecimientos enteros en la primera pantalla | 3 | 10 o más | 10 | Cumple |
| Crónica compacta: largo | 8,8 pantallas | 4 o menos | 3,7 | Cumple |
| Misiones: tarjetas enteras · palabras | 3 · 752 | 6 o más · 220 o menos | 8 · 152 (en: 137) | Cumple |
| Sesiones: tarjetas enteras · palabras | 3 · 371 | 6 o más · 150 o menos | 8 · 149 (en: 147) | Cumple, por una palabra |
| Ahora: palabras en la página | 306 | 230 o menos | 246 (en: 233) | **No cumple** |
| Ahora a 1440 × 900: palabras en la primera pantalla | 360 | 260 o menos | 253 (en: 239) | Cumple |
| Textos cortados en vista compacta | todos | 0 | 0 | Cumple |
| Controles de menos de 44 px | 27 en la sesión 17 | 0 | 0; a 320 px, la fecha de Ahora mide 43 | Cumple |
| Íconos y conceptos cruzados | 7 | 0 | 1 seguro (QA-08) | **No cumple** |
| Desborde horizontal · errores de consola | 0 · 0 | 0 · 0 | 0 · 0 | Cumple |
| Textos y enlaces perdidos en las fichas | – | 0 | enlaces 0; textos, QA-06 | **No cumple** |
| Peso de arranque comprimido | 771 KB | 5 % más como máximo | 803 KB (+4,2 %) | Cumple |

Si el largo de la Crónica se cuenta sobre el área visible, sin las barras, da 4,3 pantallas. Quedan unos 6 KB antes del límite de peso.

## 5. Resultados por área

- **Pruebas del proyecto:** todas pasan. 386 de unidad, 138 generales, 22 del Taller y 112 de secciones; el validador no da avisos.
- **Datos:** solo cambiaron las seis líneas `icon`. Las dudas siguen a la vista.
- **Funciones:** pasan direcciones, búsquedas, filtros recalculados aparte, hojas con «Atrás», mapa, favoritos y los tres recorridos.
- **Fallas:** funciona sin conexión, con preferencias dañadas o bloqueadas y al actualizar desde la versión anterior. Si falta un archivo opcional, sigue. Si falta uno base, como el nuevo `chronicle-icons.js`, muestra un mensaje técnico, igual que antes con otros archivos.
- **Accesibilidad:** teclado, foco, nombres, títulos, contraste del texto, zoom al 400 % y movimiento reducido, bien.
- **Rendimiento:** con 4G lenta y procesador lento, el primer contenido tarda 12,8 s; antes, 12,1. Escribir en la búsqueda de la Crónica suma 121 ms de trabajo; antes, 56. No se nota al usarla.

## 6. En la mesa, con el teléfono

Diez preguntas, empezando en Ahora. «Palabras» son las que hay en la página antes de la respuesta.

| Pregunta | Toques antes → ahora | Palabras antes → ahora |
|---|---|---|
| ¿Qué debemos y para cuándo? | 0 → 0 | 44 → 31 |
| ¿Quién quiere la página 666? | 2 → 1 | – → 20 |
| ¿Qué pasó con Elías? | 3 → 3 | 76 → 52 |
| ¿Dónde quedó Sorfon? | 0 → 0, hay que bajar | 265 → 153 |
| ¿Qué pasó la última sesión? | 2 → 2 | 1 → 1 |
| ¿Qué misiones tienen plazo? | 1 → 1 | 2.068 → 18 |
| ¿Quién es Haftifaflmorhen? | 2 → 2 | 2 → 1 |
| ¿Cuándo jugamos la sesión 16? | 2 → 2, hay que bajar | – → 133 |
| ¿Qué quiere Torog? | 2 → 2 | 76 → 91 |
| ¿Qué misiones son de Mortis? | 3 → 4 | 21 → 19 |

La mayor mejora está en los plazos: antes había que pasar por toda la lista de Misiones. La sesión 16 quedó casi a la vista; antes estaba más de dos pantallas abajo.

**Alguien nuevo, en inglés:** la bienvenida y los 8 pasos del recorrido se entienden y terminan bien. Lo único que no encuentra explicado son los íconos de QA-05.

## 7. Qué no se probó

- **Un iPhone, ni siquiera simulado.** El simulador pide un permiso que solo se puede dar desde la conversación principal. Falta probar tacto, teclado en pantalla y gestos en Safari.
- **Un lector de pantalla real.** Se revisaron nombres, títulos y estructura.
- **El contraste de íconos y bordes.** Solo se midió el del texto.

No se agregaron pruebas automáticas: las que detectarían QA-02 y QA-08 fallarían hoy, así que conviene sumarlas junto con las correcciones.
