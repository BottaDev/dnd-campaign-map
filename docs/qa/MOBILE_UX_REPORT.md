# Experiencia mobile y responsive

> Autor: `mobile-ux`. La jerarquía, la densidad, el orden de los contenidos y el escritorio están en `UI_UX_AUDIT.md` (hallazgos `A-`, criterios `AC-`). Acá están la mecánica en pantallas de 320 a 1024 px y en apaisado: desborde, áreas táctiles, barras, teclado, gestos, márgenes seguros y peso. Donde los dos se cruzan, se cita el hallazgo y no se repite.

# Parte 1 — Auditoría inicial

24-12-2026. Estado auditado: `main` @ `08e5a0f`, sin cambios en la aplicación.

## 1. En pocas palabras

La base es buena: en 611 pantallas medidas **no hay desborde horizontal**, ningún campo provoca zoom al tocarlo, los nombres más largos se acomodan a 320 px, el mapa responde bien a un dedo y a la pinza, y al girar el teléfono y volver no se pierde el lugar. **No encontré nada que bloquee (P0).** Lo que falla:

1. **El teléfono apaisado recibe la página de tableta.** A 844×390, el contenido empieza entre 0,8 y 1,9 pantallas más abajo.
2. **En apaisado, la tarjeta del mapa no se puede usar.** No entra en la ventana y solo se alcanza la ✕: «Leer entrada» y los otros cuatro controles quedan afuera.
3. **Abrir el mapa descarga 15 MB sin que nadie toque nada**, en teléfonos de densidad 3 y en tabletas.
4. **Las barras fijas ocupan de 177 a 237 px** en las fichas y en Personajes. A 320 px queda libre para leer el 69 % y el 58 % de la pantalla.
5. **El tamaño táctil depende del ancho y no del dedo.** En teléfonos, menos del 2 % de los controles mide menos de 44 px. En tabletas y a 844×390, del 10 al 14 %.

## 2. Cómo se midió

Copia del estado inicial en `127.0.0.1:5501`, con Edge manejado por Playwright y pantalla táctil simulada.

| Script | Qué mide | Tarda |
|---|---|---|
| `matrix.mjs` | 611 pantallas: 47 por ancho (secciones, fichas, las de nombres más largos, y paneles, buscador, filtros, ayuda y recorrido abiertos). Español en los 8 tamaños; inglés en 5 | 65 s |
| `gestures.mjs` | Arrastre y pinza, tarjeta y panel del mapa, grafo, hoja de Más, bienvenida, alcance del pulgar y teclado simulado | 47 a 102 s |
| `weight.mjs` | Peso y saltos de diseño a 390 px con conexión lenta | 100 s las cinco rutas, y más si se descarga el mapa grande |
| `extra.mjs`, `extra2.mjs`, `extra3.mjs` | Descarga del mapa grande, filtros, textos de ayuda cortados, márgenes seguros, botón Atrás, giro, tarjeta con lista, zoom de página | 20 s cada uno los dos primeros |

- Tamaños: 320×568, 360×703, 390×844, 430×932, 768×1024, 1024×768, y apaisado 844×390 y 667×375.
- El área táctil se mide **tocando** alrededor de cada control hasta dónde responde, no por su caja. Los enlaces dentro de una frase no cuentan.
- `document.scrollWidth` no sirve para detectar cortes en esta aplicación, porque los contenedores ocultan lo que sobra. La matriz mide cada elemento contra su contenedor, y lo comprobé forzando una tarjeta de 500 px.
- Prioridades: **P0** bloquea · **P1** impide el objetivo del rediseño · **P2** molesta o confunde · **P3** detalle.
- Los scripts y sus resultados están en `KIT\work\mobile-ux\`, y las capturas en su carpeta `shots\`. `KIT` es la carpeta temporal de este rediseño: no forma parte del repositorio.

## 3. Resultados por tamaño

En español. «Contenido» es la distancia en píxeles desde arriba hasta el primer dato. «Libre» es la parte de la pantalla que queda para leer con las barras fijas, después de desplazar.

| | 320 | 360 | 390 | 430 | 768 | 1024 | 844×390 | 667×375 |
|---|---|---|---|---|---|---|---|---|
| Pantallas con algo cortado al costado | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Controles de menos de 44 px | 1,8 % | 1,7 % | 1,7 % | 1,7 % | 13,5 % | 11,4 % | 10,4 % | 1,9 % |
| Ahora: contenido · libre | 159 · 79 % | 159 · 84 % | 159 · 86 % | 159 · 87 % | 315 · 94 % | 315 · 92 % | 315 · 84 % | 159 · 68 % |
| Crónica | 410 · 68 % | 409 · 75 % | 409 · 78 % | 393 · 80 % | 630 · 87 % | 576 · 83 % | 576 · 84 % | 341 · 68 % |
| Calendario | 546 · 68 % | 545 · 75 % | 525 · 78 % | 525 · 80 % | 742 · 87 % | 742 · 83 % | 742 · 84 % | 476 · 68 % |
| Sesiones | 311 · 68 % | 311 · 75 % | 311 · 78 % | 311 · 80 % | 468 · 87 % | 468 · 83 % | 468 · 84 % | 311 · 68 % |
| Misiones | 363 · 68 % | 363 · 75 % | 363 · 78 % | 313 · 80 % | 470 · 87 % | 470 · 83 % | 470 · 84 % | 313 · 68 % |
| Personajes | 311 · **58 %** | 311 · 68 % | 311 · 72 % | 257 · 80 % | 414 · 87 % | 414 · 83 % | 414 · 84 % | 257 · 68 % |
| Lugares | 312 · 68 % | 312 · 75 % | 312 · 78 % | 312 · 80 % | 453 · 87 % | 453 · 83 % | 453 · 84 % | 312 · 68 % |
| Arcos | 265 · 68 % | 265 · 75 % | 265 · 78 % | 265 · 80 % | 422 · 87 % | 422 · 83 % | 422 · 84 % | 265 · 68 % |
| Ficha de acontecimiento | 219 · 69 % | 219 · 76 % | 219 · 79 % | 219 · 81 % | 247 · 88 % | 296 · 77 % | 247 · 68 % | 187 · **53 %** |
| Ficha de personaje | 319 · 69 % | 319 · 76 % | 319 · 79 % | 319 · 81 % | 335 · 88 % | 360 · 77 % | 335 · 68 % | 274 · **53 %** |

## 4. Hallazgos

### P1

#### M-01 · El teléfono apaisado recibe la página de tableta
- **Dónde:** 844×390 y, en general, todo teléfono de más de 720 px de ancho acostado.
- **Medido:** el contenido empieza en 315 (Ahora), 414 a 470 (listas), 576 (Crónica) y 742 (calendario), con una ventana de 390 px. El encabezado de sección mide 135 px y el título 56. La única regla para ventanas bajas (`index.html:387`, hasta 420 px de alto) suelta la barra de las listas, pero no la de las fichas (`.cc-docbar`), que sigue fija y deja libre el 68 %; a 667×375, el 53 %.
- **Causa:** los estilos solo miran el ancho.
- **Propuesta:** un modo «ventana baja» (`max-height:480px`): barra de 48 px, título de 28 sin sobretítulo ni adorno, barras de lista y de ficha que se van con el contenido, y barra inferior de 44 px con el nombre al lado del ícono. Con estilos de prueba, Ahora pasó de 315 a 136, Sesiones de 468 a 289, Personajes de 414 a 235, y las fichas de 68 a 87 % libre (de 53 a 75 % a 667×375).
- **Capturas:** `land-sheet.png`.

#### M-02 · En apaisado, la tarjeta del mapa no se puede usar
- **Dónde:** 844×390 y 667×375, `#/map` con un acontecimiento abierto.
- **Medido:** la tarjeta mide 292 px, y desde donde empieza sobresale 96 y 107 px del mapa. De sus seis controles solo se alcanza la ✕. Quedan afuera «Leer entrada», «Registro de la sesión», ‹, › y «Ver los 84 de acá». En vertical y en tabletas se alcanzan los seis.
- **También la tarjeta con lista** (un marcador con varios acontecimientos; lo encontró `qa` y lo confirmé): mide 276 px y sobresale 80 y 91 px del mapa. «Acercar para separar», su último botón, queda 36 px por debajo de la ventana a 844×390, y detrás de la barra inferior a 667×375.
- **Causa:** `_popupFrame` (`index.html:4385`) la mantiene debajo de la barra del mapa y no limita su alto. Mientras el marcador esté a la vista, mover el mapa no ayuda. En ocho arrastres por tamaño, lo mejor que se logró fue alcanzar tres de los seis, y al seguir arrastrando se volvieron a perder.
- **Propuesta:** en ventanas bajas, tarjeta anclada a un costado o abajo, con alto máximo y los botones siempre visibles. En cualquier tamaño, nunca más alta que el espacio disponible.
- **Captura:** `popup-land-after.png`.

#### M-03 · El mapa descarga 15 MB apenas se abre
- **Medido:** `#/map` a 390 px pesa 16,7 MB, y 15,05 son `assets/exandria-map.jpeg`. Se pide entre 1,1 y 1,5 s después de abrir, sin tocar nada, a 360 y 390 con densidad 3, a 768 con densidad 2 y a 844×390 con densidad 3. No se pide a 320 ni a 390 con densidad 2. Descomprimida, por cálculo, ocupa unos 167 MB de memoria.
- **Causa:** la condición (`index.html:2925`) multiplica por la densidad de la pantalla. A 390 con densidad 3, la vista inicial necesita 3222 px y la copia liviana tiene 2400: la diferencia es chica.
- **Propuesta:** en pantallas táctiles, pedirla solo cuando la persona acerca el mapa más allá de la vista inicial, y nunca con el ahorro de datos activado. El mapa abriría con cerca de 1,7 MB. Hay que mirar la nitidez de la vista inicial antes de darlo por bueno.

#### M-04 · Las barras fijas ocupan entre un quinto y dos quintos de la pantalla
- **Medido:** barra superior 54 + inferior 66 = 120 px. Con el buscador de una lista, 183. En Personajes y el grafo, a 320, 360 y 390, el buscador y el selector Lista/Grafo usan dos filas: **237 px**. En las fichas se suma la barra de Volver: 177.
- **Propuesta:** (a) en una ficha, en teléfonos, una sola barra arriba: la de Volver reemplaza a la de la marca. Probado, deja libre 78, 83, 85 y 87 % a 320, 360, 390 y 430 (hoy 69, 76, 79 y 81). (b) El buscador de una lista ocupa siempre una fila; el selector Lista/Grafo pasa a la línea del título y se va con ella. Personajes queda como las demás: 68 % a 320.
- **Con zoom de página** (medido por `qa` y confirmado): al 400 % (320×256) una ficha deja **79 px** para leer, y al 200 % (683×384), 207. Las listas dejan 136 y 264, porque su barra se suelta. La ventana baja de M-01 también lo corrige: por cálculo, 164 px al 400 %.
- **Relacionado:** A-28 (filas de controles antes del contenido).

### P2

#### M-05 · El tamaño táctil depende del ancho
- **Medido:** no hay ninguna regla `pointer:coarse` en `index.html` ni en `css/`; los tamaños para dedos cuelgan de `max-width:719px`. Por eso una tableta o un teléfono acostado recibe los tamaños del mouse: ES/EN 42×42 pegados, pestañas de 37 a 42 px de ancho sin separación, índice de Lugares (flecha 38×44, enlace de 42 de alto, mapa 44×42), momentos de Arcos y Combates 60×32, enlaces de 20 a 34 de alto, y marcadores del mapa de 38 px (a 1024, superpuestos: 29 px libres).
- **Propuesta:** mover todas esas medidas a `@media (pointer:coarse)`, con una sola variable de 44 px. El escritorio con mouse no cambia.

#### M-06 · Controles chicos que quedan en teléfonos

| Control | Medida | Dónde |
|---|---|---|
| «Sesión 8» en la historia de una misión | 64×22, a 7 px del siguiente | ficha de misión |
| Enlaces sueltos: sesión en el Resumen, quien encarga la misión | 31 a 40 de alto | Resumen, misión |
| «Taller del Cronista» | 20 de alto | Ayuda |
| ✕ de la tarjeta del mapa | 33×33 | mapa |
| ‹ › de la tarjeta | 36×36 | mapa |
| «Leer entrada», «Registro de la sesión», «Ver los 84 de acá» | 37 a 40 de alto | mapa |
| Lugares superiores en el camino | 85×36 | ficha de lugar |
| ✕ de Ayuda, glosario y panel del mapa; volver y borrar del buscador; sugerencias | 40 | paneles |
| «Día» y «All» en los selectores | 39 y 35 de ancho | Crónica, filtros del grafo |

- **Propuesta:** 44 px en todos, con la misma variable de M-05. Puede crecer el área que responde sin crecer el dibujo.

#### M-07 · El último botón de la barra pierde su nombre
- **Medido:** en Personajes, Lugares, Mapa, Arcos, Combates, Guardados y Taller, el botón «Más» pasa a llamarse como la sección (`index.html:4516`). Sigue abriendo el menú, pero nada lo indica: quien está en el Mapa ve «Mapa» y tiene que adivinar que ahí está todo lo demás.
- **Propuesta:** «Más» conserva siempre su nombre y su ícono, y se marca cuando la sección actual está adentro. La sección se lee en el encabezado y queda señalada en la hoja.

#### M-08 · Buscar y Volver están en la punta opuesta al pulgar
- **Medido:** a 390×844, el buscador está a 817 px del borde inferior, y Volver y Guardar a 762. A 430, a 905 y 850. La barra superior también reserva 90 px para ES/EN, que se usa muy de vez en cuando.
- **Propuesta:** ver la decisión DM-1, en la sección 6.

#### M-09 · Atrás no cierra lo que está abierto
- **Medido:** con la hoja de Más, el panel del mapa, la tarjeta del mapa, los filtros o la tarjeta del grafo abiertos, Atrás **sale de la sección**. Con el buscador y la ayuda, los cierra y se queda. En Android, ese botón o gesto es la forma habitual de cerrar.
- **Propuesta:** que todo lo que tapa contenido use el mecanismo que ya tienen el buscador y la ayuda (`_pushOverlay`).

#### M-10 · El grafo atrapa el desplazamiento
- **Medido:** un arrastre que empieza sobre el dibujo mueve 0 px de página. Debajo del dibujo quedan libres 0 px a 320, 15 a 360, 58 a 390 y 63 a 430; 0 a 1024 y en apaisado. Más abajo hay entre 189 y 580 px de contenido, entre ellos la lista en texto.
- **Propuesta:** limitar el alto del dibujo para que siempre queden al menos 72 px de página a la vista.

#### M-11 · Los filtros de la Crónica no entran
- **Medido:** a 320 el panel tiene 906 px de contenido en 396 visibles, y a 390, 835 en 589. El botón «Mostrar» queda en y = 1080 y 1008, con la pantalla útil terminando en 502 y 778. A 320 y 360 el panel además se desplaza de costado (342 px de ancho en 286 y 326) por los dos campos de fecha (`.cc-fgrid2`). No se ve ningún resultado.
- **Propuesta:** la de A-21 (hoja inferior con «Ver N resultados»), con ese botón fijo abajo y las fechas en una columna por debajo de 390.

#### M-12 · El panel del mapa tapa el mapa que controla
- **Medido:** cubre 66, 75, 72 y 64 % del mapa a 320, 360, 390 y 430. En apaisado queda una ventanita de 113 a 140 px para unos 500 a 550 de contenido.
- **Propuesta:** en vertical, hoja inferior de hasta media pantalla, con el mapa visible arriba. En apaisado, columna lateral de alto completo. Relacionado: A-23.

#### M-13 · Con el teclado abierto queda poco lugar
- **Medido, con teclado simulado:** a 320 quedan 127 a 136 px para resultados debajo del campo de una lista, y 89 en el grafo. Si el navegador achica la página en lugar de taparla, la barra inferior sube con el teclado y quedan 61 a 70, y 23. De 360 a 430 y a 768 hay 158 px o más. Con la tableta acostada (1024) quedan 25 px en Personajes y Lugares, y el campo de la Crónica queda tapado. En apaisado, los campos de las listas quedan debajo del teclado. En esos casos depende de que el navegador desplace la página. Los campos de fecha de los filtros quedan tapados en todos los tamaños. El buscador global funciona: 252 px libres a 320.
- **Propuesta:** al enfocar el campo de una lista, llevar su barra al borde superior y ocultar la barra inferior mientras se escribe.

#### M-14 · Textos cortados que importan
- **Medido:** la clase de Mortis se corta en Personajes a 320, 360 y 390 (dos renglones) y a 768, 1024 y 844×390 (uno), y en sus etiquetas de las fichas. El tipo en la barra de la ficha se corta a 360, 390 y 430 («Acontec…»). «Buscar acontecimientos, personajes, lugares…» no entra en ningún teléfono: faltan 197 px a 320 y 87 a 430; en inglés, 98 a 320 y 28 a 390. El título de la última sesión se corta a 320 y 360.
- **Propuesta:** clase completa (AC-34), tipo una sola vez y fuera de la barra (A-22), y un texto de ayuda corto: «Buscar en la Crónica».

#### M-15 · En apaisado, la muesca pisa los controles del mapa
- **Medido**, con márgenes seguros simulados de 59 px a los costados: «Grupo y filtros» y el zoom quedan 22 a 23 px dentro de la zona de la muesca, y «¿Cómo funciona?» también, del otro lado. Las barras, las páginas y las fichas la respetan, y en vertical no hay problemas.
- **Causa:** `.cc-mapbar`, `.cc-zoom` y `.cc-mappanel` usan distancias fijas (`index.html:858–876`).
- **Propuesta:** `max(distancia actual, env(safe-area-inset-*))`.

#### M-23 · Cada acontecimiento descarga un mapa que no se ve
- **Medido** (lo encontró `qa` y lo confirmé): al abrir cualquier acontecimiento se pide `assets/exandria-map-preview.jpeg` (799 KB), aunque está dentro de «Dónde y cuándo», que empieza cerrado (`index.html:1971`). `loading="lazy"` no lo evita. La ficha pesa 1786 KB; sin esa imagen serían 987.
- **Propuesta:** crear la imagen recién al abrir ese bloque.

### P3

- **M-16 · Bienvenida.** Ocupa 53 % de la pantalla a 320, 72 % a 844×390 y 64 % a 667×375. En ventanas bajas conviene una versión de dos renglones con los mismos dos botones.
- **M-17 · Indicación equivocada.** En tabletas y a 844×390, el mapa dice «rueda para zoom» en una pantalla táctil (`index.html:4483` decide por ancho). Además la indicación se superpone con la tarjeta.
- **M-18 · La hoja de Más promete un gesto que no tiene.** Muestra una barrita para arrastrar, pero arrastrarla no la cierra. Agregar el gesto o quitar la barrita. Además, abierta con el teclado, el foco se queda en el botón aunque la hoja se anuncia como diálogo; el siguiente Tab sí entra.
- **M-19 · Rótulos del mapa tapados.** «Sesión 8» y «Sesiones 8–17» quedan bajo un marcador a 320, y «Sesión 8» a 390. A 320 dos marcadores se superponen 4 px. Relacionado: A-23.
- **M-20 · Un número sin explicación.** En Lugares, la cantidad junto a cada nombre («12») solo dice «acontecimientos» en un texto que aparece con el mouse. Es el único dato que encontré que depende de eso para entenderse; el resto de esos textos repite algo visible o nombra un ícono.
- **M-21 · Letra muy chica.** «Exandria» en la marca mide 11,5 px; la flecha de «Más» y un símbolo del glosario, 11.
- **M-22 · Días del calendario a 320.** En la vista de mes miden 39×50 px. Siete columnas de 44 no entran en 286 px: es una excepción aceptable, porque la vista por defecto en teléfonos es la agenda.

### Lo que ya funciona y hay que conservar
- Un dedo mueve el mapa, la pinza lo acerca y lo aleja, y la página queda quieta. El grafo también responde a la pinza, y sus nodos miden 45 px o más.
- Al girar el teléfono y volver se conservan la ruta, el punto de lectura y la tarjeta del mapa abierta. Mientras está acostado, la Crónica muestra otra tarjeta cercana, de la misma sesión.
- Ningún campo baja de 16 px, así que iOS no hace zoom al enfocarlo.
- Las fichas y listas no saltan al cargar: el desplazamiento acumulado es 0,004. En el mapa va de 0,04 a 0,07, porque los marcadores se acomodan al final.

### Peso de la primera visita (390 px, comprimido)

| Ruta | Total | Lo que más pesa |
|---|---|---|
| Ahora | 986 KB | scripts 261 · imágenes 241 (223 son las dos texturas) · datos 237 · fuentes 136 · página 97 |
| Crónica | 969 KB | lo mismo |
| Ficha de personaje | 978 KB | lo mismo |
| Ficha de acontecimiento | 1786 KB | se suma la copia liviana del mapa (799), que no se ve (M-23) |
| Mapa | **16 710 KB** | el mapa grande, 15 051 (M-03) |

Los tiempos de carga no se informan: el servidor local no comprime y no son comparables con GitHub Pages.

## 5. Estrategia responsive

Se mantienen los tres anchos actuales y se agregan dos condiciones que no dependen del ancho.

| Modo | Condición | Idea |
|---|---|---|
| Compacto | hasta 719 px | Una página, barra inferior |
| Medio | 720 a 1023 px | Una página centrada, pestañas arriba |
| Amplio | desde 1024 px | Lista y ficha lado a lado |
| **Ventana baja** (nuevo) | `max-height:480px`, con cualquier ancho | Encabezado mínimo y nada fijo salvo una barra |
| **Táctil** (nuevo) | `pointer:coarse`, con cualquier ancho | 44 px en todo control suelto |

| Componente | Compacto | Medio | Amplio | Ventana baja |
|---|---|---|---|---|
| Barra superior | Marca; en una ficha la reemplaza la de Volver | Pestañas | Pestañas | 48 px |
| Barra inferior | 5 lugares, «Más» siempre con su nombre | — | — | 44 px, nombre al lado del ícono |
| Encabezado de sección | Título y selector de modo en una línea | Título | Título | 28 px, sin adornos |
| Buscador de lista | Una fila, fijo | Una fila, fijo | Una fila, fijo | Se va con el contenido |
| Filtros | Hoja inferior con botón fijo | En la página, 2 columnas | En la página, 2 a 3 columnas | Hoja de alto completo con botón fijo |
| Barra de la ficha | Única barra superior | Fija | Fija | Se va con el contenido |
| Tarjetas | 1 columna | 2 cuando entran | Según A-10 | 2 cuando entran |
| Tarjeta del mapa | Junto al marcador, o abajo si no entra | Junto al marcador | Junto al marcador | Al costado, con alto máximo |
| Panel del mapa | Hoja inferior, hasta media pantalla | Panel lateral | Panel lateral | Columna de alto completo |
| Grafo | Dibujo limitado, 72 px libres | Igual | Igual | Igual |
| Calendario | Agenda | Mes | Mes | Agenda |
| Diálogos | Pantalla completa | Centrados | Centrados | Pantalla completa |

**Barra inferior: mejorar la que existe, no sumar otra.** Ya hay una barra inferior de cinco lugares y es el patrón correcto. Una segunda sería la redundancia que el pedido prohíbe.

## 6. Decisiones para el Team Lead

- **DM-1 · Qué lleva la barra inferior.**
  - **Opción A:** los cinco lugares de hoy, con «Más» siempre visible. Cuesta poco. Buscar sigue arriba.
  - **Opción B (recomendada):** Ahora · Crónica · **Buscar** · Misiones · Más. Sesiones pasa a Más; la Crónica ya se puede agrupar por sesión y Ahora enlaza la última. Pone el buscador al alcance del pulgar, que es lo que más se necesita en la mesa.
  - Costo de B: cambiar las pruebas que buscan el único botón de la barra o tocan «Sesiones» en ella (18 líneas de `tests/browser/` los nombran), el paso del recorrido sobre el buscador y los documentos que describen las barras.
- **DM-2 · Una sola barra en las fichas, en teléfonos (M-04).** Recomiendo que sí. Depende de DM-1: con la opción A, Buscar tiene que entrar en la barra de la ficha.
- **DM-3 · ES/EN dentro de Más, en teléfonos.** Recomiendo que sí: libera 90 px arriba. Las pruebas que cambian el idioma tocan ese selector; hay que revisar cuáles lo hacen en tamaño de teléfono.
- **DM-4 · Atrás cierra hojas, paneles y tarjetas (M-09).** Recomiendo que sí. Cambia el comportamiento del historial, así que necesita pruebas propias.
- **DM-5 · Mapa grande solo al acercar (M-03).** Recomiendo que sí, después de comparar la nitidez.
- **Orden sugerido:** las variables de 44 px y de alto de barra van en el Design System, antes de rediseñar las secciones. Barras, ventana baja, hojas, mapa y grafo quedan para la fase mobile.

## 7. Criterios de aceptación

Valen en español e inglés y en los ocho tamaños, salvo aclaración.

- **MC-01** Ninguna pantalla con contenido cortado al costado, y ningún desplazamiento lateral interno salvo las pestañas del Taller. *(matrix)*
- **MC-02** Con pantalla táctil, todo control suelto responde en 44×44 px o más. Excepciones: días del mes a 320 y marcadores del mapa que se superponen. Hoy hay 26 tipos por debajo. *(matrix)*
- **MC-03** Ningún control de menos de 44 px a menos de 8 px de otro. *(matrix)*
- **MC-04** Espacio libre para leer, mínimo: *(matrix)*

| | 320 | 360 | 390 | 430 | 768 | 1024 | 844×390 | 667×375 |
|---|---|---|---|---|---|---|---|---|
| Listas, incluidos Personajes y grafo | 68 % | 75 % | 78 % | 80 % | 87 % | 83 % | 84 % | 75 % |
| Fichas | 78 % | 83 % | 85 % | 87 % | 88 % | 77 % | 84 % | 75 % |

- **MC-05** El contenido empieza en y ≤ 300 en las listas de 320 a 430 (igual que AC-51) y también a 844×390 y 667×375. Ahora: ≤ 130 a 390 (AC-20) y ≤ 140 en apaisado. El calendario queda aparte: menos de 1,3 pantallas en apaisado (hoy 1,9). *(matrix)*
- **MC-06** Los seis controles de la tarjeta del mapa, y «Acercar para separar» en la tarjeta con lista, se alcanzan en los ocho tamaños sin mover el mapa. *(gestures, extra3)*
- **MC-07** Abrir el mapa sin tocarlo descarga menos de 1,8 MB y no pide `exandria-map.jpeg`. *(weight, extra)*
- **MC-08** Con el grafo a la vista quedan al menos 72 px de página para desplazar. *(gestures)*
- **MC-09** Con cualquier hoja, panel o tarjeta abiertos, Atrás los cierra y la sección no cambia. *(extra2)*
- **MC-10** «Más» se lee en todas las secciones, y los cinco nombres de la barra entran a 320. *(gestures y captura)*
- **MC-11** Con el teclado simulado a 320, quedan al menos 150 px para resultados en todas las listas, aunque la página se achique. *(gestures)*
- **MC-12** Con 59 px de margen seguro a los costados, ningún control queda debajo. *(extra2)*
- **MC-13** Ningún nombre, clase ni rótulo de control cortado; los textos de ayuda de los buscadores entran desde 360. *(matrix, extra)*
- **MC-14** Saltos de diseño ≤ 0,05 en las cinco rutas de la tabla de peso (hoy el mapa llegó a 0,07), y Ahora no pesa más de 986 KB. Un acontecimiento recién abierto no pide la copia liviana del mapa y pesa menos de 1 MB. *(weight, extra3)*
- **MC-15** El panel del mapa cubre como máximo el 50 % en vertical. *(gestures)*
- **MC-16** Se conserva lo que ya funciona: arrastre y pinza en mapa y grafo, giro sin perder el lugar, campos de 16 px o más. *(gestures, extra2, matrix)*
- **MC-17** Con zoom de página al 400 % (320×256), una ficha deja al menos 150 px para leer (hoy 79). *(extra3)*

Los valores de MC-04 y MC-05 salen de agregar estilos de prueba sobre el estado inicial, o del valor actual cuando ya es bueno. Con esos estilos solos no alcanza en todas: a 390, Misiones quedó en 331 y la Crónica en 415; a 844×390, la Crónica en 397 y el calendario en 563. Para llegar hacen falta además A-20 y A-28. Lugares, Arcos y Combates no se probaron.

## 8. Lo que no se comprobó

- **Teléfonos y tabletas reales.** Todo es Edge con pantalla táctil simulada. No se probó en Safari ni en Firefox, y el comportamiento de iOS puede ser distinto.
- **Un teclado real.** Se simuló reduciendo la altura (quedan visibles de 175 a 704 px según el tamaño). No medí si el navegador desplaza la página para mostrar el campo.
- **Las barras del propio navegador**, que en apaisado quitan todavía más altura.
- **Los márgenes seguros** se simularon con el navegador, en cinco pantallas.
- **Los tiempos de carga** y la fluidez de los gestos en un equipo modesto.
- **Lector de pantalla táctil** (TalkBack, VoiceOver).
- **Los formularios del Taller y el editor del mapa** en teléfono: solo se midió la portada del Taller.
- **Las suites del proyecto:** no las ejecuté; corresponden a `qa`.
- El alcance del pulgar es una distancia medida, no una prueba con personas.

# Parte 2 — Qué se cambió y qué dio

25-12-2026. Medido con los mismos scripts sobre el árbol de trabajo, después de las etapas de `dashboard` y `app-ui`. «Antes» es el estado auditado en la Parte 1; donde la mejora vino de esas etapas, se aclara.

## 9. En pocas palabras

- **La barra de abajo tiene cinco lugares fijos:** Ahora, Crónica, Buscar, Misiones y Más. *Más* ya no cambia de nombre: abre una hoja con Sesiones y las demás secciones, Guardados, la ayuda y el idioma, y marca en cuál estás.
- **Una ficha en el teléfono tiene una sola barra arriba.** A 390 px, el acontecimiento empieza en 168 px (antes 219) y queda libre el 86 % de la pantalla (antes 79 %).
- **Con el teléfono de costado, la tarjeta del mapa se usa entera.** Los seis controles se alcanzan sin mover el mapa (B-01, alta: corregido).
- **Atrás cierra lo que está abierto** antes de salir de la sección: hojas, filtros, panel del mapa, tarjetas del mapa y del grafo.
- **Abrir el mapa descarga 1,5 MB en vez de 16,3.** El mapa grande espera a que alguien acerque.
- **Casi todo responde en 44 px o más**, en cualquier pantalla táctil. La excepción son los días del mes a 320 px.

Se cumplen 15 de los 17 criterios sin reservas. MC-02 y MC-03 se cumplen con esa única excepción. **No quedan defectos altos conocidos en esta parte.**

## 10. Qué cambió

| Tema | Ahora | Hallazgos |
|---|---|---|
| Barra de abajo | Cinco lugares fijos; Buscar al alcance del pulgar | M-07, M-08 |
| Hoja de Más | Título, ✕, nueve accesos y el idioma. El foco entra al abrir y vuelve al botón al cerrar | M-18, B-05 |
| Fichas en el teléfono | Solo la barra con Volver, la estrella y las acciones de la ficha | M-04, B-09 |
| Filtros en teléfono y en ventanas de hasta 480 px de alto | Una hoja desde abajo, con un botón para borrarlos y otro que dice cuántos resultados quedan. En la Crónica, Arcos, Combates y el grafo | M-11, M-10 |
| Calendario | Dos filas de controles: Agenda · Mes, Fecha actual y Filtros; después, los integrantes del grupo | AC-50 |
| Atrás | Cierra la capa abierta y la sección no cambia. Un enlace de la hoja cuesta un solo Atrás. Los recorridos conservan su propia regla | M-09 |
| Tarjeta del mapa en apaisado | Una columna a la derecha con su propio desplazamiento; el marcador se centra en lo que queda libre | M-02, B-01, B-11 |
| Panel del mapa | Una hoja abajo en vertical y una columna a la izquierda en apaisado | M-12 |
| Mapa grande | En pantallas táctiles se pide recién al acercar, y nunca si el navegador pide ahorrar datos | M-03 |
| Márgenes de la muesca | Los controles del mapa, la tarjeta y el panel los respetan | M-15 |
| Marcadores del mapa | El dibujo sigue de 38 px; responde un círculo de 46 | M-06 |
| Buscar en una lista | Al tocar el campo, su barra sube y deja lugar para los resultados | M-13 |
| Grafo | En ventanas bajas, el cuadro cede altura para que se pueda desplazar la página | M-10 |
| Resumen de la última sesión | El enlace dice «Resumen» al lado del ícono, en teléfonos y en toda pantalla táctil donde no entra el nombre completo. Antes era solo «‹‹»: sin mouse no hay cartel que lo explique | — |
| Textos cortados | La clase de Mortis, los nombres de Anterior y Siguiente, el dato de cada resultado y «Desde el comienzo» en los filtros se leen enteros | M-14 |
| Recorridos y ayuda | Los pasos de Sesiones y Buscar explican dónde están en el teléfono, en los dos idiomas. No se salta ninguno | — |

**En escritorio no cambió nada visible.** Comparé 48 capturas a 1366 px de antes y después de esta etapa, en tres pasadas. 46 coinciden píxel a píxel en al menos una; en cada pasada alguna varía sola, también sin tocar el código. Las otras dos son del grafo, con la tarjeta y con los filtros abiertos: solo cambia el suavizado de los bordes.

## 11. Resultados por tamaño

En español. «Contenido» y «libre» significan lo mismo que en la Parte 1.

| | 320 | 360 | 390 | 430 | 768 | 1024 | 844×390 | 667×375 |
|---|---|---|---|---|---|---|---|---|
| Pantallas con algo cortado al costado | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Controles de menos de 44 px | 2,2 % ¹ | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Ahora: contenido · libre | 73 · 80 % | 68 · 84 % | 68 · 86 % | 68 · 88 % | 119 · 94 % | 119 · 92 % | 79 · 88 % | 57 · 75 % |
| Crónica | 293 · 70 % | 282 · 76 % | 282 · 79 % | 282 · 81 % | 333 · 88 % | 333 · 84 % | 289 · 88 % | 270 · 75 % |
| Calendario | 295 · 70 % | 289 · 76 % | 289 · 79 % | 289 · 81 % | 365 · 88 % | 337 · 84 % | 272 · 88 % | 258 · 75 % |
| Sesiones | 230 · 70 % | 238 · 76 % | 238 · 79 % | 238 · 81 % | 246 · 88 % | 246 · 84 % | 198 · 88 % | 226 · 75 % |
| Misiones | 285 · 70 % | 293 · 76 % | 293 · 79 % | 293 · 81 % | 367 · 88 % | 315 · 84 % | 300 · 88 % | 269 · 75 % |
| Personajes | 235 · 70 % | 229 · 76 % | 229 · 79 % | 229 · 81 % | 283 · 88 % | 283 · 84 % | 235 · 88 % | 213 · 75 % |
| Lugares | 254 · 70 % | 262 · 76 % | 262 · 79 % | 262 · 81 % | 276 · 88 % | 276 · 84 % | 228 · 88 % | 250 · 75 % |
| Arcos | 217 · 70 % | 225 · 76 % | 225 · 79 % | 225 · 81 % | 233 · 88 % | 233 · 84 % | 185 · 88 % | 213 · 75 % |
| Ficha de acontecimiento | 168 · 79 % | 168 · 84 % | 168 · 86 % | 168 · 87 % | 248 · 88 % | 283 · 86 % | 222 · 88 % | 134 · 88 % |
| Ficha de personaje | 224 · 79 % | 224 · 84 % | 224 · 86 % | 224 · 87 % | 333 · 88 % | 347 · 86 % | 307 · 88 % | 219 · 88 % |

¹ Son los días de la vista de mes (41×53 px). A 320 px, siete columnas de 44 no entran.

El adelanto del contenido en las listas viene en buena parte de las etapas anteriores. En el calendario, a 390 px, esta etapa lo llevó de 349 a 289.

### Peso de la primera visita (390 px, comprimido)

| Ruta | Antes | Ahora |
|---|---|---|
| Ahora | 986 KB | 904 KB |
| Crónica | 969 KB | 887 KB |
| Ficha de personaje | 978 KB | 896 KB |
| Ficha de acontecimiento | 1786 KB | 907 KB |
| Mapa | 16 710 KB | 1577 KB |

## 12. Criterios

| Criterio | Resultado | Medida |
|---|---|---|
| MC-01 Nada cortado al costado | Cumple | 800 pantallas en español e inglés; solo se desplazan las pestañas del Taller |
| MC-02 Controles de 44 px | Cumple, con la excepción prevista | Días del mes a 320: 41×53. Los marcadores ya no necesitan la suya |
| MC-03 Ningún control chico pegado a otro | Cumple, salvo esos mismos días | Los separan 3 px |
| MC-04 Espacio libre | Cumple | Listas 70 a 88 %, fichas 79 a 88 % |
| MC-05 Contenido antes de 300 px | Cumple | Lo más alto: Misiones a 844×390, 300. Ahora, 68 a 390. Calendario, 272 en apaisado |
| MC-06 Tarjetas del mapa al alcance | Cumple | Seis de seis controles, y «Acercar para separar», en los ocho tamaños |
| MC-07 Peso del mapa | Cumple | 1577 KB; no se pidió el mapa grande en ninguna de las siete combinaciones de tamaño y densidad |
| MC-08 Página libre junto al grafo | Cumple | La menor, 78 px a 667×375 |
| MC-09 Atrás | Cumple | 343 comprobaciones a 390, 768 y 844×390 |
| MC-10 «Más» | Cumple | Mismo nombre y lugar en todas las secciones; los cinco nombres entran a 320 |
| MC-11 Teclado a 320 | Cumple | De 179 a 198 px para resultados en las siete listas con buscador, con la página achicada |
| MC-12 Muesca | Cumple | 59 px a los costados y 21 abajo: ningún control queda debajo |
| MC-13 Textos cortados | Cumple | Quedan recortados solo los resúmenes de las tarjetas, a propósito. Lo que muestra cada selector de filtros entra entero en los 66 paneles medidos |
| MC-14 Saltos y peso | Cumple | Saltos: 0 en cuatro rutas y 0,036 en el mapa. Un acontecimiento no pide la copia del mapa |
| MC-15 Panel del mapa | Cumple | 49 a 50 % en vertical |
| MC-16 Gestos | Cumple | Arrastre y pinza en mapa y grafo; el giro conserva el lugar y la tarjeta; ningún campo mide menos de 16 px |
| MC-17 Zoom al 400 % | Cumple | 212 px libres en una ficha a 320×256 (antes 79) |

**Defectos previos:** B-01, B-05, B-09 y B-11, corregidos.

## 13. Marcadores y personas que compiten por el mismo toque

Medí qué responde alrededor de cada marcador y de cada persona, en los ocho tamaños.

- **Mapa.** Respondían en 40 px de ancho. Ahora, en 48. Al abrirlo, los dos más cercanos quedan a 48 px de centro a centro (320 px), así que ninguno le quita lugar al otro. Los que se acercarían más ya se agrupan. No hace falta una excepción.
- **Grafo.** Cada persona a la vista responde en 45 px o más y ningún par compite, en los tres centros que medí (Ereldra, Sorfon y Ashardalon).
- **Lo que sí tapa a alguien son los botones propios.** En el mapa, después de acercar, un marcador puede quedar bajo «Personajes y filtros». En el grafo a 320 px, al centrar en Sorfon, Aldis queda bajo el botón de acercar. Arrastrar lo libera, y en el grafo la lista de abajo también lleva a esa persona. Ya pasaba antes y lo dejé así.

## 14. Lo que conviene saber

- **En apaisado, con el teclado abierto, queda poco lugar:** 90 px para resultados a 844×390 y entre 31 y 75 a 667×375, según lo que haga el navegador. Antes el campo quedaba fuera de la pantalla. El buscador general deja 114 a 667×375.
- **Elegir el centro del grafo a 320 px** deja 107 px con el teclado abierto. No es una lista de resultados, pero es el campo más justo.
- **En tabletas, el calendario sigue con tres filas de controles:** buscador, mes y vistas, e integrantes del grupo. Es la misma página que en escritorio, que esta etapa no debía cambiar. En teléfonos y en apaisado son dos.
- **La vista de mes en el teléfono** tiene sus flechas como encabezado de la grilla. No las conté como una tercera fila de controles.
- **Al cambiar de idioma desde Más,** la hoja queda abierta, ya en el idioma nuevo.

## 15. Lo que no se comprobó en esta parte

- **Teléfonos y tabletas reales, Safari en iOS y Firefox.** Todo es Edge con pantalla táctil simulada.
- **Un teclado real.** Se simuló reduciendo la altura visible. Tampoco se midió qué hace cada navegador para mostrar el campo.
- **El gesto Atrás de Android y el de iOS.** Se probó con el historial del navegador, que es lo que esos gestos usan.
- **La muesca real.** Se simularon sus márgenes en siete pantallas.
- **La fluidez** en un teléfono modesto y los lectores de pantalla táctiles.
- **Los formularios del Taller y el editor del mapa** en teléfono: los recorre su suite, pero no los revisé uno por uno.
- **Las capturas** están en una carpeta temporal, fuera del repositorio: `KIT\work\mobile-ux\shots\`.
