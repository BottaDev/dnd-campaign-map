# QA de la revisión visual

> Etapa 5 · QA independiente, sin participación en el desarrollo. **Informe final**, 28-12-2026: segunda ronda, sobre `c6ae9da`, comparada con lo publicado (`e039161`).
> Casos: [QA_TEST_CASES.md](QA_TEST_CASES.md). Metas: [plan, §9](../plans/UX_IMPLEMENTATION_PLAN.md#9-criterios-de-aceptación).

> **Después de esta ronda (Team Lead, 28-12-2026).** QA-15, QA-16, QA-17 y QA-18 quedaron corregidos, y pasaron otra vez todas las pruebas del proyecto. Los tres primeros tienen una prueba automática nueva; el cuarto se revisó en pantalla. El QA independiente no volvió a mirarlos. QA-07 queda como está: lo que resta en Ahora son títulos, nombres y frases del registro, y acortarlas sería recortar lo escrito. El resto del informe describe la versión que se probó.

## 1. Resumen

**Se puede publicar.** No queda ningún hallazgo alto. Conviene corregir antes dos detalles medianos, porque son textos que dicen algo inexacto:

1. **«Sus misiones en curso» incluye misiones de otro** (QA-15). En la ficha de Mortis figura «La forja de almas», que es de Ereldra y que Mortis rechaza.
2. **La «Última mención» de Allura no es la última** (QA-16). Dice sesión 2, pero la sesión 10 también la nombra.

De los 14 hallazgos de la primera ronda, 13 están corregidos y uno mejoró sin llegar a la meta: Ahora tiene 241 palabras en español, 11 más que el límite. En inglés cumple.

De las 12 metas del plan se cumplen 10. No se perdió ningún enlace ni ningún dato de la campaña.

**Falta probarlo en un iPhone** (sección 7).

## 2. Hallazgos abiertos

| Id | Severidad | Qué |
|---|---|---|
| QA-15 | Media | «Sus misiones en curso» incluye misiones de otro miembro |
| QA-16 | Media | «Última mención» no mira los registros de sesión |
| QA-07 | Baja | Ahora tiene 241 palabras en español; la meta es 230 |
| QA-17 | Baja | «Se retiró antes del final» tiene dos íconos distintos |
| QA-18 | Baja | En la lista detallada de Personajes, un reloj de arena con un número y sin palabra |

![Las misiones de Mortis en su ficha, las mismas en Ahora y la última mención de Allura](../images/ux-overhaul/qa-ronda2-telefono.jpg)

*A 390 px. Izquierda y centro, QA-15: la ficha de Mortis da como suya «La forja de almas»; Ahora aclara que es un objetivo de Ereldra. Derecha, QA-16.*

**QA-15 · «Sus misiones en curso» incluye misiones de otro.**
- **Pasos:** abrir `#/characters/character/mortis` y bajar a «Sus misiones en curso». También pasa con Ayante. En los dos idiomas.
- **Se ve:** Mortis tiene 3, con «La forja de almas» (de Ereldra). Ayante tiene 2, con «El encargo de Pelor» (de Sorfon).
- **Se espera:** 2 y 1, como en la versión publicada y como en Misiones al filtrar por «De Mortis» o «De Ayante».
- **Por qué pasa:** al igualar los números de Ahora y de la ficha (QA-04), la ficha tomó también las misiones que solo nombran al personaje (`index.html`, línea 3311, con `memberOf`). Ahora sí las distingue, pero las suma en el mismo número.
- **Sugerencia:** dejar fuera las ajenas en la ficha y en el número, o rotularlas «En un objetivo de Ereldra», como en Ahora.

**QA-16 · «Última mención» no mira los registros de sesión.**
- **Pasos:** abrir `#/characters/character/allura`. En los dos idiomas.
- **Se ve:** «Última mención: Descanso largo en la fortaleza · Sesión 2». Más abajo, la misma ficha dice «Menciones: Sesión 2, Sesión 10».
- **Por qué pasa:** se busca solo en los acontecimientos (`lastOf`, en `js/chronicle-now.js`), y la sesión 10 nombra a Allura solo en su registro, dentro de un hilo.
- **Alcance:** hoy, solo Allura; se revisaron todas las fichas. Puede repetirse con cada sesión nueva.
- **Sugerencia:** tener en cuenta el registro, o llamarlo «Último acontecimiento que la nombra».

**QA-07 · Palabras de Ahora.** 241 en español y 227 en inglés. Eran 306 y 295 en la versión publicada, y 246 y 233 en la primera ronda.

**QA-17 · Dos íconos para lo mismo.** «Se retiró antes del final» lleva un círculo con un punto en la ficha de Aldis y en Personajes, y una flecha de regreso en el combate (`index.html`, líneas 2773 y 3290; `js/chronicle-battles-view.js`, línea 26). Ya pasaba en la primera ronda y no se había visto.

**QA-18 · Reloj de arena sin palabra.** En Personajes, vista detallada, Baba Yaga o Zerxus muestran el reloj y un «1». Significa «Mención en 1 compromiso abierto», pero el mismo ícono junto a un miembro del grupo cuenta los compromisos a su cargo. La vista compacta lo escribe completo, y el nombre accesible está bien.

### Observaciones

No son fallas; son para que el DM las tenga en cuenta.

- **Dos formas de contar los días, en el teléfono.** Ahora dice «11 Misuthar 867» arriba y «39 Horisal 867» en el último descanso. En pantallas más anchas se ve la aclaración «registrado como «40 Horisal 867»»; en el teléfono quedó solo para lectores de pantalla.
- **Una palabra distinta entre idiomas, en los datos.** El vínculo entre Ereldra y Mortis «se quebró» en español y *has cracked* (se agrietó) en inglés.
- **Nombres larguísimos en Lugares.** Un lugar con una palabra de 36 letras desborda 41 px a 320 px. Pasa igual en la versión publicada y ningún nombre real se acerca.

## 3. Los 14 hallazgos de la primera ronda

| Id | Severidad | Qué era | Estado | Qué se comprobó |
|---|---|---|---|---|
| QA-01 | Alta | «Última escena» daba un lugar a quien solo fue mencionado | **Corregido** | Las 51 fichas de fuera del grupo dicen «Última mención», sin lugar. Queda QA-16 |
| QA-02 | Alta | Los contadores abrían listas filtradas | **Corregido** | Con búsquedas y filtros puestos en cada sección, abren 14 misiones, 6 arcos y el mapa completo |
| QA-03 | Media | «Lugares» cambiaba con los filtros de la Crónica | **Corregido** | Siempre 16, «En el mapa», como los marcadores |
| QA-04 | Media | Números distintos en Ahora y en la ficha | **Corregido** | Coinciden en los cuatro miembros. La corrección trajo QA-15 |
| QA-05 | Media | Botones con solo un ícono | **Corregido** | Desde 720 px todos tienen palabra. En el teléfono siguen con ícono, por decisión, y la ayuda los explica |
| QA-06 | Media | Textos perdidos en las fichas | **Corregido** | 243 fichas comparadas: volvieron el tipo de arco, «Pendiente» y «Responsable» |
| QA-07 | Media | Ahora superaba las 230 palabras | **En parte** | 241 en español, 227 en inglés |
| QA-08 | Media | Un ícono con dos significados | **Corregido** | La hoja y la mira tienen un solo sentido. Apareció QA-17, que es el caso inverso |
| QA-09 | Baja | Nombres apretados en los combates | **Corregido** | A 1024 px tienen 340 px; antes, 88 |
| QA-10 | Baja | «Crónica» pegado a «Resumen» | **Corregido** | 20 px o más, de 320 a 440 |
| QA-11 | Baja | «En la última sesión (17) (19)» | **Corregido** | «Nombrados en la sesión 17, la última (19)» |
| QA-12 | Baja | Un toque más para filtrar por persona | **Corregido** | 3 toques, como antes |
| QA-13 | Baja | Dos pestañas se pisaban la vista | **Corregido** | Vale lo último que se tocó, también con el idioma |
| QA-14 | Baja | Una palabra muy larga desbordaba Ahora | **Corregido** | Sin desborde en Ahora de 320 a 1440 px |

## 4. Criterios de aceptación

Vueltos a medir en los dos idiomas, a 390 × 844 salvo aclaración. **Palabras:** las que se dibujan, sin lo plegado, las barras ni los textos para lectores de pantalla.

| Qué | Antes | Meta | Ronda 1 | Ahora | Resultado |
|---|---|---|---|---|---|
| Crónica compacta: acontecimientos enteros en la primera pantalla | 3 | 10 o más | 10 | 10 | Cumple |
| Crónica compacta: largo en pantallas | 8,8 | 4 o menos | 3,7 | 3,7 | Cumple |
| Misiones: tarjetas enteras · palabras | 3 · 752 | 6 o más · 220 o menos | 8 · 152 | 8 · 152 (en: 137) | Cumple |
| Sesiones: tarjetas enteras · palabras | 3 · 371 | 6 o más · 150 o menos | 8 · 149 | 8 · 149 (en: 147) | Cumple, por una palabra |
| Ahora: palabras en la página | 306 | 230 o menos | 246 (en: 233) | 241 (en: 227) | **No cumple en español** |
| Ahora a 1440 × 900: palabras en la primera pantalla | 360 | 260 o menos | 253 | 253 (en: 238) | Cumple |
| Textos cortados en vista compacta | todos | 0 | 0 | 0 | Cumple |
| Controles táctiles de menos de 44 px | 27 en la sesión 17 | 0 | 0 | 0; a 320 px, la fecha de Ahora mide 43 | Cumple |
| Íconos y conceptos cruzados | 7 | 0 | 1 | 1 (QA-17) | **No cumple** |
| Desborde horizontal · errores de consola | 0 · 0 | 0 · 0 | 0 · 0 | 0 · 0 | Cumple |
| Textos y enlaces perdidos en las fichas | – | 0 | textos, QA-06 | 0 | Cumple |
| Peso de arranque comprimido | 771 KB | 5 % más como máximo | 803 KB | 806 KB (+4,5 %) | Cumple; quedan 4 KB |

## 5. Resultados por área

- **Datos.** Se leyeron en pantalla los textos de Ahora, de los compromisos y de los dos combates, en los dos idiomas, y se compararon con los registros. Fuera de QA-15 y QA-16, no hay presencias, estados ni vínculos inventados. «≈», «(?)», «No consta quién responde» y «sin desenlace registrado» siguen a la vista.
- **Tamaños.** 35 páginas en 9 tamaños, de 320 a 1920 px y con el teléfono acostado, en los dos idiomas y las dos vistas, más todas las fichas a 320 px. Sin desborde ni errores.
- **Contraste.** Íconos: 5,2 : 1 como mínimo, cuando se pide 3. Campos y listas desplegables: 3,7. El borde de los botones da 2,3 o menos; ya era así, está documentado y cada botón se reconoce por su ícono o su palabra.
- **Direcciones.** Las 243 fichas abren con su dirección de siempre. Las que no existen muestran «Página no encontrada» o llevan a Ahora.
- **Pruebas del proyecto.** Las corrió el Team Lead sobre esta misma versión y pasaron todas: 389, 141, 22 y 115. No se repitieron acá.
- **De la primera ronda, sin repetir.** Teclado y foco, contraste del texto, zoom al 400 %, uso sin conexión, preferencias dañadas, recorridos guiados y rendimiento. Todo había pasado.

## 6. En la mesa, con el teléfono

Toques necesarios desde Ahora, medidos en la primera ronda; el último se volvió a medir.

| Pregunta | Antes | Ahora |
|---|---|---|
| ¿Qué debemos y para cuándo? | 0 | 0 |
| ¿Quién quiere la página 666? | 2 | 1 |
| ¿Dónde quedó Sorfon? | 0, hay que bajar | 0, hay que bajar |
| ¿Qué misiones tienen plazo? | 1, tras pasar toda la lista | 1, es lo primero |
| ¿Qué pasó con Elías? | 3 | 3 |
| ¿Qué pasó la última sesión? | 2 | 2 |
| ¿Quién es Haftifaflmorhen? | 2 | 2 |
| ¿Qué misiones son de Mortis? | 3 | 3 |

## 7. Qué no se probó

- **Un iPhone, ni siquiera simulado.** Falta que el DM diga si quiere usar el simulador. Quedan pendientes el tacto real, el teclado en pantalla y los gestos de Safari.
- **Safari en esta ronda.** Su motor no está instalado. En la primera se vieron 15 pantallas sin problemas, antes de las correcciones.
- **Un lector de pantalla real.** Se revisaron los nombres y textos que recibiría.
