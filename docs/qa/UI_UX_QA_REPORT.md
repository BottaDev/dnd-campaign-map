# Informe de pruebas del rediseño

> 26-12-2026 · Responsable: `qa`, independiente de quienes implementaron. Versión probada: los archivos de trabajo sobre `08e5a0f`, sin cambios durante las pruebas. Versión inicial: `08e5a0f`.
> Hubo tres vueltas: la primera encontró los defectos, la segunda probó las correcciones y la tercera, más corta, los últimos arreglos. Este informe muestra el estado final.
> Cómo se probó: [`QA_TEST_PLAN.md`](QA_TEST_PLAN.md).

## 1. Veredicto

**El rediseño se puede entregar.** No hay defectos críticos, altos ni medios. No se perdió contenido de la campaña, no se rompió ningún enlace y los archivos de `data/` son idénticos a los de antes.

Están corregidos los 14 defectos de la primera vuelta y los tres que anoté en la segunda. **Queda abierto un defecto bajo, Q-18**, que solo aparece en pantallas muy bajas. La versión publicada ya fallaba ahí, y no impide publicar.

De los 55 criterios de las auditorías, 49 se cumplen, 6 se cumplen en parte y ninguno falla por completo.

| | Primera vuelta | Segunda | Final |
|---|---|---|---|
| Defectos medios abiertos | 3 | 0 | 0 |
| Defectos bajos abiertos | 11 | 4 | 1 |
| Criterios cumplidos | 44 de 55 | 48 de 55 | 49 de 55 |

En las dos primeras vueltas di por cumplido AC-41 con una medida equivocada: tomaba toda la sección del grafo, con sus filtros, y no solo el dibujo. Ahora figura en parte.

**Qué confirmó la tercera vuelta:** los arreglos de Q-13, Q-15, Q-16 y Q-17, los de MC-02 y MC-13, el grafo entero en la primera pantalla y el mapa y la barra inferior en ventanas angostas y bajas. También miré lo que está al lado de cada arreglo y no encontré nada roto.

## 2. Resultados

| Qué | Versión inicial | Ahora |
|---|---|---|
| Pruebas del proyecto | pasan | pasan todas (ver la nota) |
| Direcciones abiertas, en los dos idiomas | 642, sin errores | 642, sin errores |
| Enlaces rotos | 0 | 0 de 1.506 |
| Textos de la campaña perdidos | — | 0 de 34.474 |
| Comprobaciones de uso | 37 de 37 | 37 de 37 |
| Pantallas con algo cortado hacia el costado | 0 | 0 de 6.420 |
| Textos con contraste insuficiente | 7 | 0 de 7.020 |
| Textos de menos de 13 px | 866 | 34, todos en el mapa y el grafo |
| Controles sin nombre para lectores de pantalla | 0 | 0 |
| Revisión técnica | en verde | en verde |

Los números de esta tabla son de la segunda vuelta, salvo los de las pruebas del proyecto.

**Nota sobre las pruebas del proyecto.** Las corrió el coordinador sobre los archivos definitivos y yo revisé los registros. El validador no da avisos, pasan las 366 unitarias y pasan las 263 de navegador a la primera. En la corrida anterior habían pasado 259 de 261: las otras dos fallaron porque el sitio que sirve React respondió mal una vez, y al repetir esa parte pasaron las 16 que tiene. También revisé los cambios hechos a las pruebas: ninguno esconde un problema.

**Integridad.** `data/`, `tests/fixtures/`, `support.js` y `vendor/` son iguales a los de la versión inicial. No hay dependencias ni sitios externos nuevos.

## 3. Defectos

Las evidencias están en `KIT\work\qa`, la carpeta temporal de este rediseño, fuera del repositorio: las de la primera vuelta en `after`, las de la segunda en `after15` y las de la tercera en `after16`. Reproduje cada defecto al menos dos veces.

### Abierto

| ID | Gravedad | Defecto | Dónde y cómo | Esperado | Obtenido | Evidencia | ¿Ya estaba? | Responsable sugerido |
|---|---|---|---|---|---|---|---|---|
| Q-18 | Baja | En pantallas muy bajas, la ficha del mapa pierde su parte del medio | Tocar un grupo de acontecimientos a 320 × 256 (lo que queda de una pantalla de 1280 × 1024 con zoom de 400 %) o a 568 × 320 con el aviso «Sin conexión» | Que se vea la lista y se pueda recorrer | La lista mide 0 px en el primer caso y 5 en el segundo. Con el aviso a 640 × 360 y 667 × 375, la ficha de un acontecimiento de título largo muestra de 0 a 6 px del resumen, aunque se llega a todos sus botones. A 480 × 341 tampoco se llega a los tres últimos | `ver.txt`, `card.txt`, `same.txt`, `x\v-320x256-after-group.png` | Sí: la lista tampoco se veía | `mobile-ux` |

**Por qué Q-18 es bajo:** pide una pantalla mínima, o un teléfono chico acostado y sin conexión. Hay salida: *Ocultar* el aviso, enderezar el teléfono, *Acercar para separar* cuando aparece, o la Crónica, que tiene los mismos acontecimientos.

**Causa probable:** la regla que desplaza la ficha entera mira el alto de la ventana y no el del mapa, y no incluye la lista del grupo.

### Corregidos

Q-01 a Q-14 son de la primera vuelta y Q-15 a Q-17, de la segunda. Los repetí con mis propios pasos, no con las comprobaciones de quienes corrigieron.

| ID | Gravedad | Qué era | Estado | Medida de ahora |
|---|---|---|---|---|
| Q-01 | Media | Tocar dos veces *Más* cambiaba el idioma | **Corregido** | 0 de 144 veces, a seis tamaños y en los dos idiomas (antes 18 de 18). *Cerrar* queda donde estaba *Más* |
| Q-02 | Media | El grafo se abría con el título y *Lista / Grafo* tapados | **Corregido** | A la vista en nueve tamaños, sin desplazamiento. Elegir otro centro y abrir un día del calendario siguen llevando a su lugar |
| Q-03 | Media | El mapa perdía el lugar al girar | **Corregido** | Conserva el centro y el tamaño al girar, también después de cuatro idas y vueltas. Solo se corre lo que obliga el borde del mapa. En el recorrido, el marcador señalado sigue a la vista. En el editor, también (Q-15) |
| Q-04 | Baja | Un lector de pantalla leía la tarjeta entera como nombre | **Corregido** | 31 caracteres como máximo en Arcos y 49 en Combates (antes 525) |
| Q-05 | Baja | La ayuda del zoom tapaba la ficha del mapa | **Corregido** | No tapa nada, de 1024 a 1920 px |
| Q-06 | Baja | «Sin conexión» tapaba botones | **Corregido** | Tiene su propia franja. Revisé 17 pantallas en cinco tamaños: no tapa nada y *Ocultar* siempre se alcanza |
| Q-07 | Baja | El editor cartográfico no respetaba los márgenes de la cámara | **Corregido** | Ningún control a menos de 59 px |
| Q-08 | Baja | En alto contraste no se veía lo elegido | **Corregido** | Lo elegido siempre tiene una marca visible, en oscuro y en claro, en 13 pantallas. En los botones es un relleno con contraste de 13,8 o más |
| Q-09 | Baja | Enlaces chicos o pegados | **Corregido** | En los tres lugares informados no queda ninguno. En los compromisos, todos los nombres responden en 44 px o más, a seis tamaños y en los dos idiomas |
| Q-10 | Baja | Ayudas de búsqueda cortadas | **Corregido** | Ninguna cortada, de 320 a 1366 px y en horizontal, en los dos idiomas |
| Q-11 | Baja | Renglones muy separados en una misión | **Corregido** | 21 px entre renglones (antes 34) |
| Q-12 | Baja | «Sesión N» sin un solo aspecto | **Corregido** | Un aspecto por uso: rótulo, enlace o dato dentro de un renglón. Todos los que medí siguen esa regla |
| Q-13 | Baja | Notas con renglones larguísimos | **Corregido** | En 31 pantallas no queda ninguno de más de 80 caracteres (antes, hasta 136), salvo dos o tres notas de *Secuelas de combates* en Ahora, de 81 a 90. Es una excepción decidida y escrita en `DESIGN_SYSTEM.md` |
| Q-14 | Baja | Un paso de Atrás que no hacía nada | **Corregido** | Recargué con ocho paneles abiertos, una y dos veces: Atrás responde a la primera. También al recargar en medio de un recorrido |
| Q-15 | Baja | En el editor cartográfico, el marcador quedaba fuera de la vista al girar el teléfono | **Corregido** | Sigue a la vista con acontecimientos en cuatro tamaños de teléfono y con lugares en dos, también después de moverlo. Si ya estaba fuera antes de girar, no lo trae |
| Q-16 | Baja | A 320 × 568, «Sin conexión» dejaba fuera los últimos botones de la ficha | **Corregido** | La ficha se desplaza con el dedo y se llega a los seis. Con un grupo, a toda la lista |
| Q-17 | Baja | La ficha no entraba a 568 × 320 | **Corregido** | Se ve el resumen y se llega a los seis botones, con y sin el aviso. La lista de un grupo se recorre, salvo con el aviso (Q-18) |

El ícono compartido de «Inconcluso» y «Ambiguo» (AC-11) también está **corregido**: los seis resultados tienen ícono y palabra propios. Lo probé con una copia de los datos.

### Observaciones menores

No las cuento como defectos.

- Con el mapa muy acercado en la computadora, abrir y cerrar un acontecimiento al lado lo deja más chico. La versión publicada conservaba el tamaño, pero la ficha se salía de la pantalla. Me parece mejor ahora. Con una sesión vuelve exactamente igual.
- El grafo entra entero en la primera pantalla desde 768 px de alto, y también a 390 × 844. A 1280 × 720 le faltan 9 px. A 1024 × 768 con una entrada al lado, en español, le faltan 40. En teléfono horizontal se abre mostrando la mitad de arriba: es el costo de dejar a la vista *Lista / Grafo*.
- En teléfono horizontal, los pasos 2 y 3 del recorrido tapan el 37 % de lo que señalan.
- Al pulsar *Ocultar* con el teclado, el foco vuelve al comienzo de la página. Ya era así.
- En las páginas de registro, algunos bloques llevan un ícono en el título (*Compromisos*, *Combates*) y otros la marca ✦. Ya era así.

### Los defectos anteriores al rediseño

Los once están corregidos.

| ID | Qué era | Resultado |
|---|---|---|
| B-01 | La ficha del mapa se salía de la pantalla con el teléfono acostado | Corregido: los seis controles se alcanzan |
| B-02 | Bordes de los campos casi invisibles | Corregido: contraste de 3,8 a 4,0 (antes 1,3 a 1,4) |
| B-03 | Tarjetas leídas enteras por un lector de pantalla | Corregido: de 2.474 a 51 caracteres en Misiones. Arcos y Combates, en la segunda vuelta |
| B-04 | Un acontecimiento descargaba el mapa sin mostrarlo | Corregido: 923 KB en lugar de 1.800 |
| B-05 | El foco no entraba en *Más* | Corregido |
| B-06 | Rótulos que tapaban números en el mapa | Corregido a 1366 y 1920 |
| B-07 | Número chico de los marcadores con poco contraste | Corregido: 5,8 (antes 4,41) |
| B-08 | «No se encontró esta página» sin encabezado | Corregido |
| B-09 | Muy poco lugar para leer con zoom de 400 % | Corregido: 212 px (antes 79) |
| B-10 | Demasiado texto chico | Corregido: 34 textos (antes 866) y 15 tamaños (antes 38) |
| B-11 | La ayuda del zoom encima de la ficha | Corregido en todos los tamaños |

## 4. Criterios de aceptación

### Escritorio y generales

| Criterio | Resultado | Cómo lo sé |
|---|---|---|
| AC-01 Encabezado bajo | Cumple | 48 px a 390 y hasta 63 px desde 768 |
| AC-02 Hasta 10 tamaños de letra | Cumple | 9 definidos. Los sueltos están solo en el grafo |
| AC-03 Separación de letras | Cumple | Una sola, de .06em, y sin versalitas |
| AC-04 Texto de 13 px o más | Cumple | Las excepciones son del mapa y el grafo |
| AC-05 Contraste | Cumple | 0 de 7.020 textos por debajo de 4,5; bordes de campos desde 3,8 |
| AC-06 Dorado distinto de los estados | Cumple | Diferencia de 40,0 con «en curso» y 13,9 con el aviso; se pedía 10 |
| AC-07 Poco dorado que no se pulsa | Cumple | Ninguno en la primera pantalla |
| AC-08 Un solo estilo para plegar, «Sesión N» y etiquetas | Cumple | «Sesión N» tiene un aspecto por uso, como dice `DESIGN_SYSTEM.md` |
| AC-09 Renglones de largo cómodo | **En parte** | Tarjetas, prosa, notas y filas, sí. Quedan dos o tres notas de Ahora, de 81 a 90 caracteres, por decisión de diseño |
| AC-10 Filete de la página continuo | Cumple | Capturas con la página desplazada, a 1366 y 1920 |
| AC-11 Ícono y palabra por resultado de combate | Cumple | Los seis resultados, en los dos idiomas. La victoria se ve destacada |
| AC-20 Primer dato arriba | Cumple | A 121 px; a 70 px en 390 |
| AC-21 Lo esencial en la primera pantalla | **En parte** | Todo a 768, 1366 y 1920. A 390 se ven dos de los cuatro integrantes |
| AC-22 Plazo legible | Cumple | 15 px, con ícono y las palabras del calendario |
| AC-23 Sin huecos entre columnas | Cumple | 26 px como máximo a 1366 y 1920 |
| AC-24 Los cuatro integrantes en una fila | Cumple | Bloque de 242 px a 1366 y de 638 px a 390 |
| AC-25 Largo de Ahora | Cumple | 1,81 pantallas a 1366 y 2,28 a 390 |
| AC-26 Ahora conserva sus enlaces | Cumple | 45 de 45 |
| AC-27 Nada repetido en Ahora | Cumple | Solo vuelve a aparecer «Templo de Sarenrae», dentro de textos del registro |
| AC-30 Crónica: primera tarjeta | Cumple | A 341 px con tres enteras; a 282 px en 390 |
| AC-31 Lo último, primero | Cumple | Abre en la sesión 17 |
| AC-32 Calendario a la vista | Cumple | La grilla empieza a 337 px, con cinco semanas enteras |
| AC-33 La entrada abierta se ve en su lista | Cumple | 63 casos |
| AC-34 Personajes: cuatro en una fila | Cumple | A 1366 y 1920, sin clases cortadas |
| AC-35 «clérigo» marcado en Mortis | Cumple | A 390 y 1366 |
| AC-36 De quién es cada misión | Cumple | 7 del grupo, 6 personales y 1 compartida |
| AC-37 Sin etiquetas que repitan el título | Cumple | Ninguna |
| AC-38 Páginas del grupo | Cumple | *Compromisos* entre 275 y 395 px; apariciones 62, 63, 59 y 54 |
| AC-39 Compromisos en la misión | Cumple | A 601 px como máximo |
| AC-40 Tipo de entrada una vez, sin cortar | Cumple | Diez tipos, dos tamaños, dos idiomas |
| AC-41 Resultados visibles con filtros abiertos | **En parte** | En la Crónica, una tarjeta entera. Del grafo se ve el 35 % a 1366 × 768 y se pedía la mitad (antes, 11 %). A 1440 × 900 se ve el 50 %, y a 1920, el 75 % |
| AC-42 Mapa con el panel abierto | Cumple | Todo se puede pulsar a 1366 y 1920 |
| AC-43 Entrada ancha a 1920 | Cumple | 800 px |
| AC-50 Hasta dos filas de controles | **En parte** | Todas las listas, sí. El calendario tiene tres |
| AC-51 Primera entrada a 300 px o menos en 390 | Cumple | 293 px como máximo |
| AC-52 Página de personaje | Cumple | Primer bloque entre 275 y 344 px |
| AC-60 Direcciones y datos | Cumple | 642 páginas; `data/` idéntica |
| AC-61 Los dos idiomas, sin controles cortados | Cumple | A 390 y 1366 |

**Los dos que el equipo ya conocía** no cambiaron

- **AC-21 a 390:** lo acepto. La fecha, los plazos y la última sesión entran en la primera pantalla. Los otros dos integrantes están con un gesto, y mostrarlos exigiría achicar el texto.
- **AC-50 en el calendario:** lo acepto. El criterio busca que el contenido no quede abajo, y las cinco semanas se ven enteras a 1366 × 768.

### Teléfono y tablet

| Criterio | Resultado | Cómo lo sé |
|---|---|---|
| MC-01 Nada cortado al costado | Cumple | 0 de 6.420 pantallas |
| MC-02 Controles de 44 × 44 | Cumple | Con la excepción prevista de los días del mes a 320 |
| MC-03 Separación entre controles chicos | **En parte** | Solo los días del mes a 320, separados por 3 px |
| MC-04 Lugar libre para leer | Cumple | Ocho tamaños |
| MC-05 El contenido empieza a 300 px o menos | **En parte** | Único caso: Crónica en inglés a 320, a 314 px |
| MC-06 Ficha del mapa alcanzable | Cumple | Los ocho tamaños pedidos, con conexión. Fuera de eso, Q-18 |
| MC-07 Abrir el mapa sin la imagen de 15 MB | Cumple | 1.595 KB. La imagen grande se pide al acercar |
| MC-08 Lugar para desplazarse junto al grafo | Cumple | 78 px como mínimo |
| MC-09 Atrás cierra lo que está abierto | Cumple | Hojas, paneles, fichas, buscador y ayuda |
| MC-10 Barra legible a 320 | Cumple | Los cinco nombres, en los dos idiomas |
| MC-11 Lugar con el teclado abierto | Cumple | 170 px como mínimo, simulado |
| MC-12 Márgenes de la cámara | Cumple | También el editor cartográfico |
| MC-13 Nada cortado en rótulos y ayudas | Cumple | A 320, «De cualquiera» entra entera, con 2 px de margen |
| MC-14 Página estable y liviana | Cumple | Salto de 0,018 como máximo; Ahora pesa 923 KB |
| MC-15 Panel del mapa | Cumple | 48 % de la pantalla |
| MC-16 Gestos y giro | Cumple | Arrastre, pellizco, giro y campos |
| MC-17 Zoom de 400 % | Cumple | 212 px libres en las entradas y 164 en las listas |

## 5. Uso y exploración

**Funcionó bien**

- **Atrás y Adelante** con paneles, fichas, buscador y ayuda, y entre varias entradas seguidas, también después de recargar. El filtro, la búsqueda y la posición se conservan al volver.
- **Giro, cambio de tamaño y cambio de idioma** con algo abierto. Nada queda suelto.
- **Enlaces directos:** *Volver* lleva a la sección.
- **El mapa** al girar, cambiar el tamaño de la ventana, abrir y cerrar una entrada al lado, abrir el panel y mostrar u ocultar el aviso «Sin conexión»: no salta, no deja franjas vacías y no pierde el lugar.
- **Los tres recorridos** completos, en los dos idiomas a 390 y 1366. Salir a mitad de camino devuelve a la pantalla anterior.
- **La bienvenida, los favoritos y el historial.**
- **La actualización desde la versión publicada:** la primera carga ya muestra el diseño nuevo, conserva favoritos e idioma y después funciona sin conexión.
- **El Taller:** un borrador sobrevive a la recarga y la página pública no cambia. No exporté nada a `data/`.

**El editor cartográfico mal centrado** no volvió a aparecer: 0 veces en 88 aperturas en la primera vuelta y 0 en 224 en la segunda, a 390 y 1366, abriéndolo de cuatro formas, una de ellas con conexión lenta. No encontré la causa del fallo anterior, así que no puedo asegurar que esté resuelto.

**Aspecto.** Miré las pantallas en seis tamaños, y en los dos idiomas a 390 y 1366. Sigue pareciendo un códice: el fondo oscuro, el cuero, el dorado, la cinta roja, la inicial iluminada y el marco del mapa siguen ahí. Se lee mejor, y Ahora muestra primero lo urgente. No parece un tablero corporativo.

## 6. Accesibilidad

| Qué | Resultado |
|---|---|
| Contraste | 0 textos bajo el mínimo en 64 pantallas |
| Teclado | Todo se alcanza y el foco siempre se ve |
| Paneles y diálogos | Toman el foco, lo retienen, se cierran con Esc y lo devuelven |
| Encabezados y nombres | Sin saltos y sin controles sin nombre |
| Zoom de 200 % y 400 % | Se puede leer y usar |
| Movimiento reducido | No se anima nada |
| Alto contraste de Windows | Se lee todo y se ve qué está elegido, en oscuro y en claro |

No afirmo que cumpla WCAG por completo: esto es lo que medí.

## 7. Rendimiento

Carga en frío en un teléfono con red lenta, simulado, sin nada más corriendo.

| Página | Contenido principal, antes | Ahora | Descarga, antes | Ahora |
|---|---|---|---|---|
| Ahora | 6,9 s | 5,8 s | 1.000 KB | 923 KB |
| Acontecimiento | 6,5 s | 5,3 s | 1.800 KB | 923 KB |
| Mapa | 9,8 s | 9,5 s | 1.672 KB | 1.595 KB |
| Crónica (primera vuelta) | 6,0 s | 5,6 s | 982 KB | 901 KB |
| Grafo (primera vuelta) | 6,7 s | 5,7 s | 991 KB | 911 KB |

- Las tres primeras son la mediana de 7 cargas de la segunda vuelta; las otras dos, de 5 cargas de la primera.
- **La descarga bajó en las cinco páginas**, y eso no varía. Las correcciones suman 4 KB.
- **Los tiempos varían entre una carga y otra**, y los rangos de antes y de ahora se superponen. En la primera vuelta, con 15 cargas, Ahora dio 6,1 s antes y 5,8 s después. No veo que nada sea más lento, pero la mejora exacta no es segura, sobre todo en el mapa.
- **Lo primero que se dibuja** aparece casi al mismo tiempo que antes. En Ahora dio 2 décimas más en la primera vuelta (3,2 contra 3,0 s) y 5 décimas menos en la segunda (3,2 contra 3,8 s).
- **En el escritorio** (primera vuelta) la diferencia es menor que la variación entre una carga y otra.

## 8. Lo que no pude comprobar

- **Teléfonos y tablets reales, Safari y Firefox.** Todo corrió en Edge, con tamaño y toque simulados. Conviene mirarlo una vez en un iPhone.
- **El teclado y la muesca reales.** Los simulé.
- **Lectores de pantalla.** Revisé lo que reciben, pero no escuché la aplicación con ninguno.
- **El sitio publicado.** Probé una copia servida como en GitHub Pages.
- **Los sitios externos enlazados.** No comprobé que sigan existiendo.

**La tercera vuelta fue acotada:** probé los últimos arreglos y lo que tienen al lado, no toda la aplicación. Para el resto valen la segunda vuelta y las pruebas del proyecto, que se repitieron completas.

**Lo que no repetí en la segunda vuelta**, porque las correcciones no lo tocaron: el paso desde la versión publicada, el rendimiento de la Crónica, el grafo y el escritorio, y la comparación de colores. No exporté nada desde el Taller en ninguna de las tres.

Si se corrige algo más, hay que repetir las pruebas del proyecto y las de la parte tocada antes de publicar.
