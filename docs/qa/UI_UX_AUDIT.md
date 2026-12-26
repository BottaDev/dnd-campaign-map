# Auditoría UI/UX del estado inicial

> 24-12-2026. Estado auditado: `main` @ `08e5a0f`, sin cambios. Autor: `ux-auditor`.
> La medición de teléfonos y tabletas (320–1024 y apaisado) está en `MOBILE_UX_REPORT.md`; la línea base funcional, de accesibilidad y de rendimiento, en `QA_TEST_PLAN.md`. Acá están la jerarquía, la densidad, la lectura, la consistencia y el uso en la mesa.

## 1. En pocas palabras

La aplicación tiene identidad, contenido honesto y buenas piezas. **No encontré ningún defecto que bloquee (P0).** Lo que falla se repite en casi todas las pantallas:

1. **Lo útil empieza tarde.** En una notebook de 1366×768, la Crónica muestra una sola tarjeta entera y el calendario no muestra ningún día.
2. **Lo último no está a mano.** En la Crónica, «Recientes primero» abre con la sesión 12. La sesión 17 aparece 10 pantallas más abajo.
3. **Lo urgente se ve menos que lo demás.** El único plazo registrado está escrito en gris, a 13 px.
4. **El dorado ya no distingue nada.** Marca enlaces, títulos, etiquetas, íconos y adornos por igual.
5. **Las fichas ponen el archivo completo antes que lo vigente.** Los compromisos de Ereldra están a 9,5 pantallas.

## 2. Cómo se midió

- Copia del estado inicial servida en `127.0.0.1:5501`, con Edge manejado por Playwright, en 390×844, 1366×768 y 1920×1080. En español; el inglés se capturó en 18 pantallas a 390 y 1366.
- Cada hallazgo separa **Medido** (números, selectores, capturas) de **Juicio** (mi lectura).
- «y» es la distancia en píxeles desde el borde superior de la página hasta el elemento. «Pantallas» es la altura total dividida por la altura visible.
- Prioridades: **P0** bloquea · **P1** impide el objetivo del rediseño · **P2** molesta o confunde · **P3** detalle.
- Capturas, en `KIT`, la carpeta temporal de este rediseño (no están en el repositorio):
  - `ANTES` = `KIT\before\`
  - `SHOTS` = `KIT\work\ux-auditor\shots\`

Sin desborde horizontal ni errores de consola en 24 rutas, a 390, 1366 y 1920, en español y en inglés (144 cargas, medido contra `.cc-main` y `.cc-detail`).

## 3. Qué necesita alguien en la mesa

Una consulta durante la partida dura segundos. Estas son las preguntas que la aplicación debería contestar sin leer una página entera, y cuánto cuestan hoy a 1366×768:

| Pregunta | Dónde se contesta hoy | Costo medido |
|---|---|---|
| ¿Qué día es y dónde está cada uno? | Ahora, primer bloque | y=287. Bien, después de un encabezado de 135 px |
| ¿Qué vence y cuándo? | Ahora, compromisos | y≈490, en gris de 13 px |
| ¿Qué pasó la última vez? | Ahora («Cómo terminó», cortado un 61 %), Resumen, Crónica | Un toque, o 10,1 pantallas de desplazamiento en la Crónica |
| ¿Qué le debo a quién? (un personaje) | Al final de su ficha | De 5520 a 6240 px: hasta 9,5 pantallas |
| ¿Quién era este PNJ? | Buscador global | Dos acciones. Bien |
| ¿Esta misión es mía o del grupo? | No se dice en Misiones | Hay que abrirla o ir a Ahora |
| ¿Quién ganó aquel combate? | Combates | Una pantalla. Bien, pero la victoria se ve apagada |

## 4. Números por pantalla

Inicio del primer contenido útil (y) · elementos enteros en la primera pantalla · largo en pantallas:

| Pantalla | 390×844 | 1366×768 | 1920×1080 |
|---|---|---|---|
| Ahora | 134 · 2 de 8 bloques · 3,1 | 287 · 3 de 8 · 3 | 287 · 3 de 8 · 2,1 |
| Crónica | 409 · 3 de 97 · 19,9 | **576 · 1 de 97** · 22 | 576 · 3 · 14,8 |
| Calendario | 667 (agenda) | **742 · 0 días** · 2,5 | 742 |
| Sesiones | 311 · 3 de 11 | 468 · 2 de 11 | 468 · 4 |
| Misiones | 363 · 2 de 21 · 4,8 | 470 · 2 de 21 · 4,6 | 470 · 4 |
| Personajes | 311 · 4 de 55 | 414 · 6 de 55 | 414 · 18 |
| Lugares | 311 · 7 de 27 | 452 · 6 de 27 | 452 · 13 |
| Arcos | 265 · 3 de 6 | 422 · 2 de 6 | 422 · 4 |
| Combates | 265 · 2 de 2 | 422 · 2 de 2 | 422 · 2 |

`MOBILE_UX_REPORT.md` mide el inicio desde otro elemento (el primer enlace o dato del contenido, no la primera ficha entera). Por eso algunos números difieren: 159 en Ahora y 525 en el calendario, a 390.

El largo de la Crónica es aproximado: el navegador estima el alto de lo que no dibujó. `qa` midió unas 20 pantallas a 1366.

La página mide 840 px (752 útiles) tanto a 1366 como a 1920: el 61 % y el 44 % de la ventana.

Fichas (inicio del texto · largo en pantallas a 1366 / 390):

| Ficha | Inicio a 1366 | Largo |
|---|---|---|
| Miembro del grupo (Mortis) | 269–282 | **10,5 / 10,1** |
| Lugar (Vasselheim; Whitestone) | 356 | 9,9 / 10,3; 1,2 / 1,2 |
| Sesión 17 | 353 | 6,9 / 7 |
| PNJ (Pike) | 269–282 | 6,4 / 6 |
| Misión (Cassandra) | 365 | 6,1 / 6,6 |
| Arco | 415 | 5,6 / 5,9 |
| Deidad (La Reina Cuervo) | 269–282 | 4,4 / 4,3 |
| Resumen de la sesión 17 | 564 | 3,3 / 3,1 |
| Combate | 323 | 2,7 / 2,7 |
| Acontecimiento | 403 | 2,1 / 2 |
| Compromiso | 402 | 2 / 1,8 |

## 5. Pantalla por pantalla

| Pantalla | Qué se necesita en la mesa | Qué estorba | Hallazgos |
|---|---|---|---|
| Ahora | Fecha, plazos, dónde está cada uno, cómo terminó | Plazo apagado, hueco de 199×362 px, tarjetas con 6 a 9 datos de igual peso, datos repetidos | A-04 A-05 A-06 A-07 |
| Crónica | Lo último, y encontrar un hecho | Seis bandas antes de la primera tarjeta; lo último queda en el puesto 50 | A-01 A-02 A-20 A-21 |
| Calendario | Ver el mes y abrir un día | A 1366×768 el mes empieza fuera de la pantalla | A-03 A-20 |
| Sesiones | Abrir la última y repasarla | La última está al final; la tarjeta cuenta cómo empezó | A-17 A-28 A-29 |
| Misiones | Qué está abierto y de quién es | No dice de quién es; «En curso» 14 veces; textos cortados | A-11 A-18 |
| Personajes | Reconocer al grupo, buscar un PNJ | La clase se corta; Sorfon queda en una fila aparte | A-10 |
| Grafo | Quién es quién respecto de alguien | El dibujo es bueno. Los filtros lo empujan fuera de la pantalla | A-21 |
| Lugares | Ubicar un sitio y qué pasó ahí | El índice es bueno. Las fichas grandes son listas largas | A-19 |
| Arcos | En qué está cada historia | «Activo» en las 6; resumen cortado | A-11 |
| Combates | Quién ganó y cómo quedó cada uno | La victoria parece archivada; retirada con ícono de espera | A-12 A-27 |
| Mapa | Dónde pasó algo, por dónde viajaron | El panel tapa el botón «+»; un rótulo tapa un marcador | A-23 |
| Guardados | Volver a una ficha | Nada importante; el estado vacío explica qué hacer | — |
| Buscador global | Encontrar cualquier cosa por el nombre | Funciona bien. El foco se dibuja dos veces | A-30 |
| Ayuda y glosario | Entender un ícono | Funciona bien | — |
| Bienvenida y recorridos | Aprender sin estorbar | Funcionan. En el paso 2 falta parte del marco | A-30 |
| Más | Llegar al resto de las secciones | Funciona. A 390 queda una celda vacía | — |
| Taller (pasada rápida) | Cargar una sesión | Pestañas en dos renglones a 1366 | A-31 |
| Fichas | Lo vigente primero, después la historia | Listas completas antes de lo vigente; tipo repetido | A-08 A-09 A-16 a A-19 A-22 A-27 |

## 6. Hallazgos

### P1

#### A-01 · El mismo encabezado alto abre todas las secciones
- **Dónde:** todas las listas, ≥720 px. También se repite en la página izquierda cuando hay una ficha abierta.
- **Medido:** `.cc-sechead` ocupa 135 px (48 a 390): antetítulo «Bund Der Vier» de 12,5 px, título de 56 px, frase y adorno. Sumado al margen y a los controles, el contenido empieza entre 414 y 742. El grafo ya arranca desplazado 229 px para saltearlo.
- **Juicio:** la primera vez da carácter; en la consulta número treinta es espacio perdido.
- **Propuesta:** una sola banda: título de 36–40 px a la izquierda, dato útil al lado («14 en curso · 21 registradas») y los controles en el mismo renglón o el siguiente. Conservar un adorno pequeño. Con ficha abierta, solo el título.

#### A-02 · «Recientes primero» no muestra lo más reciente
- **Dónde:** Crónica por día. Captura: `ANTES\chronicle-1366.png`.
- **Medido:** el día 40 reúne 66 de los 97 acontecimientos, de las sesiones 12 a 17. Dentro del día se respeta el orden registrado, así que la primera tarjeta es «La forja de Tyr» (sesión 12). El primer acontecimiento de la sesión 17 es la tarjeta 50: y=7113 a 1366 (10,1 pantallas) y 6435 a 390 (8,9).
- **Impacto:** quien quiere repasar la última partida cree que falta.
- **Límite:** `tests/order.test.js` exige que dentro de cada grupo se respete el orden registrado. No propongo cambiarlo.
- **Propuesta:** cuando un día reúne varias sesiones, dividirlo con subtítulos de sesión plegables, la última abierta y las demás con título y cantidad. La agenda del calendario ya lo resuelve así. Dentro de cada sesión el orden no cambia. Que los subtítulos vayan de la última a la primera requiere decisión (DL-3).

#### A-03 · A 1366×768 el calendario no muestra ningún día
- **Medido:** la grilla del mes empieza en y=742 y la pantalla termina en 768. Antes hay seis bandas: encabezado, «Ponete al día / Encontrá algo / ¿Cómo funciona?», buscador, modos, mes y vista. Captura: `ANTES\calendar-1366.png`.
- **Propuesta:** en modo calendario, quitar los accesos rápidos (A-20) y unir los modos con la navegación del mes. Meta: el mes entero visible.

#### A-04 · Ahora deja un hueco y ordena por columnas, no por urgencia
- **Medido (1366):** compromisos mide 338 px de alto y Última sesión, a su lado, 139: queda un hueco de unos 199×362 px. Recordatorios recién aparece en y=1472. Ensanchar la página a 1160 px **no lo corrige**: pasan a 298 y 139 (`SHOTS\pr-now-1160.png`).
- **Propuesta:** a la izquierda, compromisos; a la derecha, recordatorios y debajo Última sesión. Después el grupo en una fila de cuatro.

#### A-05 · El único plazo registrado es de lo menos visible
- **Medido:** «Ereldra · Plazo: ≈ Día 41 · Vence alrededor del día siguiente; la hora no está registrada» está a 13 px en `--muted`, el mismo estilo que «Sin plazo conocido». Los títulos de los compromisos sin plazo, justo debajo, van en negrita clara.
- **Propuesta:** el plazo como primer dato del bloque, a 15–16 px, con ícono y tono de aviso, sin cambiar sus palabras (`dueText` / `leftText` del calendario). Los que no tienen plazo, en una lista más discreta. «Urgente» solo puede significar «tiene un plazo registrado»: los datos no guardan prioridades.

#### A-06 · Las tarjetas del grupo en Ahora tienen demasiado y repiten
- **Medido:** el bloque mide 670 px a 1366 y 1175 a 390. La pantalla suma 753 palabras y 51 enlaces. Se repiten «Situación actual» ×5, «Objetivo personal» ×6, «Templo de Sarenrae» ×6 y «Ashardalon» ×7. El lugar de cada uno está arriba y otra vez en su tarjeta. Textos cortados: Cómo terminó −61 %, Ereldra −38 %, Sorfon −38 %. Fondos vacíos de 72 px (Ayante) y 46 px (Mortis).
- **Propuesta:** la tarjeta cerrada muestra retrato, nombre, lugar, una línea de situación y «N objetivos · N compromisos». Lo demás se abre en la misma tarjeta. El primer bloque dice solo si están juntos o separados, con el detalle por lugar en las tarjetas. Nada se elimina.

#### A-07 · El dorado dejó de significar algo
- **Medido:** en la primera pantalla de Ahora a 1366, 15 de 43 textos son dorados y **9 no se pueden pulsar** (a 1920, 39 de 77 y 19). En las demás pantallas son de 2 a 7. Ahora suma 35 microetiquetas doradas (`.cc-now-k`, `.cc-now-lines dt`). «Templo de Sarenrae:» parece un enlace.
- **Propuesta:** dorado para lo que se pulsa, lo que está activo y el adorno del encabezado. Las etiquetas de datos van en texto secundario. Los títulos de bloque, en color de título con ✦ dorado. El estado «en curso» necesita otro tono (A-24).

#### A-08 · Las fichas de personajes empiezan por el archivo
- **Medido (1366, Ereldra):** Relaciones 534, Misiones 1049, **Apariciones (62) de 2045 a 5725, el 51 % de la página**, Lugares 5725, **Compromisos 6245**, Arcos 6749, Combates 7056. En las otras tres fichas, Compromisos está entre 5520 y 6240. Las apariciones van de la más vieja a la más nueva, sin agrupar. En Mortis, Misiones tiene 19 filas, incluidas aquellas en las que solo participó.
- **Propuesta:** orden: situación y compromisos → arcos → misiones propias → relaciones → combates → apariciones → lugares → registros. Apariciones agrupadas por sesión, plegadas, con la última abierta. Misiones: primero las propias en curso; el resto, plegado con su cantidad.

#### A-09 · La ficha abierta no se ve en su lista
- **Dónde:** ≥1024 px, al entrar por un enlace directo.
- **Medido (1366, límite visible 742):** Sesión 17 en y=1843, misión Cassandra 1644, Torog 1675, arco de Sorfon 1198: **fuera de la pantalla**. Crónica (351) y Lugares (389) sí la muestran. `index.html:3073` solo contempla esas dos secciones.
- **Impacto:** la mitad izquierda del libro muestra otra cosa, sin indicar dónde se está.
- **Propuesta:** extender el mismo mecanismo a Sesiones, Misiones, Personajes, Arcos y Combates.

#### A-10 · El grupo se ve partido y con la clase cortada
- **Medido:** a ≥1366, tres tarjetas y Sorfon en una segunda fila. `.cc-row-sub` corta Mortis un 60 %, Sorfon 24 % y Ayante 20 %; a 390, Mortis un 33 %. En inglés, Mortis −54 %. Al buscar «clérigo» aparece Mortis, pero la palabra que explica por qué queda detrás de los puntos suspensivos (`SHOTS\st-charsFind-1366.png`).
- **Propuesta, probada:** página de 1160 px, cuatro columnas de 261 px y clase en varios renglones: nada se corta, 108 px de alto, y de 3,4 a 2,5 pantallas (`SHOTS\pr-chars-1160-4col.png`). 2×2 entre 720 y 1099, junto al libro abierto y en teléfonos.

#### A-11 · Misiones y Arcos no distinguen lo que importa
- **Medido:** «En curso» aparece en las 14 tarjetas que ya están bajo el título «En curso»; «Activo», en 6 de 6 arcos. Los 21 resúmenes se cortan en al menos un 30 %: la mediana es de 642 caracteres y el máximo de 2388. No se ve de quién es la misión ni sus compromisos. Además, la tarjeta entera es un enlace sin nombre propio: un lector de pantalla lee todo el texto, hasta 2554 caracteres (las 21 pasan de 150). Lo detectó `qa`; también ocurre en la Crónica.
- **Los datos alcanzan:** `ChronicleNow.questRole` ya lo deduce de lo registrado. De las 14 en curso, 7 son del grupo, 6 son objetivo personal de alguien y 1 («La voz bajo el templo») nombra a dos sin protagonista. No hay que inventar nada. Hoy la función no está en el `api` del módulo: hay que exponerla para usarla por `M.peer("now")`.
- **Propuesta:** nombre accesible corto para cada tarjeta (título, estado y de quién es). En cada tarjeta, retrato y nombre si es personal, sello de Bund Der Vier si es del grupo, y los nombres si solo están involucrados. Mostrar los compromisos abiertos y la última sesión en que se movió. Quitar la insignia cuando el título ya lo dice. Un filtro «Del grupo / Personales» además del estado.

#### A-12 · Los resultados de los combates usan los colores de las misiones
- **Medido:** `js/chronicle-battles.js:23` asigna victoria → `done`, y `index.html:484` apaga las tarjetas `tone-done`. Por eso «La persecución de Elías», una victoria, se ve más oscura que la retirada del dragón. Retirada y «escapó» usan el tono y el reloj de arena de «pendiente».
- **Propuesta:** tonos e íconos propios: victoria, derrota, retirada, interrumpido, sin definir; y para personas: sobrevivió, murió, capturado, escapó, sin dato. Siempre con ícono y palabra. Apagar solo misiones y arcos cerrados.

#### A-13 · Demasiados tamaños y letras ornamentales pequeñas
- **Medido:** más de 32 tamaños declarados, de 11 a 56 px con pasos de medio píxel (26 en uso a 1366) y 10 separaciones de letra, hasta .32em. Cuatro familias: Crimson Pro 86 % del texto, Source Sans 3 12 %, Cormorant SC 1,2 % y Cormorant Garamond 0,3 %. `.cc-gsub` va en versalitas de 12 px con .18em; `.cc-h2`, en versalitas de 15 px con .12em.
- **Propuesta:** una escala de 8 a 10 tamaños y hasta 3 separaciones, sin versalitas por debajo de 18 px. La cuestión de las familias está en la sección 8.

#### A-14 · Un solo ancho para todo
- **Medido:** 840 px en todas las secciones; a 1920 queda libre el 56 % de la ventana. Mientras tanto, Ahora y Personajes no tienen lugar para cuatro columnas.
- **Propuesta:** ancho por sección, siempre con tope de renglón en el texto (A-15).

### P2

#### A-15 · Renglones largos en las tarjetas
- **Medido (1366, caracteres por renglón):** Crónica 69–107, Misiones 70–105, Arcos 80–102, Taller 89–120. En las fichas, 44–66: bien. Al ensanchar **empeora**: Crónica a 1000 px, mediana 111 y máximo 127; Misiones a 1100 px, mediana 130 y máximo 145 (`SHOTS\pr-quests-1100.png`).
- **Propuesta:** tope de 75ch para el texto de las tarjetas. El ancho extra va a una columna de datos (quién, cuándo, compromisos) o a dos columnas.

#### A-16 · A 1920 el libro abierto reparte mal el espacio
- **Medido:** la página izquierda mide 1260 px con una lista de 840: unos 210 px vacíos a cada lado. La derecha está limitada a 620 px. Captura: `SHOTS\d-character-1920.png`.
- **Propuesta:** a partir de 1500 px, ficha de 720–800 px con el texto limitado a 38em.

#### A-17 · Las tarjetas de sesión y la ficha no ayudan a repasar
- **Medido:** la tarjeta muestra `startedHere` (`index.html:3764`), cortado en 5 de 11 a 1366 y en 11 de 11 a 390. En la ficha de la sesión 17: Qué pasó 851, Efectos activos 2725, Misiones en juego 3376, Hilos sin resolver 3747, Cerrados 5531.
- **Juicio:** para retomar la partida sirve más cómo terminó que cómo empezó.
- **Propuesta:** tarjeta con «Terminó: …» y cantidad de acontecimientos. En la ficha, después de comenzó/terminó, un índice de bloques con sus cantidades («17 hechos · 6 hilos abiertos…»).

#### A-18 · La ficha de misión cuenta los antecedentes antes que el estado
- **Medido (Cassandra, 1366):** resumen de 642 caracteres, historia desde 1480, Compromisos en 3668.
- **Propuesta:** estado, de quién es, compromisos abiertos y última novedad primero. Después el resumen y la historia, de la sesión más nueva a la más vieja o plegada.

#### A-19 · Los lugares grandes son una lista sin fin
- **Medido:** en Vasselheim, «Qué pasó acá» tiene 50 filas, de 622 a 3602.
- **Propuesta:** agrupar por sesión, como en A-08, con la última abierta.

#### A-20 · Los accesos rápidos de la Crónica repiten lo que ya está
- **Medido:** «Encontrá algo» abre el buscador de la barra superior y queda pegado al campo «Buscar acontecimientos…». «¿Cómo funciona?» repite el `?`. «Ponete al día» repite el enlace al Resumen de Ahora. Ocupan 56 px más márgenes, también en el calendario.
- **Propuesta:** dejar un solo enlace discreto al Resumen en la línea del encabezado. **Cuidado:** al cerrar la bienvenida, el foco va a `.cc-qa-help`, y los recorridos y sus pruebas usan esos botones. Hay que darles otro destino en el mismo cambio.

#### A-21 · Los filtros esconden lo que filtran
- **Medido:** a 1366×768 el panel de filtros de la Crónica es más alto que el espacio que queda, y los resultados no se ven. El del grafo lo empuja a y≈715. A 390, el del grafo ocupa toda la pantalla.
- **Propuesta:** en escritorio, filtros en 2 o 3 columnas, con el resultado siempre a la vista. En teléfonos, hoja inferior con «Ver N resultados».

#### A-22 · Las fichas dicen dos veces qué son
- **Medido:** la barra dice «Miembro del grupo» y debajo «Miembro del grupo · Bund Der Vier». Lo mismo con Combate, Compromiso y «Anteriormente en…», que aparece tres veces en el Resumen. Una sola persona dice «Personas», y La Reina Cuervo, «Deidades». A 1366 el rótulo se corta («Registro de se…», −11 %); a 390, −41 % y «Acontecimiento» −33 %. En escritorio conviven «Volver» y ✕.
- **Propuesta:** el tipo una sola vez, en singular y sobre el título. En la barra, solo acciones.

#### A-23 · En el mapa, los controles se pisan
- **Medido (1366×768):** el panel del grupo mide 320×520 px, cerca del 20 % del mapa, y tapa el botón «+». El rótulo «Sesiones 12–17» cubre el número del marcador vecino (13); según `qa`, también pasa a 1920. La ayuda «220 % · rueda para zoom…» está siempre visible. Capturas: `SHOTS\st-mapPanel-1366.png`, `ANTES\map-1366.png`.
- **Propuesta:** zoom en la esquina opuesta al panel, rótulos que se oculten al chocar y ayuda visible solo la primera vez.

#### A-24 · Colores demasiado parecidos entre sí
- **Medido (ΔE2000; por debajo de 5 cuesta distinguirlos):** dorado y «en curso» 4,9; dorado y punto de inflexión 3,0; «en curso» y punto de inflexión 3,9; hecho y viaje 5,1. Contraste de los bordes con la página: campos 1,32 (`--input-border`), botones 1,69 (`--control-border`), `--gilt-dim` 2,42. Para un campo se piden 3:1.
- **Propuesta:** alejar «en curso» del dorado y subir el borde de los campos a 3:1.

#### A-25 · La misma cosa se dibuja de varias maneras
- **Medido:** cuatro marcas para «se abre»: ▸/▾ de texto, flecha SVG, «›» y triángulo pequeño. Las sesiones van en versalitas doradas (calendario), versalitas grises (arcos) o letra común (resto). «Ver 2 más» va en versalitas y parece un título. Las etiquetas de los filtros son grises en Crónica y Arcos, y doradas en versalitas en el grafo. Hay radios sueltos de 2, 3, 5 y 8 px.
- **Propuesta:** un componente para plegar, uno para «Sesión N» y uno para la etiqueta de campo.

#### A-26 · La barra fija corta el marco de la página
- **Medido:** `.cc-toolbar` usa un fondo propio con desenfoque: se ve un parche más claro y el filete se interrumpe (a 1366, x≈728–758; a 1920, x≈240–1056).
- **Propuesta:** el mismo fondo que la página, sin cubrir el filete.

#### A-27 · La ficha de combate se repite
- **Medido:** «Registrado en «La vigilia por Cassandra»» ×3, y otra vez como nota. En el encabezado, «Conocido por la sesión / 8» se parte entre renglones.
- **Propuesta:** citar la fuente una vez por bloque y evitar que se separe el número.

#### A-28 · En el teléfono, los controles ocupan más que lo que controlan
- **Medido (390):** la Crónica usa tres filas de controles antes de la primera tarjeta (409). «Recientes primero» tiene una fila propia. El estado de Misiones pasa a dos filas. En las fichas, «Aparece en» enumera hasta 10 sesiones y Relaciones empieza en 507.
- **Propuesta:** buscador más un botón que reúna orden, agrupación y filtros. «Aparece en» resumido: «10 sesiones, última: 17».

### P3

#### A-29 · Los órdenes iniciales no coinciden
- Sesiones y Combates empiezan por lo más antiguo; Crónica, por lo más reciente. Es una decisión documentada y probada (`order.test.js`, prueba 1), y la preferencia se recuerda. Decisión DL-5.

#### A-30 · Marcos de foco
- El campo del buscador dibuja contorno y sombra a la vez. En el paso 2 del recorrido faltan los lados del marco (`SHOTS\st-tour2-1366.png`).

#### A-31 · Taller
- Las pestañas ocupan dos renglones a 1366. A 390 la fila mide 898 px y se desplaza de costado.

## 7. Lo que funciona y no hay que perder

- El libro abierto: lista a la izquierda, ficha a la derecha, y el enlace conserva la sección.
- El cuero, el papel oscuro, los sellos del grupo y la cinta roja, que solo marca estados.
- Ícono, palabra y color juntos en cada tipo de acontecimiento.
- La agenda del calendario: un día de 66 hechos, plegado por sesión.
- El buscador global: agrupa, marca lo encontrado y se maneja con el teclado.
- Los buscadores de sección, que dicen por qué apareció cada resultado.
- La ficha de combate, que empieza por el resultado. La ficha de arco: situación, qué falta, evolución.
- El bloque «Lo que exige Ashardalon», que reúne cuatro compromisos en uno.
- La inicial iluminada, el índice de lugares con sus líneas y la ventana del marcador del mapa.
- Las palabras honestas: «≈ Día 41», «no consta», «registrado como», «la hora no está registrada».
- La prosa de las fichas: 19 px y 44–66 caracteres por renglón.
- El inglés es igual o más corto que el español en las 18 pantallas medidas: no agrega cortes ni desbordes.

## 8. Lo que pide el encargo, contrastado con la pantalla

| Pedido | Ayuda | Choca con | Recomendación |
|---|---|---|---|
| Dos familias | Quita las versalitas pequeñas y ordena la jerarquía | Crimson Pro lleva el 86 % del texto. Cormorant tiene la x muy baja (.39 contra .49 de Source Sans): a 17–20 px se lee chica | DL-1 |
| Cormorant para «elementos narrativos» | Da carácter a títulos y citas | En prosa necesita 22 px y peso 600 (hoy solo se carga el 700) y ocupa un renglón más. Comparación: `SHOTS\sheet-prosa.png` | Solo títulos ≥21 px, inicial y citas breves |
| Título de tarjeta 17–20 px | Bien como tamaño | Con Cormorant a 19 px pierde fuerza frente al texto (`SHOTS\pr-chron-2famC.png`) | Source Sans 600 (`SHOTS\pr-chron-2fam.png`) |
| Paleta | Casi es la actual; el texto primario y el secundario pasan en las tres superficies (de 6,6 a 16) | Peligro sobre superficie elevada: 4,45, no llega a 4,5. Aviso y dorado: ΔE 4,0, casi iguales. Borde: 1,3 a 1,5 | Aclarar peligro, llevar aviso al naranja (el actual `#e09a5b` está a ΔE 11), y ese borde solo como adorno |
| Ahora y Personajes, 1100–1200 | Sí: cuatro tarjetas en fila | Solo ensanchar no corrige el hueco de Ahora | 1160 y reordenar (A-04) |
| Misiones, 1000–1100 | Solo si cambia la tarjeta | Renglones de 130 caracteres | 1060, texto a 75ch y columna de datos |
| Crónica, 850–1000 | Poco | A 1000 px, 111 caracteres por renglón | 880–920, texto a 75ch |
| Lectura, 750–850 | En ficha a página completa | Junto a la lista la ficha mide 574–620 | 800 con prosa a 38em; más ancha a 1920 (A-16) |
| Orden de Ahora | Recordatorios antes de Última sesión llena el hueco | El punto 7, «Misiones y compromisos pendientes», repite el 3 | En el 7, solo misiones. Los compromisos sin plazo van en el 3, plegados |
| «Compromisos urgentes» | Sí | No existe la prioridad en los datos | Urgente = con plazo registrado |
| Cuatro en una fila | Sí, desde 1100 px | La clase de Mortis tiene 57 caracteres | Varios renglones (A-10) |
| Misiones personales y grupales | Sí | Solo 2 misiones tienen `protagonistIds` | Usar `questRole`; no escribir datos |
| «Novedades» de una misión | Sí | No hay campo de novedades; el resumen es uno solo | Mostrar la última sesión y el último acontecimiento vinculado |
| Estados semánticos en combates | Sí | Hoy son los de las misiones | A-12 |
| Menos textura detrás del texto | Poco: hoy la página contrasta apenas 1,12 con el fondo | `design.test.js` ya la limita a superficies grandes | Dejarla en páginas y barras |

### Decisiones para el Team Lead

- **DL-1 · Familias.** Opción A, literal: Source Sans 3 para toda la prosa; se pierde parte del tono de códice. Opción B: conservar Crimson Pro **solo** en la prosa de las fichas y pasar todo lo demás a las dos familias. Recomiendo **B**: se eliminan las versalitas y se conserva lo que mejor funciona hoy.
- **DL-2 · «En curso».** ¿Deja de ser dorado? Recomiendo que sí, y que sea neutro cuando el título ya lo dice.
- **DL-3 · Sesiones dentro de un día.** ¿De la última a la primera en «Recientes primero»? Recomiendo que sí, sin tocar el orden dentro de cada sesión. Obliga a revisar la prueba 4 de `order.test.js`.
- **DL-4 · Accesos rápidos de la Crónica.** ¿Se reducen a un enlace? Recomiendo que sí, ajustando bienvenida, recorridos y pruebas.
- **DL-5 · Orden inicial de Sesiones.** Recomiendo dejarlo y destacar la última sesión arriba.
- **DL-6 · Tarjeta de sesión.** ¿Cómo terminó en lugar de cómo empezó? Recomiendo que sí.

## 9. Criterios de aceptación

Salvo aclaración, en español, con los datos publicados y a 1366×768. «Antes» es el valor medido acá.

### Design System
- **AC-01** Encabezado de sección ≤ 72 px de alto a ≥720 px (antes 135) y ≤ 48 a 390.
- **AC-02** Hasta 10 tamaños de letra declarados como tokens; ninguno suelto en `css/*.css` ni en `index.html`, salvo mapa y grafo (antes más de 32).
- **AC-03** Hasta 3 separaciones de letra, ninguna mayor de .08em. Sin versalitas por debajo de 18 px.
- **AC-04** Texto ≥ 13 px, salvo rótulos del mapa y contadores.
- **AC-05** Contraste ≥ 4,5 en todo texto, también sobre superficie elevada; ≥ 3 en íconos con significado y bordes de campos (antes 1,32).
- **AC-06** ΔE2000 ≥ 10 entre el dorado interactivo y los tonos «en curso» y aviso (antes 4,9; 4,0 en la paleta pedida).
- **AC-07** Hasta 4 textos dorados no pulsables en la primera pantalla de cualquier sección, sin contar encabezado ni barra (antes 9 en Ahora).
- **AC-08** Una sola marca para plegar, un estilo para «Sesión N» y uno para etiquetas de campo en toda la aplicación.
- **AC-09** Texto de tarjetas ≤ 80 caracteres por renglón y prosa ≤ 70, a 1366 y a 1920 (antes hasta 107).
- **AC-10** El filete de la página no se interrumpe con la barra fija, a 1366 y a 1920.
- **AC-11** Todo resultado de combate tiene ícono y palabra propios; una victoria no se muestra apagada.

### Ahora
- **AC-20** Primer dato útil en y ≤ 200 (antes 287); a 390, ≤ 130 (antes 134).
- **AC-21** Primera pantalla: fecha, última sesión registrada, todo compromiso con plazo y el lugar de los cuatro integrantes.
- **AC-22** El plazo se ve a ≥ 15 px, con ícono, y conserva las palabras exactas del calendario.
- **AC-23** Ningún hueco mayor de 80 px de alto entre columnas, a 1366 y a 1920 (antes 199).
- **AC-24** Los cuatro integrantes en una fila a ≥1100 px de contenido; bloque cerrado ≤ 260 px (antes 670). A 390, ≤ 640 (antes 1175).
- **AC-25** Largo ≤ 2 pantallas a 1366 (antes 3) y ≤ 2,3 a 390 (antes 3,1), con todo plegado.
- **AC-26** Todo destino (`href`) que hoy ofrece Ahora sigue estando en Ahora, abierto o plegado.
- **AC-27** Cada lugar y cada compromiso aparece una sola vez con todo plegado.

### Otras secciones
- **AC-30** Primera tarjeta de la Crónica en y ≤ 380 (antes 576) y al menos 2 enteras (antes 1). A 390, ≤ 300 (antes 409).
- **AC-31** Con «Recientes primero», el primer acontecimiento de la última sesión está a ≤ 1,5 pantallas o a un toque (antes 10,1). `order.test.js` sigue pasando, o cambia solo por DL-3.
- **AC-32** Calendario: la grilla empieza en y ≤ 380 y se ven al menos 3 semanas (antes 0).
- **AC-33** En las siete secciones con ficha, la ficha abierta por enlace directo se ve en su lista, a 1366 y a 1920 (antes 2 de 6 medidas).
- **AC-34** Personajes: cuatro en una fila a ≥1366 y ninguna clase cortada, en español e inglés, a 320, 390, 768, 1024, 1366 y 1920.
- **AC-35** Al buscar «clérigo», la palabra marcada se ve en la fila de Mortis.
- **AC-36** Cada misión dice de quién es según `questRole`: 7 del grupo, 6 personales y 1 con dos nombres, entre las 14 en curso.
- **AC-37** Ninguna insignia repite el título del bloque que la contiene.
- **AC-38** En las cuatro fichas del grupo, Compromisos empieza en y ≤ 1400 (antes 5520 a 6245). Las apariciones siguen todas disponibles (62, 63, 59 y 54).
- **AC-39** Ficha de misión: compromisos abiertos en y ≤ 900 (antes 3668).
- **AC-40** El tipo de ficha aparece una vez, en singular, sin cortes a 390 ni a 1366.
- **AC-41** Con los filtros abiertos se ve al menos un resultado a 1366×768 (Crónica) y al menos la mitad del grafo.
- **AC-42** Mapa a 1366×768: con el panel abierto, todos los controles se pueden pulsar; ningún rótulo tapa el número de otro marcador en la vista inicial.
- **AC-43** A 1920, ficha ≥ 700 px junto a la lista.

### Mobile (390; el resto, en los criterios `MC-` de `MOBILE_UX_REPORT.md`)
- **AC-50** Hasta 2 filas de controles antes del contenido en cada lista (antes 3 en Crónica).
- **AC-51** Primera ficha en y ≤ 300 en todas las listas (antes hasta 409 en Crónica y 363 en Misiones).
- **AC-52** Ficha de personaje: el primer bloque de contenido en y ≤ 400 (antes 507).

### Para todas
- **AC-60** Las rutas y enlaces directos de hoy abren lo mismo. Ningún dato de `data/` cambia.
- **AC-61** Todo texto nuevo está en español y en inglés; a 390 y 1366 ningún rótulo de control se corta en ninguno de los dos.

## 10. Lo que no se revisó

- No ejecuté las suites del proyecto: las ejecuta `qa`.
- No probé con lector de pantalla ni en un teléfono físico.
- No medí el peso de las fuentes.
- No probé con otras personas: lo que dice «Juicio» es mi lectura.
- Taller: solo la portada, sin formularios ni editor del mapa.
- El inglés se midió en 18 pantallas, a 390 y 1366; no en los paneles ni en los recorridos. No busqué cortes de forma exhaustiva a 1920.
- A-09 se midió con enlaces directos; no medí qué pasa al llegar desde otra ficha.
- Las pruebas de anchos y letras se hicieron agregando estilos en el navegador. Son orientativas: no incluyen los demás cambios.
