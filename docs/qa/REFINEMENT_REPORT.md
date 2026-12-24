# Informe de refinamiento — segunda ronda

> 24-12-2026. Rama `integration/refinement-2`, creada desde `main` @ `1f555b0`. **Nada se subió ni se publicó.**
> Plan y reparto del trabajo: [REFINEMENT_ROUND_2.md](../plans/REFINEMENT_ROUND_2.md) · Validación final: [FINAL_VALIDATION_REPORT.md](FINAL_VALIDATION_REPORT.md)

## 1. En pocas palabras

- **Ahora** muestra primero lo que apremia: la fecha, dónde está cada uno y lo que se debe, con lo que exige Ashardalon en un solo bloque.
- **El grafo** entra entero en la primera pantalla del teléfono, las flechas dicen lo que dice la palabra, y cada vínculo cuenta cómo cambió y dónde consta.
- **El calendario** deja leer el día 40: sus 66 acontecimientos se abren como un índice por sesión, lugar y presentes.
- **Los arcos** destacan sus puntos de inflexión y explican qué significa cada momento. Hay dos arcos nuevos, que esperan tu aprobación.
- **Combates** dice de quién es cada resultado, distingue un enfrentamiento menor de una batalla y se alcanza desde la ficha de cada personaje.
- Se corrigieron textos que los propios registros contradecían. Están todos en el punto 6, con su prueba, para que los revises.

## 2. Cómo se trabajó

Cinco especialistas, cada uno en su propia copia y rama, con archivos que nadie más tocaba. El responsable técnico hizo los cambios compartidos, integró las cinco ramas y revisó el diff completo. Después auditaron dos especialistas de QA que no habían escrito nada de esto.

| Especialista | Rama | Encargo |
|---|---|---|
| `dashboard-specialist` | `refine2/dashboard` | Ahora |
| `relationship-graph-specialist` | `refine2/graph` | Grafo de relaciones |
| `calendar-specialist` | `refine2/calendar` | Calendario y compromisos |
| `narrative-arcs-specialist` | `refine2/arcs` | Arcos narrativos |
| `battle-log-specialist` | `refine2/battles` | Combates |
| `functional-qa-specialist` | — | [QA funcional](QA_FUNCTIONAL_REPORT.md) |
| `narrative-ux-qa-specialist` | — | [QA de contenido y experiencia](QA_CONTENT_UX_REPORT.md) |

## 3. Cambios por funcionalidad

### Ahora

| Antes | Ahora |
|---|---|
| Las cuatro exigencias de Ashardalon eran cuatro filas sueltas | Un bloque, «Lo que exige Ashardalon», con quién responde, cuándo vence y cada exigencia a la vista |
| La tarjeta de un personaje mostraba un solo compromiso | Muestra todos los suyos, y los nombra si alguno venció |
| Objetivos propios y compartidos se veían igual | «Objetivo personal», «Compartido con…» y «En un objetivo de…» |
| Los textos largos se cortaban y obligaban a ir a la sesión | Se abren ahí mismo |
| «Separados, en 3 lugares» y cuatro nombres seguidos | Un renglón por lugar, con quiénes están ahí |
| Los cautivos estaban al fondo, sin aviso | El título plegado lo dice: «2 cayeron en cautiverio, 1 escapó» |
| Orden: situación y cierre, plazos, grupo… | Fecha y grupo, compromisos, última sesión, fichas, para recordar; las listas largas quedan plegadas en el teléfono |

### Grafo de relaciones

- **Una sola regla para las flechas:** salen de quien hace lo que dice la palabra. «Devoción» va del devoto al dios; antes iba al revés.
- **Historia de cada vínculo:** empezó, se fortaleció, se resintió, se rompió, hubo traición o reconciliación, terminó, cambió de naturaleza, se confirmó o se descartó. Hoy hay 10 cambios registrados, y cada uno lleva al acontecimiento que lo cuenta. No hay ningún número de afinidad.
- **Cada una de las 53 relaciones** cita el acontecimiento o la sesión que la prueba.
- **En el teléfono:** nombres enteros y el dibujo adaptado a la pantalla vertical. Con 25 a 40 vínculos nadie se superpone.

### Calendario

- **Un día con más de seis acontecimientos** abre como índice: sesiones plegadas con sus lugares, y adentro una línea por acontecimiento, agrupadas por escena.
- **Filtro por personaje a la vista**, y los conteos dicen qué queda afuera («12 de 66»). Los compromisos y plazos no se filtran nunca, para que un filtro olvidado no esconda un vencimiento.
- **«¿Por qué?»** junto a «registrado como 40 Horisal 867»: explica que Horisal tiene 29 días y que los registros siguieron contando.
- Un día fuera del rango 1–9999 es un error de validación, también en el Taller.

### Arcos narrativos

- Un botón **Filtros** con estado, tipo y personaje, cada opción con su cantidad.
- **Los puntos de inflexión** se ven distintos de los pasos comunes, y siempre lo dicen con palabras.
- **Cada momento explica** qué significa para ese arco (58 notas, en los dos idiomas).
- «Sesiones 8, 12, 13, 15–17» en vez de «Sesiones 8–17», que incluía sesiones donde el arco no aparece.
- Dos arcos relacionados dicen qué momentos comparten.
- **Lo último que pasó** está a un toque, en un enlace bajo el título.
- Un momento dudoso dice «vínculo con el arco sin confirmar»: la duda es sobre el arco, no sobre el hecho.

### Combates

- «El grupo: victoria» en vez de «Victoria · El grupo»: se entiende de quién es el resultado.
- En la ficha, cómo terminó va antes que quiénes pelearon.
- **Enfrentamiento menor o batalla** (`scale`): la distinción existe y se muestra; ningún registro real la usa todavía (ver preguntas).
- Desde la ficha de un personaje: «Ver su combate» o «Ver sus N combates».

### Entre funcionalidades

- El mismo agrupamiento de compromisos se usa en Ahora y en el calendario; está escrito una sola vez.
- **Un compromiso es de alguien solo si consta quién responde.** Antes, a quien apenas aparecía nombrado se le atribuía la deuda.
- Al sumar una sesión, todo se actualiza desde los registros: no hay que repetir nada en Ahora, el calendario, los arcos ni los combates. Una prueba agrega una sesión inventada a una copia y lo comprueba.

### Arreglos pendientes de la auditoría anterior

| Tema | Qué se hizo |
|---|---|
| Volver y posición de lectura (FUN-03, FUN-04) | «Volver» nunca saltea una página, y cada vista recuerda dónde estabas |
| Taller (FUN-06) | Antes de borrar algo, avisa si lo usa un arco, un combate, un compromiso o una relación, o si tiene lore |
| Falla al cargar (FUN-08) | Botón «Reintentar»; la ayuda técnica solo aparece al desarrollar |
| Accesibilidad (A11Y-03 a 09) | Foco que no se pierde, tarjetas del mapa anunciadas, título de cada página, «Saltar al contenido», nombres que incluyen el texto visible, un título principal en cada sección. En el teléfono, casi todo control que está solo ofrece 44 px al dedo (detalle en el informe de contenido, punto 6) |
| Pantallas bajas y textos chicos (RES-03, RES-04) | La barra deja de ocupar la pantalla; textos mínimos más grandes |
| Validación (ARQ-03) | Un vínculo escrito suelto en vez de en lista da el mismo error en todos los archivos |
| Vocabulario (I18N) | Más parejo: «sin confirmar», «en curso», «acá», «noche de juego». Quedan algunas parejas, como «recorrido» y «tutorial» |

## 4. Decisiones técnicas

| Decisión | Por qué |
|---|---|
| Sin dependencias nuevas, sin servidor, sin paso de compilación | El sitio sigue siendo estático y compatible con GitHub Pages |
| Las funcionalidades se consultan solo por su interfaz pública | Si una falta o falla, las demás siguen; ya era el contrato del proyecto y se mantuvo |
| Los campos nuevos son opcionales (`scale` en combates, `sessions` y cuatro clases de cambio en relaciones) | Los datos existentes siguen siendo válidos sin tocarlos |
| El estado de un vínculo se deduce de su último cambio y no se guarda | No hay dos lugares que puedan contradecirse |
| La fecha normalizada (11 Misuthar 867) y la registrada (40 Horisal 867) conviven | Es la regla que confirmaste; los registros no se reescriben |
| Las suites de navegador corren en partes, lado a lado | La batería completa pasa de varios minutos a unos dos |
| Las expectativas de prueba que cambiaron, cambiaron a propósito | Cada una está explicada en su commit; la campaña congelada de pruebas no se tocó |

## 5. Archivos principales

- **Ahora:** `js/chronicle-now.js`, `js/chronicle-now-view.js`, `css/now.css`, `locales/now.*`
- **Grafo:** `js/chronicle-graph.js`, `js/chronicle-graph-view.js`, `css/graph.css`, `locales/graph.*`, relaciones en `data/characters.json` y `data/npcs.json`
- **Calendario:** `js/chronicle-calendar.js`, `js/chronicle-calendar-view.js`, `css/calendar.css`, `data/commitments.json`
- **Arcos:** `js/chronicle-arcs-view.js`, `css/arcs.css`, `data/arcs.json`
- **Combates:** `js/chronicle-battles.js`, `js/chronicle-battles-view.js`, `css/battles.css`, `data/battles.json`
- **Compartidos:** `index.html`, `js/chronicle-model.js`, `js/chronicle-editor.js`, `js/chronicle-taller.js`, `locales/`, `data/events.json`, `data/sessions.json`, `data/quests.json`, `data/i18n/es-AR.json`
- **Documentación:** `docs/` y `CLAUDE.md`, en el mismo commit que cada cambio

## 6. Textos y datos de la campaña que cambiaron, para tu revisión

Cada cambio sale de un registro existente, citado al lado. Lo que nadie registró quedó como pregunta (punto 9). Los textos están en español y en inglés.

### 6.1 Contenido nuevo: necesita tu aprobación

**Arco «Ayante, lejos de Ilión»** (individual, activo; misiones *La aristeia de Ayante* y *El encargo de Pelor*)

| Parte | Texto | Prueba |
|---|---|---|
| Resumen | A Ayante lo enviaron desde Ilión a buscar la gran hazaña que su ciudad va a recordar; al llegar creía que podría encontrarla siguiendo a Sorfon. Pelor le pidió a Sorfon que lo pusiera a prueba. Según él mismo cuenta, es hijo de una deidad que tomaba forma de río, y lo dejaron en la puerta de un carpintero. En una sola noche habló de dos clases de hazaña: matar él solo a un dragón poderoso, y una del amor. | S1 trama B, `s8_05`, `s16_16`, `s16_17`, `s17_09` |
| Situación | Está en el bosque de la montaña, a solas con Melissa y su perro intermitente, después de besarla bajo las estrellas. Le dio su yelmo; él lleva un mechón de pelo de ella. | `s16_17`, `s17_09`, efectos S16 y S17 |
| Sin resolver | 1) No hay registro de que Sorfon lo haya puesto a prueba, como pidió Pelor. 2) Todavía no quedó registrada ninguna hazaña suya como su aristeia. 3) Pike le dio un segundo talismán, y no se dice para qué. | `s8_05`; `s16_17`, `s17_09`; `s16_08` |
| Momentos | `s1_01`, `s1_03` (decisión), `s8_05`, `s14_05` (conflicto), `s16_08`, `s16_16` (revelación), `s16_17`, `s17_09` (punto de inflexión) | el propio acontecimiento |

*Por qué un arco:* atraviesa cinco sesiones y reúne lo que la misión no puede contar: el pacto, el pedido de Pelor, la pelea con Elías, su origen y dos clases de hazaña nombradas en una noche. La aristeia sigue siendo una misión, como habías decidido (D6).

**Arco «Whitestone y los de Rolo»** (mundo, activo; misiones *Traer de vuelta a Cassandra*, *El encargo de Pelor* y *El patrón en el tesoro*)

| Parte | Texto | Prueba |
|---|---|---|
| Resumen | Cassandra de Rolo cayó ante un dragón en Kraghammer y volvió a respirar, con su hermano Percy a su lado; el grupo sigue decidido a llevarla a su casa, a Whitestone. Ashardalon quiere la piedra blanca que hay debajo, Pelor le pidió a Sorfon que protegiera a los de Rolo sobrevivientes, y la Reina Cuervo dice que se vienen cosas allá. | `s8_01`, `s8_05`, `s13_04`, `s13_05`, `s13_08`, `s16_09` |
| Situación | Cassandra duerme, y está bien, en el Templo de Sarenrae, y Percy también está ahí. Él se ofreció a llevar al grupo volando hasta Whitestone; todavía no partieron. | `s13_05`, `s16_04`, `s17_10`, S17 |
| Sin resolver | 1) Qué se viene en Whitestone: la Reina Cuervo solo dice que Cassandra va a ser útil allá. 2) La Reina Cuervo dice que Percy tiene algo sobre Ripley, y le pidió a Mortis que no se lo mencionara. 3) La mezcla pensada para arruinar las máquinas de Ashardalon todavía hay que probarla en el laboratorio de Percy. | `s16_09`; `s16_09`; `s13_09` |
| Momentos | `s8_01`, `s8_04`, `s8_05`, `s13_04` (punto de inflexión), `s13_05`, `s13_08` (revelación), `s13_09` (revelación), `s16_05` (revelación), `s16_09` (revelación), `s17_10` (revelación) | el propio acontecimiento |

*Por qué un arco:* sesiones 8, 13, 16 y 17, tres misiones y un punto de inflexión propio. Ninguna misión cuenta juntas a la ciudad, la familia y la piedra blanca.

**Dos compromisos, los dos sin plazo conocido**

| Compromiso | Texto | Prueba |
|---|---|---|
| Llevar a Torog a la forja de almas de Ashardalon (responde Ereldra) | El trato de Ereldra con el señor de los secretos: ella lo lleva a la forja de almas, él la libera de su patrón y cada uno sigue su rumbo. Él le prometió una sola ventana de oportunidad, que se llama con tres golpes en el suelo; no hay un plazo registrado. | `s17_13`, `s17_14`, efectos S17 |
| Devolver el Barûk-Kazad a Kraghammer (no consta quién responde) | Una carta le avisó al Consejo de Kraghammer que el grupo llamaría al hacha para usarla como carnada y alejar a Haftifaflmorhen; quien la firmó respondió por ella y prometió devolverla. Después Ereldra la llamó a su mano y piensa dejarla en Kraghammer; no hay registro de un plazo ni de que la haya devuelto desde entonces. | `s13_01`, `s15_04`, `s15_08`, registro S15 (trama C) |

**58 notas en los momentos de los seis arcos.** Se revisan mejor en la página de cada arco: cada nota está junto al acontecimiento que la respalda. Que `s17_09` (el beso de Ayante y Melissa) y `s13_04` (Cassandra vuelve a respirar) sean *puntos de inflexión* es una lectura del especialista, no un dato registrado.

### 6.2 Correcciones de textos que los registros contradecían

| Dónde | Qué decía | Qué dice ahora | Prueba |
|---|---|---|---|
| Misión *La voz bajo el templo* | Mortis rechazó «la salida que le ofrecía la Reina Cuervo»; el dios era «casi seguro Torog (?)» | Rechazó, ante la Reina Cuervo, cualquier trato con ese dios; el dios es Torog | `s16_12`, `s17_03`, `s17_11` |
| Misiones *La forja de almas* y *El hacha y el dragón corrompido* | «Torog (?)» | «Torog» (el registro de la sesión 17 conserva su duda: ver pregunta 12) | `s12_04`, `s17_11` |
| Misión *Los catorce* | Fungrim se negó; Elías «sigue en pie, pistola en mano» y, más abajo, está preso; Elías y Eskeliga son de los catorce | Fungrim **dice** que se negó; Elías está preso; él y Eskeliga son **probablemente** de los catorce | `s13_11`, `s15_08`, `s16_04` |
| Misiones *El hacha…* y *Barûk-Kazad* | El hacha, bajo custodia en Kraghammer y arma de pacto de Ereldra | Lo estaba; ahora la tiene ella, y fuera de su pacto | `s15_04`, `s15_08`, efectos S15 |
| Misión *Cazados y vigilados* | La Toma caza a Mortis | El diablillo **dijo** que lo cazaban | `s10_04`, `s13_10` |
| Misión *El patrón en el tesoro* | Ereldra le profesa lealtad (en presente); las 24 horas eran para dos de los pedidos | Se la profesó entonces; ahora quiere liberarse de él y tiene un pacto con Torog para eso; las 24 horas son probablemente para todo | `s8_04`, `s15_10`, `s17_05`, `s17_13` |
| Misión *La aristeia de Ayante* | Cree que está en el camino de Sorfon (en presente) | Lo creía cuando se unió a él: solo lo dice la sesión 1 | S1 trama B, `s1_03` |
| Registro 12, la forja de Tyr | La armadura era de «un antepasado Cousland de Sorfon» | «de un Cousland, probablemente pariente» | `s12_06` |
| `s16_09` | Cualquier amenaza es la oportunidad que ella espera; la ventaja quedaba en manos de Ripley | «cualquier amenaza **de Mortis**»; la ventaja es de él | el texto original de `s16_09` |
| Arco *El origen de Sorfon* | «Vino a Exandria» (en inglés); la primera frase no nombraba a quién sirve | «Sorfon, devoto de Pelor, llegó a Tal'Dorei…, a pedido de su madre» | `s1_02`, `s2_03`, `s16_06` |
| Arco *El origen de Sorfon*, momento `s12_02` | Revelación | Paso: habla de Locus, no del origen de Sorfon | `s12_02` |
| Arco *El pasado de Mortis* | Tres misiones | Suma *Audiencia en el Páramo Sombrío* y *El libro de la bruja* | `s12_03`, `s10_02` |
| Arco *El origen de Sorfon* | Se arrancó el talismán; Gerard Cousland, sin duda sobre el nombre | Lo tiró, y ahora lo lleva Ayante; «Gerard Cousland (?)», y al lado lo que dijo Sarenrae sobre el padre de sangre | `s16_07`, `s12_06` |
| Arco *Ereldra y Ashardalon* | «ella misma lo admite» (en presente) | «según admitió ella misma ante el grupo» | `s12_05` |
| Arco *El conflicto con Torog* | Tentó a Mortis para llegar a la Reina Cuervo, y Haftifaflmorhen va a responder, como hechos | Lo primero, «según la Reina Cuervo»; lo segundo, «dice Torog» | `s16_14`, `s17_13` |
| Arco *El conflicto con Torog* | Sin el encuentro de `s17_05` | Lo incluye, con el vínculo sin confirmar: recién se nombra en `s17_11` | `s17_05`, `s17_11` |
| Combate *La persecución de Elías* | Como hecho: Ashardalon mandó matarla y Fungrim se negó | «Fungrim (?) contó que…»; se agrega el diablillo invisible | `s13_11`, `s14_08`, `s15_01` |
| Combate *El dragón de Kraghammer* | Empezaba por lo que no se registró | Empieza por el resultado; se agrega quién mató a Cassandra, qué recuerda Mortis de Fungrim y el plazo de su alma | `s8_01`, `s8_03`, `s13_03` |
| Los dos combates, consecuencias y «Después:» | En presente: «Elías queda prisionero», «Torog dice que va a acudir», «Pike la trae de vuelta»… | En pasado: «quedó prisionero», «Torog dijo que el dragón iba a acudir», «la trajo de vuelta»… **Estas frases las habías aprobado; solo cambió el tiempo verbal** | `s13_04`, `s15_09`, `s15_11`, `s16_04`, `s17_13`, `s17_17` |
| Dos exigencias de Ashardalon (la página 666 y el corazón) | «dice que no se la va a dar a nadie»… | «dijo que no se la iba a dar a nadie»… | `s17_13`, `s17_14` |

**Relaciones del grafo** (el tipo de cada una es el que aprobaste; no cambió ninguno)

| Relación | Cambio | Prueba |
|---|---|---|
| Melissa ↔ Sorfon | Consta cuándo empezó | `s16_15` |
| Reina Cuervo → Mortis | «Vive para servirla», en vez de «Su devoto» | `s17_03` |
| Fungrim ↔ Elías | «a quien sacó de un empujón de la luz del hacha», en vez de «a quien salvó» | `s15_05` |
| Pelor → Torog | «derribó», en vez de «derrocó» | `s12_04` |
| Otras 11 | Se agregan los acontecimientos o sesiones que las prueban, sin cambiar lo que dicen | en cada una |

Durante la ronda se habían cargado otros cambios («se fortaleció» entre Ayante y Sorfon o entre la Reina Cuervo y Mortis, «se resintió» entre Ashardalon y Ereldra). QA y el especialista los releyeron contra su acontecimiento y se quitaron: eran interpretaciones.

**Vínculos que faltaban:** 15 acontecimientos nombran a alguien que no estaba enlazado (Pelor, Bahamut, Ripley, Ashardalon, Elías, Percy, Zerxus, Pike, Cassandra, Baba Yaga). Ahora aparecen en su ficha. Como a algunos solo se los nombra, la página dice «Quiénes aparecen» y ya no «Quiénes estaban».

### 6.3 Traducción y ortografía, sin cambio de sentido

- «Dragón rojo/negro **anciano**» en todas partes («antiguo» quería decir «ex»). «El antiguo patrón de Ereldra» pasa a «el patrón de Ereldra, un ser ancestral».
- «**El** patrón de Ereldra» (decía «la patrona»), «las Deidades Principales» (decía «los Primordiales»), «sacadas unas cartas» (decía «una»).
- «Dampiro», «encrucijada», «el distrito de la guerra», «derribó», «Ver invisibilidad», «una tirada de Arcano», «cota de malla»: una sola forma para cada uno.
- En inglés, *armour*, *Everlight* y comillas unificadas.

## 7. Lo que ya existía y no se rehízo

- **Ahora:** fecha, estado del grupo, último lugar y escena de cada uno, objetivos, arcos y secuelas de combates, todo derivado de los registros.
- **Grafo:** 15 clases de relación, certeza, filtros que solo ofrecen lo que deja algo, lista en palabras y uso completo con teclado.
- **Calendario:** fecha real junto a la registrada, agenda y mes, días sin registro distinguidos de los que la historia no alcanzó, compromisos con su estado.
- **Arcos:** cuatro arcos aprobados, buscador con el motivo de cada resultado, estados propios (cerrar una misión no cierra el arco).
- **Combates:** dos combates, bandos, cómo terminó cada quien, qué se supo después y vínculos desde seis clases de ficha.
- **Base:** modo oscuro, dos idiomas, uso sin conexión, recorrido guiado y Taller del Cronista, sin cambios de concepto.

## 8. Lo que no se implementó, y por qué

| Tema | Motivo |
|---|---|
| Medir la afinidad con un número | Lo pediste así, y ningún registro la mide |
| Iniciativa, turnos, puntos de golpe o simulación | Combates es un registro narrativo, no un gestor |
| Una prioridad o un «próximo paso» en Ahora | Nadie los registró: mostrarlos sería inventarlos |
| Un arco para Strahd, Ravenloft y Locus | Ya lo cuentan sus misiones y así lo habías decidido (D6). Es el candidato más fuerte si querés uno más |
| Pasar a `minor` algún combate real, o sumar combates chicos | Depende de vos: ver pregunta 3 |
| Acortar la ficha de un arco en el teléfono | Las notas explican el porqué de cada momento; plegarlas lo escondería |
| Mapa de 15 MB (PER-01), primera visita con mala red (PER-02 a 04) | Fuera del pedido; cambiar el mapa afecta su calidad de imagen |
| Partir `index.html` y compartir más código entre secciones (ARQ-01, 02, 04 a 08 y 11) | Son reescrituras de estructura con riesgo de regresión y ningún cambio visible |
| `campaignDayEnd` y `datePrecision` en acontecimientos (D4) | Los campos existen; ningún registro dice de un acontecimiento que haya durado varios días |

## 9. Preguntas que solo vos podés responder

Ninguna se contestó por deducción: hoy la página dice que no consta, o lo marca como sin confirmar.

**Sobre lo nuevo**

1. ¿Aprobás los dos arcos, los dos compromisos, las notas de los momentos y las correcciones del punto 6?
2. ¿El beso con Melissa (`s17_09`) es un punto de inflexión para Ayante? ¿Sorfon ya lo puso a prueba, como pidió Pelor (`s8_05`)? ¿Para qué es el segundo talismán que le dio Pike (`s16_08`)?
3. ¿Registramos como enfrentamiento menor el del diablillo a los pies de Ubu (`s10_04`)? ¿Era también de Elías? El texto está preparado.
4. ¿Quién firmó la carta que prometía devolver el hacha (`s13_01`)? ¿Hay algún plazo para devolverla, o para el pacto con Torog?
5. ¿El tomo de Eskeliga cuenta como recompensa del combate?

**Sobre lo que ya estaba abierto**

6. ¿Quiénes del grupo pelearon en Kraghammer contra Haftifaflmorhen? ¿Cuándo fue su otra aparición?
7. ¿La pelea de Ayante en el bar de Emon (`s14_04`) pasó? ¿Hubo un combate detrás de los daños en Greyskull Keep?
8. ¿Sigue en pie el probable parentesco de Sorfon con Gerard Cousland, si Sarenrae dice que no hay un padre de sangre (`s16_07`)?
9. ¿Terminó la atadura de seis horas de Allura sobre Mortis? ¿La Toma lo caza de verdad, o fue otra mentira del diablillo? ¿Elira sigue siendo fiel de Sarenrae?
10. ¿Elías, Eskeliga y Fungrim son con seguridad brujos de Ashardalon?
11. ¿Los 29 días de Horisal salen de un libro publicado? ¿Qué día de la semana fue el 1 de Horisal de 867?
12. ¿Sacamos la duda sobre Torog también en el registro de la sesión 17, o queda como foto del momento?
13. ¿Cuándo se resintió la relación de Ereldra con Ashardalon, si es que se resintió? ¿Y la de Sorfon con Sarenrae sigue «resentida» desde `s16_07`, como habías aprobado?
14. ¿El vínculo de Mortis y Ereldra «se quebró» (así lo aprobaste) o «se resquebrajó», que es más cercano al inglés?

Las demás preguntas de la auditoría anterior siguen en [DATA_INTEGRITY_REPORT.md](DATA_INTEGRITY_REPORT.md), punto 8.
