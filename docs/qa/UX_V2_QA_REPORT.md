# Informe de pruebas V2 — el códice

> 28-12-2026. Compara la V2 (rama `ux-v2`) con la V1 publicada (`main` @ `805dd2d`). Probaron dos agentes que no habían construido nada, uno el funcionamiento y otro lo visual; después de corregir, el Team Lead repitió las pruebas que se indican.
> Qué cambió: [UX_V2_CHANGELOG.md](UX_V2_CHANGELOG.md). Punto de partida: [UX_V2_AUDIT.md](UX_V2_AUDIT.md).

## 1. Resultado

**Sin defectos críticos, altos ni medios abiertos.** Quedan cinco bajos (sección 6). No se perdió ningún texto de la campaña.

| | Encontrados | Corregidos | Abiertos |
|---|---|---|---|
| Críticos | 0 | – | 0 |
| Altos | 4 | 4 | 0 |
| Medios | 6 | 6 | 0 |
| Bajos | 17 | 12 | 5 |

Todo se probó en Chromium, con pantallas y dedos emulados. **No se probó** en Safari, en Firefox, en un teléfono de verdad ni con un lector de pantalla.

## 2. Antes y después

![Escritorio: Ahora, Personajes y Misiones](../images/ux-v2/comparacion-escritorio-1.jpg)

![Escritorio: Sesiones, un combate y una ficha](../images/ux-v2/comparacion-escritorio-2.jpg)

![Teléfono](../images/ux-v2/comparacion-telefono.jpg)

## 3. Cuánto hay que leer

Palabras dibujadas, contadas una por una con el mismo script en las dos versiones: 18 páginas, sin abrir nada.

| | Escritorio 1440 × 900 | Teléfono 390 × 844 |
|---|---|---|
| Primera pantalla | 2.327 → 1.814 (**−22 %**) | 1.699 → 1.319 (**−22 %**) |
| Página entera | 5.712 → 2.953 (**−48 %**) | 5.419 → 2.692 (**−50 %**) |
| Largo sumado, en pantallas | 48,8 → 30,7 (**−37 %**) | 57,9 → 37,5 (**−35 %**) |

| Página, en el teléfono | Palabras en toda la página | Largo en pantallas |
|---|---|---|
| Personajes | 272 → 45 | 4,4 → 1,2 |
| Ficha de Ereldra | 569 → 151 | 6,2 → 2,1 |
| Ficha de Sorfon | 441 → 119 | 5,1 → 1,7 |
| Un combate | 634 → 198 | 4,8 → 2,8 |
| Un arco | 508 → 160 | 4,0 → 1,5 |
| Una misión | 384 → 123 | 3,2 → 1,8 |
| Ahora | 235 → 170 | 2,1 → 2,2 |

**Donde subió:** la Crónica (377 → 428 palabras y 4,3 → 5,2 pantallas), la ficha de un hecho (171 → 194) y la lista de combates (34 → 41). La Crónica es más larga porque cada día es un panel y los giros llevan su marca; a cambio, la guía de días lleva a cualquiera con un toque.

## 4. Ocho tareas, desde Ahora

Toques y pantallas que hay que bajar hasta ver la respuesta. Son interacciones contadas; **no se midieron segundos ni personas**.

| | Tarea | Teléfono: antes → después | Escritorio: antes → después |
|---|---|---|---|
| 1 | Próximo compromiso que vence | 0 / 0 → 0 / 0 | 0 / 0 → 0 / 0 |
| 2 | Dónde está Sorfon | 0 / 0,27 → 0 / 0,13 | 0 / 0 → 0 / 0 |
| 3 | Misiones de Ereldra, en su tarjeta | 1 / 0,96 → 1 / 0,83 | 1 / 0,01 → **1 / 0,40** |
| 3b | Lo mismo, en su ficha | 2 / 0 → 2 / 0 | 2 / 0 → 2 / 0,02 |
| 4 | Una relación de Ereldra | 2 / 0 → 2 / 0 | 2 / 0 → 2 / 0,02 |
| 5 | Resultado de un combate | 2 / 0 → 2 / 0 | 2 / 0 → 2 / 0 |
| 6 | Quién cayó en cautiverio | 1 / 1,32 → **0 / 1,19** | 0 / 0,47 → 0 / 0,40 |
| 7 | Resumen de la última sesión | 1 / 0,84 → 1 / 0,51 | 1 / 0 → 1 / 0 |
| 8 | Un hecho viejo, con el buscador | 2 y 7 letras / 0 → igual | 2 y 7 letras / 0 → igual |
| 8b | El mismo, recorriendo la Crónica | 1 / 2,44 → 2 / 0 | 1 / 2,09 → 2 / 0 |

**Peor en un caso:** en escritorio, las misiones de Ereldra en su tarjeta quedan 0,4 pantallas más abajo, porque los retratos son más grandes y los compromisos van primero.

## 5. Qué se ejecutó

| Prueba | Resultado |
|---|---|
| `npm test` (validador y pruebas de lógica) | 408 de 408 |
| Suites de navegador (página entera, calendario, arcos, combates, grafo, Ahora y Taller) | 284 de 284 ‡ |
| Barrido de 60 vistas en 9 tamaños (320 a 1920 px, vertical y acostado) y en inglés en 3: desbordes, textos cortados, títulos partidos, errores | 720 vistas sin desbordes ni errores; un nombre partido a 320 px (B-1) |
| Recorrido de todas las fichas, en los dos idiomas | 233 fichas y 606 pestañas, en 4 vueltas, sin errores † |
| Textos de la campaña: los de la V1 siguen en la V2 | 1.501 en inglés y 1.254 en español, ninguno falta † |
| Datos: diferencias con la V1 | Solo los campos nuevos `short` y `emblem` † |
| Pestañas: ratón, flechas, dirección, Volver | 52 de 52 † |
| Teclado: recorrido de 24 páginas en 2 tamaños | Foco siempre visible y nunca tapado † |
| Contraste de texto | 5.745 textos medidos en dos tamaños; ninguno visible por debajo de AA |
| Colores forzados (alto contraste) | Legible, en claro y en oscuro |
| Movimiento | El más largo, 260 ms; con movimiento reducido, ninguno † |
| Sin conexión, las tres visitas guiadas y el Taller | Funcionan † |

† Lo hizo el agente de funcionamiento **antes** de las últimas correcciones. No se repitió entero; las suites de navegador, que sí corrieron al final, cubren una parte.

‡ Sobre `da6c006`. Después solo cambió el fondo de una etiqueta (el contraste se midió con ese cambio) y se repitieron las suites de arcos y combates.

### Rendimiento

Carga en frío, 390 px, procesador frenado 4×, mediana de 5, las dos versiones alternadas.

| | Contenido principal visible | Elementos en la página |
|---|---|---|
| Ahora | 436 → 436 ms | 776 → 722 |
| Personajes | 492 → 488 ms | 840 → 422 |
| Ficha de Sorfon | 692 → 672 ms | 2.774 → 663 |
| Crónica | 472 → 428 ms | 1.445 → 1.554 |

Son diferencias dentro del ruido de la medición: **la carga no mejoró ni empeoró**. Los corrimientos de diseño no pasan de 0,003.

- **Respuesta a un toque:** abrir la ficha de Ereldra, 88 → 64 ms; abrir un hecho, 48 → 64 ms; ir a la Crónica, 72 → 80 ms; cambiar de pestaña, de 40 a 64 ms.
- **Desplazamiento:** ningún cuadro lento.
- **Peso comprimido:** el código pasó de 393 a 437 KB y todo lo que se guarda sin conexión, de 828 a 872 KB. El plan ponía 430 de tope para el código y **no se cumplió**: se subió a 450 y ahora lo controla una prueba.
- **Dependencias nuevas:** ninguna.
- **Primera visita:** el contenido principal se marca más tarde que antes (Ahora, 436 → 764 ms) porque lo más grande de la pantalla pasó a ser la tarjeta de bienvenida †.

## 6. Hallazgos

### Altos (corregidos)

| | Qué pasaba | Cómo quedó |
|---|---|---|
| A-1 | Cassandra figuraba como «Murió», aunque Pike la trajo de vuelta | Dice «Pike la trajo de vuelta · S13»; el combate conserva su desenlace |
| A-2 | En Ahora, el desenlace de un combate llevaba al lado la sesión de lo que se supo después | Cada cosa con su sesión |
| A-3 | En el teléfono, los títulos de las pestañas se partían letra por letra | El título nunca se parte; baja lo de al lado |
| A-4 | Las tiras de pestañas no avisaban que seguían | Una flecha sobre el borde avisa y las corre |

### Medios (corregidos)

| | Qué pasaba | Cómo quedó |
|---|---|---|
| M-1 | Con el teléfono acostado, lo que vence quedaba fuera de la primera pantalla | Entra entero a 844 × 390; lo controla una prueba |
| M-2 | La tarjeta abierta de un miembro empezaba por un párrafo | Empieza por sus compromisos y objetivos; el texto va al final, plegado |
| M-3 | Las pestañas de un combate no quedaban a la vista al bajar | Se pegan bajo la barra, como en las demás fichas |
| M-4 | A 320 px, una pestaña se pasaba 22 px de ancho | Sin desbordes |
| M-5 | Los resúmenes de misión largos se mostraban enteros | Empiezan y se abren en su lugar |
| M-6 | Muchos personajes compartían la misma inicial | Dos letras, o su emblema |

### Bajos

**Corregidos:** orden de los títulos; vínculo de cada pestaña con su contenido; números en las pestañas de un combate; especies registradas como «??»; «NPC» y «PNJ» mezclados; marcos sin explicar en el glosario; colores forzados; la cinta que tapaba un retrato; cabeceras desparejas en el teléfono; la guía de días que no marcaba el actual; deidades dibujadas como letras en el grafo; contraste justo del estado sobre una cabecera de color.

**Abiertos:**

| | Qué pasa | Por qué queda |
|---|---|---|
| B-1 | A 320 px, «Haftifaflmorhen» se parte en dos renglones en Ahora | Tiene 15 letras y tres tarjetas por fila; se lee entero |
| B-2 | La rueda del mes marca el día 11 y en el centro dice «Día 40» | Son el día del mes y el de la campaña. Se explica al pasar el puntero, pero no en un teléfono |
| B-3 | La Crónica compacta es más larga que antes | Ver la sección 3 |
| B-4 | El código pesa 7 KB más que el tope que se había puesto el plan | La carga no lo nota; el tope nuevo se controla solo |
| B-5 | Las sesiones sin crónica ocupan un lugar vacío en la estantería | Es a propósito: muestran que falta algo |

## 7. Criterios de aceptación

| Criterio | Estado |
|---|---|
| Módulos que se distinguen entre sí | Cumple: cada sección tiene su pieza propia |
| Lo que vence se reconoce de inmediato | Cumple: el plazo y de quién es están en la primera pantalla en los 10 tamaños medidos. Las cuatro exigencias también, salvo a 320 × 568, donde la última fila queda detrás de la barra, y a 667 × 375, por 7 px |
| Sin párrafos largos de entrada | Cumple, salvo en la ficha de un hecho y en el resumen de una sesión, que son el lugar para leer |
| Pestañas reales en las fichas | Cumple: seis tipos de ficha, con dirección propia |
| Una categoría de personajes por vez | Cumple; el buscador cruza todas |
| Las animaciones no demoran | Cumple: hasta 260 ms, sin bloquear toques |
| Composición propia para el teléfono, sin desbordes | Cumple de 320 px en adelante |
| Todo el contenido narrativo sigue disponible | Cumple |
| Sin regresiones críticas ni altas | Cumple |

## 8. Pendiente

- Mirarlo en un iPhone y en un Android de verdad, sobre todo las tiras de pestañas y el gesto de volver.
- Una pasada con VoiceOver o TalkBack.
- **Para que el DM confirme:** dos nombres cortos de compromisos que propuso el equipo, «La forja de almas» y «El Barûk-Kazad».
