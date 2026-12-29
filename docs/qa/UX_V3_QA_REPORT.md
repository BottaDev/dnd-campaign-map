# Informe de pruebas V3 — pulido final

> 29-12-2026. Compara la V3 (rama `ux-v3`) con la V2 publicada (`main` @ `e28740f`). Probaron dos agentes que no habían construido nada, uno el funcionamiento y otro lo visual. Después de corregir, el Team Lead repitió las pruebas que se indican.
> Qué cambió: [UX_V3_CHANGELOG.md](UX_V3_CHANGELOG.md). Punto de partida: [UX_V3_AUDIT.md](UX_V3_AUDIT.md).

## 1. Resultado

**Sin defectos críticos, altos ni medios.** Los datos de la campaña no cambiaron.

| | Encontrados | Corregidos | Abiertos |
|---|---|---|---|
| Críticos, altos y medios | 0 | – | 0 |
| Bajos | 21 | 14 | 7 |

De los 21, seis ya estaban en la versión publicada, en todo o en parte.

**Dónde se probó:** Chromium, con pantallas y dedos emulados, y Safari en el simulador de iPhone 17e (iOS 27.2). **No se probó** en Firefox, en un teléfono físico, en Android, con un lector de pantalla ni con Lighthouse o axe: no están instalados, y bajarlos necesita permiso.

## 2. Antes y después

![Escritorio, 1280 × 800: Ahora, Personajes y las relaciones de Sorfon](../images/ux-v3/comparacion-escritorio.jpg)

![Teléfono, 390 × 699: lo mismo](../images/ux-v3/comparacion-telefono.jpg)

## 3. Ahora, en menos lugar

| Pantalla | Alto antes del grupo | Bloque del grupo a la vista |
|---|---|---|
| Notebook, 1280 × 800 | 557 → 373 px (**−33 %**) | 46 % → **100 %** |
| iPhone en Safari, 390 × 699 | 551 → 350 px (**−36 %**) | 5 % → **84 %** |
| iPhone acostado, 844 × 280 | 456 → 233 px (**−49 %**) | 0 → 0 % |

El pedido era de 15 a 20 % en los módulos de arriba. En el teléfono, parte de la mejora viene de pasar los contadores debajo del grupo.

## 4. Once tareas, desde Ahora

Toques / pantallas que hay que bajar hasta ver la respuesta. Son interacciones contadas por un script: **no se midieron personas ni segundos**.

| | Tarea | iPhone (390 × 699) | Escritorio (1440 × 900) |
|---|---|---|---|
| 1 | Día actual | 0 / 0 → igual | 0 / 0 → igual |
| 2 | Próximo vencimiento | 0 / 0 → igual | 0 / 0 → igual |
| 3 | Dónde está Sorfon | 0 / 0,50 → **0 / 0** | 0 / 0,01 → **0 / 0** |
| 4 | Misiones de Ereldra | 1 / 1,09 → **1 / 0,79** | 1 / 0,26 → **1 / 0** |
| 5 | Quién cayó en cautiverio | 0 / 1,72 → **0 / 1,22** | 0 / 0,39 → **0 / 0,12** |
| 6 | Resultado de un combate | 2 / 0 → igual | 2 / 0 → igual |
| 7 | Quién es la madre de Sorfon | 2 / 0,50 → **1 / 0,56** | 2 / 0,01 → **1 / 0** |
| 8 | Resumen de la última sesión | 1 / 0,87 → **1 / 0,32** | 1 / 0 → igual |
| 9 | Un personaje, con el buscador | 1 y 3 letras → igual | 1 y 3 letras → igual |
| 10 | Cambiar cómo se ve el directorio | 2 / 0 → igual | 2 / 0 → igual |
| 11 | Volver sin perder el lugar | Vuelve al mismo lugar → igual | Se corría 71 px → **vuelve al mismo lugar** |

## 5. Qué se ejecutó

| Prueba | Resultado |
|---|---|
| `npm test` (validador y pruebas de lógica) | 416 de 416 |
| Suites de navegador: página, Taller, calendario, arcos, combates, grafo y Ahora | 299 de 299 ‡ |
| Contadores, orden, tarjetas y descansos de Ahora, con cada una de las 11 sesiones registradas como si fuera la última | Correcto en los dos idiomas † |
| Preferencia de vista: 16 casos guardados en 3 tamaños, y con el almacenamiento bloqueado | Correcto † |
| Las 55 personas, en las tres vistas y en 2 tamaños | Todas se alcanzan † |
| Búsqueda y filtros: 168 combinaciones | Las mismas personas que en la V2 † |
| Vínculos: 114 puntas, 17 mapas y 104 enlaces del resumen contra los datos | Ninguno falta, sobra, está al revés ni parece seguro si es dudoso † |
| Retratos de prueba: buenos, ausentes, mal formados, truncados y lentos | Nada se corre; debajo quedan las letras o el emblema † |
| Enlaces directos: 616 en 2 tamaños, y 34 inválidos | Sin errores † |
| Sin conexión, y pasar de la V2 instalada a la V3 | Funciona † |
| Teclado, foco, nombres y estados, colores forzados, movimiento reducido | Correcto † |
| Contraste: 700 textos | Todos cumplen. Un «?» del mapa de Mortis queda en el límite † |
| Superficies táctiles a 390 px: 553 | Todas de 44 px o más † |
| Contenido extremo: 5 y 6 miembros, nombres larguísimos, sin sesiones, sin relaciones, sin archivos opcionales | Sin errores ni desbordes, salvo lo de la sección 6 † |
| Revisión visual: 12 secciones en 10 tamaños y 14 fichas en 6 | Sin desbordes † |

† Lo hicieron los agentes **antes** de las últimas correcciones, que son chicas. No se repitió entero; las suites de navegador, que sí corrieron al final, cubren una parte.

‡ La corrida completa dio 298 de 299: la que falló era una comprobación nueva mal escrita, y se corrigió. Después cambió una línea del mapa de vínculos y se repitieron las pruebas del grafo y de los personajes.

### Safari, en el simulador

| | Resultado |
|---|---|
| Último resultado del buscador, con el teclado abierto | Se alcanza y se ve entero |
| Ahora | Los cuatro miembros en la primera pantalla, con su lugar |
| Personajes, mapa de vínculos y grafo | Bien; nadie queda debajo de los botones |
| Acostado | Nada invade la muesca; la ficha muestra contenido de entrada |
| Contadores, «+3 más», pasar de la V2 a la V3 | Bien; alcanza con recargar una vez |

### Rendimiento

Carga en frío, 390 px, procesador frenado 4×, las dos versiones alternadas.

| | Antes | Después |
|---|---|---|
| Ahora se puede leer (mediana de 9) | 743 ms | **606 ms** |
| La ficha de Sorfon se puede leer (mediana de 9) | 594 ms | 596 ms |
| Corrimientos de diseño | hasta 0,003 | hasta 0,003 |
| Elementos en Ahora / Personajes | 722 / 422 | 723 / 412 |
| Peticiones en Ahora | 73 | 73 |
| Código comprimido | 437 KB | 447 KB (tope: 450) |
| Todo lo que se guarda sin conexión | 872 KB | 882 KB (tope: 900) |

**El indicador de «contenido principal» (LCP) no sirve para comparar acá.** En Ahora dio de 440 a 456 ms antes y de 652 a 756 después en tres tandas, y 380 en las dos versiones en una cuarta. En esa cuarta tanda se comprobó qué medía: la textura del fondo, no el contenido. Por eso se midió cuándo se puede leer.

| Hasta que se lee, a 390 × 699 | Antes | Después |
|---|---|---|
| Cambiar de sección | 137–154 ms | 7–11 ms |
| Abrir una ficha | 104–106 ms | 80 ms |
| Volver a la lista | 202 ms | 70 ms |
| Cambiar de pestaña | 93–109 ms | 70–80 ms |
| Abrir un panel | 120–126 ms | 88–90 ms |
| La tarjeta de un marcador del mapa | 125 ms | 158 ms |

Lo midió el equipo que hizo el cambio, en su rama. La tarjeta del mapa es lo único que tarda más en llegar a su opacidad plena, pero ya se lee a los 12 ms; antes, a los 66.

## 6. Hallazgos

QV: los encontró el agente visual. QF: el de funcionamiento. QP: también él, pero ya estaban en la versión publicada.

### Corregidos

| | Qué pasaba | Cómo quedó |
|---|---|---|
| QF-1 | En la ficha de Percy, Ripley figuraba como «Su vieja 'socia'»; el registro sigue «nunca por voluntad de él» | Dice «Enemistad». Un texto que se desdice nunca se recorta |
| QF-2 | Con más de 12 vínculos, el mapa no avisaba que faltaban personas | Lo dice al pie. Hoy no le pasa a nadie |
| QF-5 | En *Detallada*, algunas frases quedaban en nada: «El coro» | Muestra un poco más de la nota |
| QF-6 | A 360 px, dos contadores medían 42,5 px de alto | 44 px |
| QP-3 | Tocar «Crónica» arriba, ya en Ahora, no volvía arriba | Vuelve |
| QV-1, QV-3 | Dos fundidos juntos en el mapa de vínculos; Misiones y Personajes todavía aparecían de a poco | Uno solo; las secciones están de entrada |
| QV-2, QV-10 | Un encabezado de Ahora, 3 px más arriba que los otros; «Día 39», fuera de renglón | Alineados |
| QV-4, QV-5 | Con retrato, una deidad o una criatura se distinguían solo por el color | Conservan su marco |
| QV-6, QV-7, QV-9 | A 320 px se tocaban sellos y retratos; «· S15» quedaba solo en un renglón | Separados; la sesión va con su palabra |

### Abiertos

| | Qué pasa | Por qué queda |
|---|---|---|
| QV-8 | A 320 px, «Haftifaflmorhen» se parte en Ahora | Ya pasaba. En la Galería se corrigió |
| QV-11 | A 320 px y en inglés, el botón del grafo baja a otra línea | No tapa nada |
| QF-3, QF-4, QP-4 | Agrandando solo la letra al 200 %, se encima el mapa de vínculos y las pestañas de arriba, y Ahora se pasa 28 px | El zoom normal al 200 % funciona. La lista al lado del mapa se lee igual |
| QP-1 | Con un quinto miembro, las misiones viejas dejan de contar como «del grupo» y pasan a cada uno | Ya pasaba. **Hay que resolverlo si alguien se suma al grupo** |
| QP-2 | En escritorio, si te alejás en la lista y cerrás la ficha, la lista vuelve hasta su tarjeta | Ya pasaba y es a propósito |

## 7. Criterios de aceptación

| Criterio | Estado |
|---|---|
| El grupo en la primera pantalla | Cumple en la notebook; en el iPhone se ven lugares, nombres y clases, no los números |
| Tres modalidades distintas, que se recuerdan | Cumple |
| Sin retrato, o con uno roto, la figura está completa | Cumple |
| Los vínculos se entienden sin abrir el grafo; nada dudoso parece seguro | Cumple |
| Último resultado alcanzable con el teclado abierto | Cumple, con el teléfono vertical |
| Se lee desde el primer cuadro | Cumple |
| Sin desbordes, sin dependencias nuevas, código ≤ 450 KB, datos intactos | Cumple. Quedan 3 KB libres |

**Límite conocido:** con el iPhone acostado, el teclado y las barras de Safari casi no dejan lugar para los resultados del buscador. Al cerrar el teclado se ven a pantalla completa.

## 8. Pendiente

- Mirarlo en un iPhone y en un Android de verdad, y una pasada con VoiceOver o TalkBack.
- **Para el DM:** qué retratos quiere sumar y con qué permiso; de dónde salieron los cuatro símbolos de clase; y si están bien los nombres cortos «La forja de almas» y «El Barûk-Kazad».
- Quedan 3 KB del tope de código: lo próximo que se agregue va a pedir subirlo o recortar algo.
