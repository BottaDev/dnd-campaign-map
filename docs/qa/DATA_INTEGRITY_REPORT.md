# Integridad de datos, contenido y traducciones

> Auditoría del 23-12-2026 sobre `main` @ `699ddc5`. No se modificó código ni datos.
> Índice general: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) · Orden de arreglos: [PRIORITIZED_FIX_PLAN.md](PRIORITIZED_FIX_PLAN.md)

## 1. Resultado

**La estructura está impecable:** 0 identificadores repetidos, 0 referencias huérfanas, 0 fechas que retrocedan, 0 textos sin traducir.

**Los textos, no del todo.** El problema que más se repite: los resúmenes de misiones crecieron por agregado y conservan en presente cosas que ya cambiaron. Hay además cuatro traducciones que cambian el sentido.

| | Bug confirmado | Riesgo potencial | Mejora |
|---|---|---|---|
| P2 | 13 | 2 | 1 |
| P3 | 14 | 7 | 4 |

Nada se corrigió por suposición. Donde dos textos se contradicen y ninguno alcanza para decidir, el hallazgo termina en una **pregunta para el DM**.

## 2. Cómo se revisó

- Lectura completa de todos los archivos de `data/` en inglés y de `data/i18n/es-AR.json` al lado.
- Comparación automática de 4.876 pares de textos del modelo construido en los dos idiomas.
- Los P2 se verificaron dos veces: quien los encontró y una segunda lectura contra la fuente.
- **Qué se tomó como fuente:** los registros de sesión (`sessions.json`) y los acontecimientos. Los `.docx` y las transcripciones originales no están en el repositorio, así que la fidelidad a lo que pasó en la mesa no se pudo comprobar.

## 3. Comprobaciones pedidas

| Comprobación | Resultado |
|---|---|
| Referencias huérfanas | ✅ 0 |
| Identificadores duplicados | ✅ 0 |
| Relaciones contradictorias | ⚠️ Ninguna invertida ni duplicada; 5 citan un acontecimiento que no las respalda (DAT-10) |
| Fechas inconsistentes | ✅ Los 97 acontecimientos y las 11 sesiones coinciden con el calendario |
| Información desactualizada | ❌ DAT-02, DAT-03, DAT-05, DAT-16 |
| Estados de misiones | ✅ Los 7 cerrados coinciden con los registros; 1 duda (DAT-20) |
| Clasificación de relaciones | ✅ 53 con tipo y dirección correcta; 5 marcadas «sin confirmar» |
| Participantes de combates | ✅ Los 13 tienen respaldo, con bando y desenlace correctos |
| Cálculo de compromisos | ✅ Los 5 dan la fecha que sale de los registros; pero ver [FUN-02](FUNCTIONAL_TEST_REPORT.md) |
| Diferencias entre idiomas | ❌ DAT-04, I18N-01 a I18N-05, I18N-13 |
| Más certeza que la fuente | ❌ DAT-06, DAT-13, I18N-07 |

### Qué pasa al incorporar una sesión nueva

Se simuló una sesión 18 en una copia del proyecto:

- **La página se actualiza sola y bien:** fecha, Ahora, resumen, calendario y buscador.
- **Los compromisos vencidos se avisan**, pero si se los registra como vencidos desaparecen ([FUN-02](FUNCTIONAL_TEST_REPORT.md)).
- **La suite de pruebas falla** aunque los datos sean válidos ([REG-01](REGRESSION_TEST_REPORT.md)).
- **Nada avisa que un resumen de misión quedó viejo.** El validador comprueba vínculos, no sentido. Conviene sumar al procedimiento: *releer completo el resumen de cada misión que se toque*. Los tres casos de DAT-02 y DAT-03 son de este tipo.

## 4. Hallazgos de datos: P2

### DAT-01 · La misión de la voz le atribuye a la Reina Cuervo la oferta del dios
**P2 · Bug confirmado · Fidelidad narrativa · Misiones («The Voice Beneath the Temple»), en los dos idiomas**

- **Descripción:** el resumen dice que Mortis rechazó una salida que le ofrecía la Reina Cuervo. Ella no ofreció ninguna: la oferta es del dios, y ella advierte en contra.
- **Evidencia:**
  - `quests.voice-beneath-temple.summary`: «she overheard him **refuse the Raven Queen's way out**».
  - `s17_03`: «A deal would only turn their plight around, she answers […] Mortis refuses: his place in the balance matters more».
  - `quests.raven-queen.summary`, correcto: «Mortis refused any deal with the god of secrets».
- **Pasos:** `#/quests/quest/voice-beneath-temple` contra `#/quests/event/s17_03`.
- **Esperado:** rechaza el trato del dios de los secretos. **Observado:** rechaza la salida de la Reina Cuervo.
- **Archivos:** `data/quests.json`, `data/i18n/es-AR.json` («rechazar la salida que le ofrecía la Reina Cuervo»).
- **Solución:** reescribir la frase con las palabras de `s17_03`, en los dos idiomas.

### DAT-02 · «Los catorce» dice a la vez que Elías está de pie, armado, y que está preso
**P2 · Bug confirmado · Información desactualizada · Misiones («The Fourteen»), en los dos idiomas**

- **Descripción:** quedó una frase del cierre de la sesión 14 en presente; la siguiente ya cuenta la 15.
- **Evidencia:** `quests.the-fourteen.summary`: «**Elías still stands, pistol in hand.** In the clearing Eskeliga […] Elías and she both fell and **now lie prisoner**, his pistol taken as Ereldra's pact weapon.»
- **Pasos:** abrir `#/quests/quest/the-fourteen` y leer el resumen.
- **Esperado:** el estado actual (`s15_11`, `s16_04`: atado, en el templo). **Observado:** dos estados incompatibles seguidos.
- **Archivos:** `data/quests.json`, `data/i18n/es-AR.json` («Elías sigue en pie, pistola en mano»).
- **Solución:** quitar la frase o pasarla a pasado.

### DAT-03 · Dos misiones dejan el Barûk-Kazad en Kraghammer y como arma de pacto; ya no es así
**P2 · Bug confirmado · Información desactualizada · Misiones («Delivering the Barûk-Kazad», «The Axe and the Corrupted Dragon»), en los dos idiomas**

- **Descripción:** desde `s15_04`/`s15_08` el hacha está físicamente en la mano de Ereldra y fuera del pacto.
- **Evidencia:**
  - `quests.baruk-kazad.summary`: «The axe stayed behind under guard — though **it is Ereldra's pact weapon, and she can summon it** to her hand wherever she is.»
  - `quests.corrupted-dragon.summary`, primera mitad: «**it stays under guard in Kraghammer**, but Ereldra can call it to her as her pact weapon […] tells no one where it lies»; segunda mitad: «Ereldra has now called the axe to her hand […] **It is out of her pact**».
  - Sesión 15, efectos: «The Barûk-Kazad is in her hand but out of the pact». `battles.hunt-for-elias.consequences[2]` dice lo mismo.
- **Pasos:** abrir `#/quests/quest/baruk-kazad` y `#/quests/quest/corrupted-dragon`.
- **Esperado:** una sola situación, la última. **Observado:** `baruk-kazad` termina en una situación vencida; `corrupted-dragon` da las dos.
- **Archivos:** `data/quests.json`, `data/i18n/es-AR.json`.
- **Solución:** pasar a pasado lo de Bahamut y agregar a `baruk-kazad` que Ereldra la llamó en la sesión 15. El estado `completed` está bien.

### DAT-04 · El arco de Sorfon dice que «vino a Exandria» (solo en inglés)
**P2 · Bug confirmado · Diferencia entre idiomas · Arcos narrativos**

- **Descripción:** Exandria es el mundo; Sorfon es un caballero dwendaliano, o sea que ya era de ahí. Vino a Tal'Dorei.
- **Evidencia:**
  - `arcs.sorfon-origin.summary`: «Sorfon **came to Exandria** looking for an ancient temple».
  - Sesión 1, plot A: «Sorfon, a Dwendalian knight […] **has come to Tal'Dorei** hunting an ancient temple». `quests.temple-sarenrae.summary`: «Sorfon came to Tal'Dorei».
  - El texto aprobado (`CONTENT_PROPOSAL.md` §2) y el español dicen solo «Sorfon buscaba un templo antiguo»: el error entró al redactar el inglés.
- **Pasos:** abrir `#/arcs/arc/sorfon-origin` en inglés y en español.
- **Esperado:** llega a Tal'Dorei, o no se dice de dónde a dónde. **Observado:** el inglés dice que vino a Exandria.
- **Archivos:** `data/arcs.json`.
- **Solución:** «came to Tal'Dorei» o calcar el español.

### DAT-05 · Las misiones y el registro 17 siguen dudando de que la voz sea Torog
**P2 · Bug confirmado · Certeza · Misiones, Sesiones y «Ahora»**

- **Descripción:** en `s17_11` Torog aparece y se lo nombra; el DM aprobó que desde ahí es seguro. Arcos, relaciones y compromisos lo respetan; las misiones no se actualizaron.
- **Evidencia:**
  - `quests.voice-beneath-temple.summary`: «**almost certainly Torog (?)**».
  - `quests.soul-forge`: `giver` «Torog, the Crawling King» y `summary` «struck a pact with the voice that had been in her head: **Torog (?)**».
  - `quests.ashardalon.summary`: «conjured for her by **Torog (?)**» y, en la frase siguiente, «**Torog** says».
  - `quests.corrupted-dragon.summary`: «Pelor has since named the corrupter: **Torog**» y después «**Torog (?)** now says».
  - Sesión 17, efectos 1 y 2, seguidos en la tarjeta de Ereldra en «Ahora»: «a pact with **Torog (?)**» / «residuum conjured by **Torog**».
- **Pasos:** `#/now`, tarjeta de Ereldra; o `nowOf(model).party`.
- **Esperado:** un solo grado de certeza en los textos de estado actual. **Observado:** conviven «Torog» y «Torog (?)», a veces en frases seguidas.
- **Archivos:** `data/quests.json`, `data/sessions.json` (17), `data/i18n/es-AR.json`.
- **Solución:** en los textos de estado actual (misiones), quitar la duda. No tocar lo anterior a `s17_11` (`s11_06`, `s16_12`, registros 11 y 16): ahí la duda es la de ese momento. Para el registro 17, que decida el DM si se retoca.

### DAT-06 · «Hunted and Watched» afirma que La Toma caza a Mortis; la única fuente es un diablillo que mentía
**P2 · Bug confirmado · Certeza mayor que la fuente · Misiones, contra el grafo**

- **Evidencia:**
  - `quests.hunted.summary`: «named its master: La Toma […] — **and they are hunting Mortis**». Más abajo: «Mortis now believes that imp lied about La Toma to shield its true master».
  - `npcs.la-toma.relations[mortis]`: «**Said to be** their prey», `certainty: "suspected"` (N7, aprobada así).
  - `s13_10`: «Mortis now believes the imp at Ubu's feet lied about La Toma». `s13_11`: «The imp was Elías's familiar all along, lying for its master».
- **Pasos:** abrir `#/quests/quest/hunted` y comparar con la relación en `#/characters/character/la-toma`.
- **Esperado:** «dijo que cazan a Mortis». **Observado:** un hecho, desmentido tres frases después.
- **Archivos:** `data/quests.json`, `data/i18n/es-AR.json` («y están cazando a Mortis»). Los registros 10 y 11 dicen lo mismo, pero son la foto de ese momento.
- **Solución:** atribuirlo al diablillo. **Pregunta al DM:** el diablillo de Ubu (`s10_04`) ¿era también el de Elías? «All along» lo sugiere; el registro 13 solo dice «the party now suspects».

### DAT-07 · El templo antiguo perdido y el Templo de Sarenrae de Vasselheim son la misma ficha
**P2 · Bug confirmado · Vínculo incorrecto · Lugares, Sesiones**

- **Descripción:** el registro 2 llama «Temple of Sarenrae» al templo perdido. Como los nombres se enlazan por coincidencia exacta, esa nota va a la ficha del templo de Vasselheim. El antiguo está a 27 km y no tiene ficha.
- **Evidencia:**
  - Sesión 2, plot A, `npcs[4]`: «Temple of Sarenrae — **lost ancient temple where Sorfon's mother trained — destination unknown**».
  - `s13_05`: «Sarenrae's ancient temple — Pike marks it on their map of Issylra, some 27 km north in the mountains».
  - Modelo construido: `placeById.get("temple-of-sarenrae").notes[0]` = esa nota, `session: 2`.
- **Pasos:** `#/places/place/temple-of-sarenrae`, «De los registros de sesión», primera entrada; y el enlace desde la sesión 2.
- **Esperado:** la nota en una ficha propia, o sin enlace. **Observado:** el templo donde el grupo está hace cinco sesiones figura como perdido, con destino desconocido.
- **Archivos:** `data/sessions.json` (2), `data/locations.json`.
- **Solución:** crear el lugar del templo antiguo y darle ese nombre en el registro 2 (o distinguirlo solo ahí). **Pregunta al DM:** ¿cómo se llama? ¿Tiene posición en el mapa?

### DAT-08 · La noche del día 38: Locus está dentro de la capilla donde no puede entrar, y el grupo duerme en dos lugares
**P2 · Riesgo potencial · Contradicción · Crónica, Lugares**

- **Evidencia:**
  - `s11_04`: `igLabel` «The chapel, that night», `locationId: "chapel-of-pelor"`, `npcIds` con `locus`: «hurt if he acts against it, **as when he tries to speak of the book**».
  - `s12_07`: «Locus **cannot set foot in Pelor's temple** and waits outside», también en `chapel-of-pelor`. Registro 12: «Locus cannot enter Pelor's temple, so he waited outside».
  - `s11_03`: «while they **lodge in the chapel**». Registro 12, inicio, unas horas después: «**The inn** in the small hours — Locus clinging to the ceiling».
- **Duda:** pueden haberse mudado, o `s11_04` pudo pasar en la posada. Nada lo dice.
- **Pasos:** abrir `#/chronicle/event/s11_04` y `#/chronicle/event/s12_07`.
- **Esperado:** Locus donde puede entrar, y una sola noche para el grupo. **Observado:** dos situaciones incompatibles, sin explicación.
- **Archivos:** `data/events.json` (`s11_04`).
- **Pregunta al DM:** ¿dónde leyeron el libro, y dónde durmió el grupo esa noche?
- **Solución:** ninguna hasta tener la respuesta; después, corregir el lugar o el texto de `s11_04`.

### DAT-13 · «Los catorce» da por hecho lo que las relaciones dejan sin confirmar
**P2 · Riesgo potencial · Certeza mayor que la fuente · Misiones, Combates, Grafo**

- **Evidencia:** `quests.the-fourteen.summary`: «Fungrim […] refused. **Elías did not**», «Eskeliga, **another of them**». Las tres relaciones con Ashardalon: «Likely…», `suspected` (U10: «Dejarlos sin confirmar»). `battles.hunt-for-elias.context` afirma «Fungrim (?) refused», que en `s13_11` es lo que Fungrim **cuenta** de sí mismo.
- **Pasos:** comparar `#/quests/quest/the-fourteen` con `#/characters/character/elias`.
- **Esperado:** la misma certeza en la misión y en las relaciones. **Observado:** hecho en una, «sin confirmar» en la otra.
- **Archivos:** `data/quests.json`, `data/npcs.json`, `data/battles.json`, `data/i18n/es-AR.json`.
- **Solución:** «probablemente otra de ellos» y «Fungrim dice que se negó»; o, si para la mesa ya es seguro, confirmar las relaciones. **Pregunta al DM:** ¿cuál de las dos?

## 5. Hallazgos de datos: P3

### DAT-09 · Acontecimientos que nombran a alguien sin enlazarlo
**P3 · Bug confirmado · Vínculos faltantes · Crónica, Personajes, filtro por personaje**

- **Descripción:** faltan en `npcIds`, así que no salen en su ficha ni en el filtro.
- **Evidencia:** la tabla siguiente.

| Acontecimiento | Falta | Lo que dice |
|---|---|---|
| `s13_09` | `ripley` | «which Ripley mass-produced at the cost of her life» |
| `s15_10` | `zerxus` | «her special bond with the lord of Dis» (alias suyo) |
| `s13_11`, `s17_04`, `s17_15` | `ashardalon` | «Ashardalon has told his other warlocks she must die»… |
| `s14_07` | `elias` | «follow Elías's smell of leather oil» |
| `s17_15` | `baba-yaga` | «a page of Baba Yaga's book» |
| `s16_09` | `pike` | «Zerxus, whom Pike suggested for Ravenloft» |
| `s16_10` | `cassandra` | «Alone with the sleeping Cassandra» |
| `s1_02`, `s1_03` | `pelor` | «Sorfon serves Pelor», «two devotees of Pelor» |

- Siete relaciones citan como prueba un acontecimiento que no enlaza a una de las partes: Ubu → Bahamut (`s10_04`), Fungrim → Ashardalon (`s13_11`), Elías → Ashardalon (`s15_09`), Zerxus → Pike (`s15_10`), Pelor → Sorfon (`s1_02`), Pelor → Ayante (`s1_03`), los fieles de Sarenrae → Sarenrae (`s16_04`).
- El criterio actual no es parejo: otras menciones sí están enlazadas (`caval` y `pelor` en `s16_14`).
- **Pasos:** `#/characters/character/ripley`: no lista `s13_09`.
- **Esperado:** cada persona nombrada y con ficha figura en el acontecimiento. **Observado:** faltan los de la tabla.
- **Archivos:** `data/events.json`. **Solución:** agregar los enlaces; Ripley, Zerxus y Ashardalon primero.

### DAT-10 · Relaciones cuyo texto cuenta algo que sus acontecimientos no muestran
**P3 · Bug confirmado · Evidencia de relaciones · Personajes, Grafo**

- **Evidencia:** la tabla siguiente.

| Relación | Texto | `eventIds` | Dónde pasa |
|---|---|---|---|
| Fungrim → Elías | «saved from the axe's light» | `s14_01` `s16_02` | `s15_05` |
| Elías → Ereldra | «who took his pistol as her pact weapon» | `s13_11` `s15_01` `s15_11` | `s15_08` |
| Fungrim → Ereldra | «called by breaking his pendant» | `s13_03` `s13_11` | `s13_10` |
| Melissa → Sorfon | «then slept on her carpet» | `s16_15` `s16_16` | `s16_17` |
| Sarenrae → Elira | «Her devotee, a priestess of her temple» | `s16_06` (solo «his mother asked him to seek Sarenrae's ancient teachings») | registro 1; `s16_07` en parte |

- En la primera, «saved» además afirma una intención que `s15_05` deja abierta: «whether that was betrayal, the party cannot tell».
- **Pasos:** abrir la ficha de cada persona y ver «Relaciones en detalle».
- **Esperado:** la relación cita el acontecimiento donde pasa lo que cuenta. **Observado:** cita otros.
- **Archivos:** `data/npcs.json`. **Solución:** sumar el acontecimiento que falta. No cambia tipo ni certeza.

### DAT-11 · ¿Dónde se crió Sorfon?
**P3 · Riesgo potencial · Contradicción · Sesiones, Personajes**

- **Evidencia:** sesión 1: «His mother is a priestess of Sarenrae's temple, **where he was raised**». `s16_07`: «the temple misread the message, and **his mother fled with him**. Dargan, the miner who took her in and raised Sorfon». Elira sigue además en la facción `sarenraes-faithful`.
- **Duda:** puede ser lo que Sorfon creía en la sesión 1, o que se criara cerca de otro templo.
- **Pasos:** comparar `#/sessions/session/1` con `#/chronicle/event/s16_07`.
- **Esperado:** una sola historia, o que se diga que cambió. **Observado:** dos versiones sin aclarar.
- **Archivos:** `data/sessions.json`, `data/i18n/es-AR.json`.
- **Pregunta al DM:** ¿el registro 1 es la versión vieja de Sorfon o un error? ¿Elira sigue siendo sacerdotisa?
- **Solución:** según la respuesta, aclarar el registro 1 o dejarlo como lo que Sorfon creía.

### DAT-12 · Sorfon, dormido y escuchando a la vez; y nadie cuenta cómo Ayante volvió a la alfombra
**P3 · Bug confirmado · Contradicción · Sesiones, Crónica**

- **Evidencia:** registro 17, inicio: «the drunk Sorfon **asleep** behind them». `s17_06`: «the drunk Sorfon lying behind them and **hearing every word**». `s17_07`: «and he **wakes**».
- El final de `s16_17` deja a Ayante solo («Melissa, the carpet and the sleeping Sorfon are gone»); `s17_06` empieza con los tres en la alfombra.
- **Pasos:** comparar el inicio de `#/sessions/session/17` con `#/chronicle/event/s17_06` y `s17_07`.
- **Esperado:** despierto o dormido, no las dos cosas. **Observado:** las dos.
- **Archivos:** `data/events.json`, `data/sessions.json` (17), `data/i18n/es-AR.json`. **Pregunta al DM:** ¿Sorfon se hacía el dormido? ¿Cómo se reencontraron?
- **Solución:** según la respuesta, ajustar una palabra en el registro o en `s17_06`.

### DAT-14 · Que Zerxus gobierna Dis tiene tres grados de certeza
**P3 · Riesgo potencial · Certeza · Personajes, Misiones, Compromisos**

- **Evidencia:** `s16_08`: «Ereldra **has heard from colleagues** that he rules Dis». `commitments.ashardalon-dis-castle`: «who rules Dis **by what Ereldra has heard**». Como hecho: registro 16 («now the lord of Dis»), `quests.strahd` («Zerxus, the lord of Dis»), el alias de `npcs.zerxus` y su relación `confirmed`.
- **Pasos:** comparar `#/chronicle/event/s16_08`, `#/quests/quest/strahd` y `#/characters/character/zerxus`.
- **Esperado:** un solo grado de certeza. **Observado:** tres.
- **Archivos:** `data/npcs.json`, `data/quests.json`, `data/commitments.json`, `data/i18n/es-AR.json`.
- **Pregunta al DM:** ¿es seguro? Si lo es, sobra la cautela del compromiso; si no, la relación y el alias dicen de más.
- **Solución:** según la respuesta, igualar la certeza en los cinco lugares.

### DAT-15 · Las 24 horas: cuatro exigencias en Compromisos, dos en la misión
**P3 · Riesgo potencial · Consistencia entre resúmenes · Compromisos, Misiones**

- **Descripción:** que el plazo cubra las cuatro lo estimó el DM y no se discute. Falta alinear el texto de la misión.
- **Evidencia:** `quests.ashardalon.summary` y registro 15: «a sample of the white stone and page 666 […] **within 24 hours**, Pike's directions […], and a heart». `commitments.ashardalon-heart` y `ashardalon-dis-castle`: `deadline.text` «twenty-four hours». `s15_10` admite las dos lecturas.
- **Pasos:** comparar `#/quests/quest/ashardalon` con «Plazos» en `#/now`.
- **Esperado:** la misión aclara que el plazo se estima para todo. **Observado:** la misión pone plazo a dos exigencias y Ahora a cuatro.
- **Archivos:** `data/quests.json`, `data/i18n/es-AR.json`.
- **Solución:** que la misión diga que el plazo probablemente vale para todo.

### DAT-16 · La misión de Ashardalon todavía muestra a Ereldra leal
**P3 · Bug confirmado · Información desactualizada · Misiones**

- **Evidencia:** `quests.ashardalon.summary`: «She **professes loyalty** while serving the patron's true objective» (es de `s8_04`). `s17_13`: «All Ereldra wants is to be free of her patron. The deal: she gets Torog into the Soul Forge, he frees her». El resumen llega a la sesión 17 y no menciona el pacto.
- **Pasos:** comparar `#/quests/quest/ashardalon` con `#/chronicle/event/s17_13`.
- **Esperado:** el resumen refleja la sesión 17. **Observado:** todavía la muestra leal.
- **Archivos:** `data/quests.json`, `data/i18n/es-AR.json`.
- **Solución:** pasar la frase a pasado y mencionar el pacto, que hoy solo está en «The Soul Forge».

### DAT-17 · «Salenroy»
**P3 · Bug confirmado · Nombre dudoso · Sesiones, Lugares**

- **Evidencia:** sesión 8, plot «Pelor's Charge», `npcs[3]`: «Temple of Sarenrae», `region: "Salenroy"`. Los registros 12, 13, 16 y 17 y `locations.json` lo ponen en Vasselheim. «Salenroy» no aparece en ningún otro lado, y se ve en la ficha del templo.
- **Pasos:** abrir `#/places/place/temple-of-sarenrae` y buscar «Salenroy».
- **Esperado:** Vasselheim, como en los demás registros. **Observado:** un nombre que no aparece en ningún otro lado.
- **Archivos:** `data/sessions.json`, `data/i18n/es-AR.json`. **Pregunta al DM:** ¿es una mala transcripción, o el nombre de un barrio?
- **Solución:** según la respuesta, corregir la región o crear el barrio.

### DAT-18 · Un dato de Haftifaflmorhen sin respaldo
**P3 · Riesgo potencial · Dato sin fuente · Misiones**

- **Evidencia:** `quests.corrupted-dragon.summary`: «Haftifaflmorhen was **a noble dragon, ready to give his life for his best friend**, until he refused one of Torog's deals». `s17_13` y el registro 17 solo cuentan que rechazó un trato.
- **Pasos:** abrir `#/quests/quest/corrupted-dragon` y buscar «noble dragon» en `events.json` y `sessions.json`: no aparece.
- **Esperado:** todo dato del resumen está en algún registro. **Observado:** este no.
- **Archivos:** `data/quests.json`, `data/events.json`, `data/i18n/es-AR.json`.
- **Pregunta al DM:** ¿Torog lo dijo en la mesa? Si sí, sumarlo a `s17_13`; si no, sacarlo.
- **Solución:** según la respuesta, sumarlo al acontecimiento o quitarlo del resumen.

### DAT-20 · El libro de Baba Yaga figura cerrado y mueve tres hilos abiertos
**P3 · Riesgo potencial · Estado de misión · Misiones**

- **Evidencia:** `quests.witchs-book`: `completed`, `sessions: [2, 10]`, termina en «stowing it in the bag of holding». Después: `s11_04`, `s15_10`, `s16_10`, `s17_13`, `s17_14`. En `s10_03` «Mortis vows to warn the others before ever opening it»; en `s16_10` lo abre «Alone with the sleeping Cassandra», y nada señala la promesa rota.
- **Duda:** el registro 10 la cierra de forma expresa, así que el estado es fiel a la fuente.
- **Pasos:** abrir `#/quests/quest/witchs-book`.
- **Esperado:** un estado acorde con los hechos posteriores. **Observado:** cerrada, mientras el libro sigue moviendo la trama.
- **Archivos:** `data/quests.json`.
- **Pregunta al DM:** ¿sigue cerrada, se reabre, o el libro vive ahora en las otras misiones?
- **Solución:** según la respuesta, dejarla, reabrirla o enlazar el libro a las otras misiones.

### DAT-21 · Diferencias menores entre registros y acontecimientos
**P3 · Riesgo potencial · Contradicciones menores · Sesiones, Crónica**

- **Evidencia:** la tabla siguiente.

| Tema | Una fuente | La otra | Pregunta |
|---|---|---|---|
| Distancia a Elías | `s13_11`, registro 13: «a cave some **3 km** northwest» | `s14_01`: «a sniper some **8 km** up the slope» | ¿Línea recta y camino, o un error? |
| Ropa de Ayante | Registro 14: «his armour and gear are **in the bag of holding**» | `s16_04`: «the things he **left with a priestess**» | ¿Dónde estaban? |
| La familia de Ereldra | `s13_01`: paga el doble «to **reach her family**, far away» | Registro 17: «a family **she is looking for**» | ¿Sabe dónde está? |
| Muerte de Ripley | `s13_09`: la pólvora, «at the cost of her life» | Registro 16: «died **trying to revive a dragon**» | ¿Es la misma muerte? |
| Edad de Mortis | Registro 2: «approximately **300 years** out of time» | Registro 16: «as Mortis has been for **800 years**» | ¿Cuál vale? (Los 800.000 de `s17_15` son un insulto.) |
| El mazo | Registro 10: «**Deck of Many Things** draws (~8 h)» | `s11_01`: «Deck of Illusions […] **not** the deadly Deck of Many Things» | ¿Son dos mazos? |
| Último descanso | Registro 11, `rest`: «that morning» del 38 | Registro 11, efectos: «after **the night's rest**» | ¿Descansaron esa noche? |
| Elías y Ayante | Registro 14, efectos: Elías «**now knows** Ayante's face» | `s14_04`: ya lo conocía «from a bar in Emon» | — |

- **Pasos:** abrir cada entrada citada.
- **Esperado:** datos compatibles o explicados. **Observado:** sin explicación.
- **Archivos:** `data/sessions.json`, `data/events.json`, `data/i18n/es-AR.json`.
- **Solución:** no corregir por deducción; responder cada fila y ajustar el texto que corresponda.

### DAT-22 · Pines del mapa: otros planos ubicados en Vasselheim, y un mismo lugar en varios puntos
**P3 · Bug confirmado · Coordenadas · Mapa**

- **Evidencia:** los puntos siguientes.
- **Otros planos con pin:** `docs/data-model.md` pide dejar sin `xp`/`yp` los acontecimientos sin lugar en el mapa («a dream, a vision, **another plane**»). Los tienen los ocho que pasan en otro plano: `s12_03`, `s16_14`, `s17_02`, `s17_03` (Páramo Sombrío), `s13_07`, `s13_08` (Dis), `s15_09`, `s15_10` (Nueve Infiernos). Ninguno de los 97 acontecimientos está sin posición.
- **Un lugar, varios puntos:** en Vasselheim los pines cambian por sesión. `chapel-of-pelor` está en tres (30/26,3 · 29,6/25,9 · 29,2/25,5); `temple-of-sarenrae`, `mountain-clearing`, `main-avenue`, `traders-stall` y `vasselheim`, en dos. En la sesión 14 el templo (`s14_01`, `s14_02`) comparte el punto 28,4/24,7 con la montaña.
- `s8_03`, «The road west», día 33, conserva el punto de Kraghammer.
- **Duda:** puede ser a propósito (dónde quedó el cuerpo; separar las sesiones), pero no lo encontré documentado.
- **Pasos:** abrir `#/map` y buscar los acontecimientos de la sesión 12 y 17.
- **Esperado:** lo que indica la documentación: sin pin para otros planos. **Observado:** ocho pines en Vasselheim o sus alrededores.
- **Archivos:** `data/events.json`, `docs/data-model.md`.
- **Solución:** decidir la regla y escribirla, o ajustar los pines en el editor del mapa. **Pregunta al DM:** ¿es intencional?

### DAT-23 · Nombres que podrían ser la misma persona
**P3 · Riesgo potencial · Identidades posibles · Personajes, Buscador**

- **Evidencia:** los puntos siguientes.
- **Cromo (?)** (`s15_09`, dos misiones) no tiene ficha. El registro 15 anota «perhaps the **Cromulus (?)** Bahamut spoke of». ¿Son el mismo?
- «Cromo (?), a dragon who hates **him**» es ambiguo en `s15_09` y en las misiones: ¿odia a Haftifaflmorhen (registro 15: «no friend of Haftifaflmorhen») o a Ashardalon?
- **«Unknown Vox Machina member»** (registro 2: emisario de la Reina Cuervo, en otro plano) y **Vax'ildan** (su campeón, `s12_03`): ¿son el mismo?
- Registro 8, la frase de Pelor: «The sacrament of **Toro** must manifest». Registro 11: Torog, «also heard as "**Toro**/Luto"». ¿La frase nombra a Torog?
- Registro 14: Elías «once shot out one of Haftifaflmorhen's eyes». ¿Fue en Kraghammer? Completa la pregunta U7.
- **Pasos:** buscar cada nombre en el buscador global.
- **Esperado:** una ficha por persona, si son la misma. **Observado:** dos nombres sin vínculo.
- **Archivos:** `data/npcs.json`, `data/sessions.json`.
- **Solución:** si son la misma persona, sumar el nombre como alias; si no, dejarlo.

### DAT-24 · Compromisos narrados que no están registrados
**P3 · Mejora · Compromisos · Ahora, Calendario**

- **Evidencia:** los puntos siguientes.
- **El pacto con Torog** (`s17_13`): «she gets Torog into the Soul Forge, he frees her». Es la obligación más nueva de Ereldra. No tiene plazo, y el modelo lo admite («Sin plazo conocido»).
- **Devolver el hacha a Kraghammer** (`s13_01`): «its sender answering for the axe and **promising its return**». Tampoco tiene plazo. El permiso «within a day» ya se consideró en D2.
- **Poner a prueba a Ayante** (`s8_05`): «first put Ayante to the test». Ningún acontecimiento lo resuelve y `quests.pelor-charge` no lo menciona. ¿Ya pasó?
- **Pasos:** abrir `#/chronicle/calendar` › «Compromisos abiertos».
- **Esperado:** las obligaciones narradas figuran, aunque no tengan plazo. **Observado:** faltan estas tres.
- **Archivos:** `data/commitments.json`, `data/i18n/es-AR.json`.
- **Solución:** agregarlos con «Sin plazo conocido», si te sirven a la vista.

### DAT-25 · La marca «(?)» no sigue una regla
**P3 · Bug confirmado · Terminología · Todo el contenido**

- **Descripción:** según `session-log-template.md` marca una grafía dudosa. Se usa a medias y también para otra cosa.
- **Evidencia** (con marca / sin marca): Fungrim en `events` 2/18, en `commitments` 0/2, en `battles` 3/0; Aldis en `events` 1/3; Agro en `events` 2/2; Hungar en `battles` 4/3; Gerard Cousland en `arcs` 0/1. En «Ashardalon's (?) hoard» (`s16_01`) la duda es de quién es el tesoro, no cómo se escribe.
- **Pasos:** buscar «Fungrim» y comparar los textos.
- **Esperado:** una regla. **Observado:** con y sin marca, sin criterio.
- **Archivos:** `data/*.json`, `data/i18n/es-AR.json`.
- **Solución:** definir la regla (por ejemplo, la primera mención de cada texto) y separar «grafía dudosa» de «hecho dudoso». **Pregunta al DM:** ¿ya se pueden confirmar algunas grafías?

### DAT-26 · Terminología y detalles del inglés
**P3 · Mejora · Terminología · Contenido en inglés**

- **Evidencia:** los puntos siguientes.
- `armor` (9) y `armour` (7) conviven; el resto usa grafía británica («colours», «favour», «grey»).
- «the Baruk» dos veces en el registro 8, por Barûk-Kazad.
- Sarenrae: «Eternal Light» y «goddess of the dawn» (registro 2); en el resto «the Everlight», y el del alba es Pelor («the Dawnfather»).
- La Reina Cuervo es «patron» de Mortis (registros 2 y 8, `quests.raven-queen`) y «matron» desde la sesión 12.
- `s16_09`: «any threat **he** makes […] **His** leverage is that **he** knows the way out» es Mortis (registro 16: «Mortis knows the way out»), pero se lee como Ripley. **Para quien revisa la traducción:** el español «Su ventaja es que conoce la salida» también se lee como de Ripley.
- `id` `eskliga` para Eskeliga: solo se ve en la URL. No conviene cambiarlo: rompería enlaces y favoritos.
- `quests.raven-queen.sessions` incluye la 8 y `quests.tyr-forge.sessions` la 11 sin acontecimiento ni plot enlazado (solo una nota y un efecto).
- `arcs.mortis-past.questIds` omite `shadowfell-audience`, cuyo acontecimiento (`s12_03`) es un momento del arco.
- `damali` es `site`; el registro 1 lo llama «the port they sailed from».
- **Pasos:** buscar cada término en la versión en inglés.
- **Esperado:** una forma por término. **Observado:** dos.
- **Archivos:** `data/sessions.json`, `data/events.json`, `data/quests.json`, `data/arcs.json`.
- **Solución:** unificar cada término cuando se toque ese texto.

## 6. Hallazgos de textos y traducción: P2

### I18N-01 · La ventaja de Mortis pasa a ser de Ripley
**P2 · Bug confirmado · Traducción · Crónica, página del acontecimiento `s16_09`**

- **Descripción:** en inglés quien conoce la salida es Mortis («he»). En español el sujeto queda tácito después de «ella espera», y se entiende que la ventaja es de Ripley.
- **Evidencia:** `events.s16_09.summary`
  - EN: «any threat **he** makes is the opening she waits for. **His** leverage is that **he** knows the way out, and a soul must be revived there to leave.»
  - ES: «cualquier amenaza es la oportunidad que ella espera. **Su ventaja es que conoce la salida**, y un alma tiene que revivir allí para irse.»
  - Lo confirma `sessions.16.activePlots[3].notes[1]`: «and Mortis knows the way out» / «y Mortis conoce la salida».
- **Pasos:** `#/chronicle/event/s16_09` en ES y en EN.
- **Esperado:** se entiende que la salida la conoce Mortis. **Observado:** se entiende que la conoce Ripley.
- **Archivos:** `data/i18n/es-AR.json`; conviene nombrarlo también en `data/events.json`, donde «he» no tiene antecedente cercano.
- **Solución:** nombrar a Mortis en las dos frases.

### I18N-02 · «Primes» traducido como «Primordiales»
**P2 · Bug confirmado · Traducción · Registro de la sesión 11 y notas de la página del lugar**

- **Descripción:** los «Primes» son las Deidades Principales. En Exandria los primordiales son otros seres, así que cambia quiénes pelearon.
- **Evidencia:** `sessions.11.completedPlots[0].npcs[3].role`
  - EN: «where the Betrayers fought the **Primes**, as Bahamut recalled»
  - ES: «donde los Traidores lucharon contra los **Primordiales**, según recordó Bahamut»
  - El propio lore usa «Deidades Principales» en 6 textos: `lore.emon`, `lore.vasselheim`, `lore.pelor`, `lore.sarenrae`, `lore.raven-queen` y `lore.bahamut`.
- **Pasos:** `#/sessions/session/11`, trama cerrada de Bahamut, «PNJ y lugares».
- **Esperado:** «Deidades Principales». **Observado:** «Primordiales».
- **Archivos:** `data/i18n/es-AR.json`.
- **Solución:** «contra las Deidades Principales».

### I18N-03 · «La patrona de Ereldra es Ashardalon»
**P2 · Bug confirmado · Traducción · Registro de la sesión 11**

- **Descripción:** Ashardalon es «el patrón» en el resto de la crónica. En los registros de la campaña, «la patrona» es la Reina Cuervo, patrona de Mortis.
- **Evidencia:** `sessions.11.activePlots[3].notes[3]`
  - EN: «Ereldra's patron is Ashardalon, whose plans would be served by the axe»
  - ES: «**La patrona** de Ereldra es Ashardalon, a cuyos planes serviría el hacha»
- **Pasos:** `#/sessions/session/11`, notas de la trama del dragón.
- **Esperado:** «El patrón de Ereldra». **Observado:** «La patrona de Ereldra».
- **Archivos:** `data/i18n/es-AR.json`. **Solución:** corregir el género.

### I18N-04 · «ancient» traducido como «antiguo»
**P2 · Bug confirmado · Traducción · Sesión 8, `s8_04`, misión de Ashardalon, arco de Ereldra, combate de Kraghammer, lore**

- **Descripción:** antepuesto, «antiguo» significa «ex». «El antiguo patrón de Ereldra» dice que ya no lo es, y en la crónica todavía lo es. Además, la categoría de dragón aparece con dos traducciones.
- **Evidencia:**
  - `sessions.8.activePlots[2].npcs[0].role`: «Ereldra's **ancient** patron» → «el **antiguo patrón** de Ereldra».
  - «antiguo dragón rojo»: `events.s8_04.summary`, `quests.ashardalon.summary`, `arcs.ereldra-ashardalon.summary`. «antiguo dragón negro»: `battles.kraghammer-dragon.summary`. «dragones rojos antiguos»: `lore.ashardalon.summary`. Total: 5 textos.
  - «dragón rojo/negro anciano»: `sessions.8.activePlots[0].qt` y `[2].qt`, `sessions.11.activePlots[3].qt` y `.npcs[1].role`, `sessions.12.activePlots[2].npcs[2].role`, `quests.corrupted-dragon.summary`, `people.haftifaflmorhen.race`. Total: 7 textos.
- **Pasos:** `#/quests/quest/ashardalon` contra `#/sessions/session/8`.
- **Esperado:** una sola forma que no signifique «ex». **Observado:** 5 «antiguo» contra 7 «anciano», y «antiguo patrón».
- **Archivos:** `data/i18n/es-AR.json`.
- **Solución:** «dragón rojo/negro anciano» en los 5 textos; reescribir la línea del patrón (por ejemplo, «el patrón de Ereldra, un ser ancestral»).

### I18N-05 · «Registrado como “…”» muestra el nombre en inglés
**P2 · Bug confirmado · Localización · Páginas de personajes y lugares, notas de los registros de sesión**

- **Descripción:** la nota guarda siempre el nombre en inglés (`recordedAs: n.nameEn`) y la página lo muestra tal cual, aunque el nombre traducido existe en `es-AR.json`.
- **Evidencia:** `js/chronicle-model.js:667`; `index.html:4107` y `:4135`. En español salen 11 notas en inglés, en 9 páginas:

  | Página | Sesión | Se muestra | Traducción que ya existe |
  |---|---|---|---|
  | `sorfons-mother` (Elira) | 1, 2, 13 | Sorfon's mother | La madre de Sorfon |
  | `marco` | 10 | The custodian of Pelor's chapel | El custodio de la capilla de Pelor |
  | `tyr` | 12 | Tyr, the master smith | Tyr, el maestro herrero |
  | `pelor` | 12 | Pelor, the Dawnfather | Pelor, el Padre del Alba |
  | `sarenrae` | 12 | Sarenrae, the Everlight | Sarenrae, la Luz Eterna |
  | `bahamut` | 10 | The Archon of Bahamut | El arconte de Bahamut |
  | `temple-of-sarenrae` | 11 | Beneath the Temple of Sarenrae | Debajo del Templo de Sarenrae |
  | `main-avenue` | 11 | The main avenue crowd | La multitud de la avenida principal |
  | `war-district` | 11 | The war-district enclave of La Toma | El enclave de La Toma en el distrito de guerra |

  Las otras 9 notas («Percy», «Allura», «Torog (?)») son nombres iguales en los dos idiomas.
- **Pasos:** `#/characters/character/marco` en español.
- **Esperado:** el nombre en el idioma de la página. **Observado:** «Registrado como “The custodian of Pelor's chapel”».
- **Archivos:** `js/chronicle-model.js`, `index.html`, `locales/es-AR.js`.
- **Solución:** llevar en la nota también el nombre traducido y mostrar ese; mantener el inglés solo para enlazar. De paso, `person.recordedAs` usa comillas “ ” en español y las demás cadenas usan « » (`calendar.recordedAs` ya dice «registrado como «…»»).

### I18N-07 · El parentesco Cousland, hecho o probabilidad
**P2 · Bug confirmado · Certeza mayor que la fuente · Registro de la sesión 12**

- **Evidencia:** `sessions.12.completedPlots[0].qt`
  - EN: «The armor once belonged to **a Cousland ancestor of Sorfon's**.» / ES: «La armadura perteneció alguna vez a **un antepasado Cousland de Sorfon**.»
  - `events.s12_06` y `quests.tyr-forge`: «**likely** Sorfon's kin» / «**probablemente** pariente de Sorfon». La relación tiene `certainty: suspected` («Likely kin» / «Probable pariente») y `arcs.sorfon-origin.open[1]` también dice «likely» / «probablemente».
- **Pasos:** `#/sessions/session/12` contra `#/chronicle/event/s12_06`.
- **Esperado:** la misma certeza. **Observado:** «antepasado», sin matiz, en un solo lugar.
- **Archivos:** `data/sessions.json`, `data/i18n/es-AR.json`.
- **Solución:** que el DM confirme cuál vale; si sigue siendo probable, agregar el matiz en los dos idiomas.

### I18N-11 · «(?)» tiene tres significados y ninguno está explicado
**P2 · Mejora · Terminología · Toda la aplicación**

- **Descripción:** «(?)» aparece 82 veces en 63 textos en español. Según `docs/session-log-template.md:112` indica un nombre escrito de oído. En los datos también marca un hecho dudoso, y la página de personaje lo usa para una relación sospechada. El glosario no lo menciona.
- **Evidencia:** nombre de oído: «Fungrim (?)», «Hungar (?)». Hecho dudoso: `events.s16_01` «Ashardalon's (?) hoard» / «del tesoro de Ashardalon (?)», cuando el nombre Ashardalon no está en duda. Relación: `index.html:4111` agrega « (?)» cuando `certainty` es `suspected`. Además, los recorridos llaman «(?)» al botón de ayuda (`tour.helpD`, `tour.inviteLater`).
  - La marca falta en algunos textos: «Agro» en `events.s16_03` y `sessions.16.completedPlots[0].qt`; «Gerard Cousland» en `arcs.sorfon-origin.open[1]`; «Hungar» en `battles.hunt-for-elias` (`outcomes[0].note` y la nota de Ereldra, aunque ahí el nombre con marca ya salió antes).
- **Pasos:** buscar «(?)» en `locales/es-AR.js`: no hay texto que lo explique.
- **Esperado:** quien lee sabe qué está en duda. **Observado:** puede leer «(?)» como error o como duda sobre el hecho.
- **Archivos:** `locales/*.js` (`glossary`), `data/*.json`.
- **Solución:** una entrada en «Íconos y colores › Otras marcas» y reservar «(?)» para los nombres; decir los hechos dudosos con palabras.

## 7. Hallazgos de textos y traducción: P3

### I18N-12 · Mismo nombre o término con distinta traducción
**P3 · Bug confirmado · Terminología · Contenido en español**

- **Evidencia:** la tabla siguiente.

| Término | Forma A | Forma B |
|---|---|---|
| Título de misión *Hunted and Watched* | «Cazados y vigilados» (`quests.hunted.title`) | «Perseguidos y vigilados» (`sessions.10.activePlots[2].name`) |
| *dampir* | «dampiro» (20 textos) | «El dampir al que persiguen» (`people.la-toma.relations[0].label`) |
| *war district* | «distrito de la guerra» (4: `places.war-district` nombre y alias, `quests.hunted`, sesión 12) | «distrito de guerra» (4: sesión 10 ×3, sesión 11) |
| *The palace shrine of all gods* | «El santuario palaciego de todos los dioses» (`places.palace-shrine`) | «El santuario de todos los dioses del palacio» (`events.s11_05.igLabel`, sesión 11, `quests.raven-queen`) |
| *Beneath the Temple of Sarenrae* | «Bajo el Templo de Sarenrae» (alias del lugar) | «Debajo del Templo de Sarenrae» (sesión 11) |
| *Tyr the smith* | «Tyr el herrero» (ficha y misión) | «Tyr, el herrero» (sesión 11) |
| *See Invisibility* | «Ver invisibilidad» (`s10_04`, sesión 10) | «Ver lo invisible» (`s13_10`) |
| *Arcana* (habilidad) | «Arcano 23» (`s17_04`, `s17_15`, sesión 17 ×2) | «Conocimiento Arcano (22)» (sesión 10) |
| *cast down* (Pelor a Torog) | «derribó» (`s12_04`, sesión 12, `quests.corrupted-dragon`, `arcs.torog`) | «derrocó» (`quests.voice-beneath-temple`, `people.pelor.relations[2]` ×2) |
| *chainmail* | «cota de mallas» (`s12_06`, `quests.tyr-forge`) | «cota de malla» (sesión 12 ×2) |
| *forge* (Ashardalon) | «forja» (resto) | «fragua» (`sessions.13.activePlots[1].notes[0]`) |
| *crossroads* | «encrucijada» (`s10_05`, `quests.bahamut-meeting`) | «cruce de caminos» (sesiones 10 y 11) |
| *central path* | «sendero central» (`s10_05.igLabel`) | «camino central» (sesión 10) |
| *matron* (Reina Cuervo) | «patrona» (resto) | «señora» (`s12_03`) |
| *Archon* | «Arconte» (3 textos) | «arconte» (8 textos) |
| *contest of wills / tug / struggle* (inglés también distinto) | «pulseada» (`s15_08.title`, `arcs.ereldra-ashardalon`) | «pulso de voluntades» (`s15_08.summary`, botín del combate) |
| *vampire/dampir monster-hunters* | «cazadores de monstruos vampíricos» (`s11_04`, `quests.locus`) | «…vampiros» (sesión 11), «…dampiro» sin concordancia (sesión 12) |

- **Pasos:** abrir las entradas citadas. 
- **Esperado:** la misma forma en todos los registros; en particular, los nombres del registro iguales a los de la ficha que enlazan. **Observado:** 17 términos con dos o más formas.
- **Archivos:** `data/i18n/es-AR.json`.
- **Solución:** elegir una forma por término (para nombres, la de la ficha) y anotarlas en un glosario breve de traducción en `docs/`.

### I18N-13 · Detalles agregados o cambiados entre idiomas
**P3 · Bug confirmado · Diferencia entre idiomas · Acontecimientos y registros de sesión**

- **Evidencia:**
  - `events.s10_01.summary`: «take up pilgrim **rights**» → «asumen los **ritos** de peregrino». `sessions.10` traduce lo mismo como «derechos de peregrino» ×2. `s11_03` dice «pilgrim **rites**» → «ritos». Queda sin definir si son derechos o ritos.
  - `events.s17_15.summary` y `sessions.17.activePlots[3].notes[0]`: el español agrega «**todo el tiempo**» a una cita textual («whose dead girlfriend tells him what to do» → «cuya novia muerta le dice qué hacer todo el tiempo»). Si la frase se dijo en español, lo incompleto es el inglés.
  - `events.s16_01.summary` y `sessions.16.activePlots[2].qt`: «it goes **home**» → «vuelve **a su plano**». El inglés del acontecimiento no dice que sea otro plano.
  - `sessions.11.startedHere`: «a Deck of Illusions drawn» → «sacada **una carta** de la Baraja de ilusiones»; `events.s11_01` dice «saca **cartas**».
- **Pasos:** abrir cada entrada en los dos idiomas.
- **Esperado:** el mismo contenido. **Observado:** diferencias menores de dato.
- **Archivos:** `data/events.json`, `data/sessions.json`, `data/i18n/es-AR.json`.
- **Solución:** consultar al DM por derechos/ritos y por la cita; ajustar el resto al inglés.

### I18N-14 · «1 relaciones» en la descripción accesible del grafo
**P3 · Bug confirmado · Localización · Grafo de relaciones, lectores de pantalla**

- **Descripción:** `graph.aria` no tiene plural.
- **Evidencia:** `js/chronicle-graph-view.js:222`; ES «{people} personas, {edges} relaciones», EN «{people} people, {edges} relations». 17 de 55 personajes tienen una sola relación, por ejemplo Diomedes, Pike Trickfoot, Allura Vysoren y Haftifaflmorhen: «2 personas, 1 relaciones» / «2 people, 1 relations».
- **Pasos:** `#/characters/graph/diomedes`, `aria-label` del SVG.
- **Esperado:** «1 relación». **Observado:** «1 relaciones».
- **Archivos:** `locales/graph.{en,es-AR}.js`, `js/chronicle-graph-view.js`.
- **Solución:** componerlo con dos claves `{one, other}`.

### I18N-15 · Pie de la Crónica con un recorrido fijo
**P3 · Bug confirmado · Texto fijo · Crónica, línea final**

- **Descripción:** el texto lleva escrito un recorrido que no sale de los datos. Las sesiones 1 y 2 transcurren en Emon, así que la crónica no empieza en Kraghammer; y al sumar sesiones en otro lugar quedará todavía más viejo.
- **Evidencia:** `chronicle.endnote`: «Sesión {n} registrada · Kraghammer → Vasselheim.» / «Session {n} logged · Kraghammer → Vasselheim.» Se usa en `index.html:4463` y se muestra en `index.html:1540`.
- **Pasos:** final de `#/chronicle`.
- **Esperado:** nada fijo sobre la campaña en los textos de interfaz. **Observado:** un tramo parcial fijo.
- **Archivos:** `locales/en.js:202`, `locales/es-AR.js:202`.
- **Solución:** dejar «Sesión {n} registrada.» o tomar los lugares del modelo.

### I18N-16 · El Taller nombra los campos distinto que la página
**P3 · Bug confirmado · Terminología · Taller del Cronista**

- **Evidencia:** con el mismo inglés en los dos lados:

| Inglés | Página pública | Taller |
|---|---|---|
| Still unresolved | «Qué queda pendiente» (`event.unresolved`) | «Qué quedó sin resolver» (`taller.f.unresolved`) |
| Highlights | «Acontecimientos destacados» (`recap.highlights`) | «Momentos destacados» (`taller.f.highlights`) |
| Role | «Rol» (`find.field.role`) | «Papel» (`taller.f.npcRole`), «Papel o rol» (`taller.f.role`) |
| Party members | «Miembros del grupo» (`chronicle.partyMembers`) | «Personajes del grupo» (`taller.f.characterIds`) |

- **Pasos:** abrir `#/taller` y comparar con la página del acontecimiento.
- **Esperado:** el DM reconoce el campo por el nombre que ve publicado. **Observado:** otra palabra.
- **Archivos:** `locales/taller.es-AR.js`; revisar también `docs/editor-guide.md`, que cita esas etiquetas.
- **Solución:** usar en el Taller las palabras de la página.

### I18N-17 · Un mismo concepto de la interfaz con varias palabras
**P3 · Mejora · Terminología · Toda la interfaz**

- **Evidencia:**
  - **aquí / acá:** 4 «aquí» (`common.nothingYet`, `arcs.block.place`, `battles.block.place`, `graph.card.centreHere`) contra 26 «acá».
  - **Estado de misión:** la etiqueta es «En curso» / «In progress», pero Ahora dice «misiones activas» / «active quests» (`now.noQuests`, `now.onCards`, `now.allQuests`) y el recorrido inglés dice «active, completed…» (`tour.questsD`). En arcos la etiqueta es «Activo» y el encabezado dice «en curso» (`arcs.sub`).
  - **ficha:** la página de una entidad (`help.faq.a2`, `tour.entryD`, `graph.card.open`, `saved.noFavorites`), la tarjeta emergente del mapa (`tour.mapCardD`, `tour.popupD`, `tour.popupNoneT`) y las tarjetas de Ahora (`now.onCards`). También se dice «entrada» (`saved.sub`, «Leer entrada»).
  - **recorrido:** la visita guiada (`help.toursH`) y el viaje de un personaje en el mapa (`map.showRoutes`, `map.noRoute`). La visita también se llama «tutorial» (`tour.skip`, `tour.more`).
  - **Noche de juego:** `nav.desc.sessions` dice «encuentro real de juego»; `help.faq.a1` y `tour.sessionsD` dicen «noche de juego». «Encuentro» es además un tipo de acontecimiento.
  - **Orden:** «Recientes primero» (Crónica, Sesiones) contra «Más recientes primero» (Combates).
- **Pasos:** abrir las entradas citadas. **Esperado:** una palabra por concepto. **Observado:** lo anterior.
- **Archivos:** `locales/*.js`.
- **Solución:** «acá»; «en curso» para misiones; reservar «ficha» para la página y «tarjeta» para lo emergente; «recorrido» para la visita y «viajes» para el mapa.

### I18N-18 · Vocabulario de certeza y de dato desconocido
**P3 · Mejora · Terminología · Toda la interfaz**

- **Descripción:** hay distinción entre hecho, sospecha y desconocido en todas las secciones; no encontré ninguna que la omita. Cambian las palabras.
- **Evidencia:**
  - **Sospecha:** «sospechado» (`common.suspected`, momentos de arcos y combates, en masculino junto a tipos femeninos como «Revelación» o «Decisión»); «sin confirmar» (`graph.state.suspected`); «Sospechadas» / «Sospechada (punteada, «?»)» (`graph.certainty`, `graph.legend`); «Hipótesis» (`arcs.hypothesis`); «probablemente», «casi seguro» y «(?)» en los datos. En el grafo conviven «sin confirmar» y «Sospechada» para lo mismo.
  - **Dato ausente:** «Sin registrar» (`common.notRecorded`), «Resultado no registrado» (`battles.noOutcome`), «sin registro» (`calendar.blank`), «No consta…» (`now.group.*`), «Fecha desconocida» (`common.dateUnknown`), «Sin fecha» (`common.undated`), «Sin fecha registrada» (`sessions.noDate`), «Fecha sin registrar» (`session.dateNotRecorded`).
  - **Asunto abierto:** «Qué queda pendiente», «Hilos sin resolver», «Sigue pendiente», «Sin resolver», «cuestión abierta».
- **Pasos:** comparar el panel y la leyenda del grafo, un arco con momentos sospechados y Ahora.
- **Esperado:** la misma palabra para el mismo grado de certeza. **Observado:** varias por sección.
- **Archivos:** `locales/*.js`.
- **Solución:** fijar tres términos («sin confirmar», «no registrado», «desconocido»), y usar «sin confirmar» en lugar de «sospechado»: no tiene género.

### I18N-19 · Ortografía, comillas y calcos en español
**P3 · Bug confirmado · Ortografía · Contenido en español**

- **Evidencia:**
  - **Tilde alternada:** «crió» en 10 textos y «crio» en `lore.pike.summary`; «guió» en 2 (`s17_02`, sesión 16) y «guio» en `sessions.10.activePlots[2].npcs[2].role`. La norma académica actual escribe «crio», «guio» y «rio» sin tilde; el problema es la mezcla.
  - **Comillas:** los textos de contenido usan comillas simples (57 textos) salvo 4 de la sesión 11 con comillas dobles rectas: `activePlots[3].qt`, `activePlots[3].npcs[0].role`, `activePlots[3].npcs[2].role`, `completedPlots[0].npcs[0].role`. El inglés tiene la misma mezcla. La interfaz usa « ».
  - **Calcos:** «Locus aferrado al techo **en plena alimentación**» (`sessions.12.startedHere`, «mid-feed»; `s12_01` lo resuelve bien con «en pleno festín»); «(**descanso largo tomado**)» (`sessions.2.ig.end`).
  - **Rayas:** 141 rayas con espacios a la inglesa (« — »), sobre todo en las primeras sesiones; las últimas usan dos puntos, comas o la raya pegada del español.
- **Pasos:** abrir las entradas citadas. **Esperado:** un solo criterio. **Observado:** lo anterior.
- **Archivos:** `data/i18n/es-AR.json`.
- **Solución:** unificar; prioridad baja para las rayas.

### I18N-20 · Ortografía inglesa mezclada y «Eternal Light»
**P3 · Bug confirmado · Ortografía · Contenido e interfaz en inglés**

- **Evidencia:**
  - **armor** en 9 textos (sesiones 1, 2, 11, 12; `s2_04`, `s12_06`) y **armour** en 7 (sesiones 14, 16, 17; `s14_06`, `s16_06`, `s17_16`, `s17_17`).
  - **recognized** (`sessions.2.activePlots[0].notes[3]`) y **recognised / recognises** (`sessions.13`, `s13_09`, `quests.ashardalon`); **civilization** (`lore.emon`) junto a **honour** (`lore.bahamut`). La interfaz usa la forma británica («colour», «favourites», «centre»).
  - `sessions.2.activePlots[0].notes[3]`: «Sarenrae as the **Eternal Light**»; en el resto de los textos es «the Everlight». El español usa «Luz Eterna» en todos.
  - `sessions.12.completedPlots[1].notes[0]` y `quests.raven-queen`: «she names **negating him** her one error» no es inglés natural; el español lo entiende como «haberlo negado».
  - **Apóstrofos:** 34 curvos (sobre todo en los textos del Taller) y 37 rectos en la interfaz en inglés.
- **Pasos:** abrir las entradas citadas. **Esperado:** una sola variante. **Observado:** dos.
- **Archivos:** `data/{events,sessions,quests,lore}.json`, `locales/en.js`, `locales/taller.en.js`.
- **Solución:** forma británica, como la interfaz; «the Everlight»; «denying him», si el DM confirma ese sentido.

## 8. Preguntas para el DM

Hacen falta para cerrar estos hallazgos. Ninguna bloquea el resto.

1. **DAT-06:** el diablillo de Ubu, ¿era también el de Elías?
2. **DAT-07:** ¿cómo se llama el templo antiguo? ¿Tiene posición en el mapa?
3. **DAT-08:** ¿dónde leyeron el libro y dónde durmió el grupo la noche del día 38?
4. **DAT-13:** Fungrim, Elías y Eskeliga, ¿son brujos de Ashardalon con certeza?
5. **DAT-14:** ¿es seguro que Zerxus gobierna Dis?
6. **DAT-11:** ¿dónde se crió Sorfon, y Elira sigue siendo sacerdotisa?
7. **I18N-07:** el parentesco de Sorfon con los Cousland, ¿sigue siendo posible después de `s16_07` («no father by blood exists»)?
8. **DAT-12:** en la alfombra, ¿Sorfon se hacía el dormido? ¿Cómo se reencontraron con Ayante?
9. **DAT-17:** «Salenroy», ¿es una mala transcripción o el nombre de un barrio?
10. **DAT-18:** lo del «dragón noble», ¿Torog lo dijo en la mesa?
11. **DAT-20:** el libro de Baba Yaga, ¿sigue como misión cerrada?
12. **DAT-21, DAT-22, DAT-23:** una pregunta por fila; están en cada tabla.
13. **DAT-05:** en el registro de la sesión 17, ¿se quita la duda sobre Torog o se deja como foto del momento?

## 9. Sin problemas

- Cobertura: 1.462 textos de contenido y 1.689 de interfaz por idioma; ninguna clave ni parámetro faltante entre las dos versiones (la única clave que falta en ambas es la de [FUN-07](FUNCTIONAL_TEST_REPORT.md)).
- Montos, distancias, días, dados y tiradas coinciden entre idiomas.
- Voseo consistente, sin formas de «tú» en la interfaz.
- «Ahora» coincide con el cierre del registro 17, salvo DAT-05.
- El hecho, la sospecha y lo desconocido se distinguen en todas las secciones; lo que varía son las palabras (I18N-18).

## 10. Límites

- Sin los documentos originales, un error que esté igual en los dos idiomas y en el registro no se puede detectar.
- Las sesiones 3–7 y 9 no tienen registro; varias respuestas pueden estar ahí.
- Los resúmenes de lore no se contrastaron con las wikis.
- La redacción en rioplatense necesita el visto bueno del DM.
