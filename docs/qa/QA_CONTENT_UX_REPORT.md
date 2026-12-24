# QA de contenido y experiencia — segunda ronda de refinamiento

> 24-12-2026. Auditoría independiente de `narrative-ux-qa-specialist`, que no escribió nada de lo que revisó. Versión auditada: `9523ab0`. Los arreglos se verificaron sobre `63a6da6`.
> Resumen y veredicto: [FINAL_VALIDATION_REPORT.md](FINAL_VALIDATION_REPORT.md) · Funcionamiento: [QA_FUNCTIONAL_REPORT.md](QA_FUNCTIONAL_REPORT.md) · Textos cambiados, uno por uno: [REFINEMENT_REPORT.md](REFINEMENT_REPORT.md), punto 6

## 1. Resultado

**Ningún P0 ni P1. Cuatro P2 y diez P3. Al volver a verificar apareció un quinto P2, que ya estaba en la versión auditada y se había pasado por alto. Los cinco P2 están corregidos y comprobados; quedan abiertos detalles P3 (punto 7).**

## 2. Consistencia narrativa

Se leyeron los 197 textos y datos cambiados contra el acontecimiento o registro que citan, en los dos idiomas: seis arcos con 58 notas, siete compromisos, dos combates y 53 relaciones.

- **Los textos nuevos están respaldados,** y el español dice lo mismo que el inglés.
- **Lo que no se sabe se dice:** «No consta quién más peleó acá», «Desenlace no registrado», «Sin plazo conocido», «No consta quién responde».
- **Lo que se deduce es correcto:** día 40, 11 Misuthar 867; plazo cerca del día 41; Elías y Eskeliga cautivos; Haftifaflmorhen escapó; Cassandra murió y volvió.

### Contradicciones encontradas

| Id | Sev. | Qué decía | Qué dicen los registros | Estado |
|---|---|---|---|---|
| NUX-01 | P2 | El romance de Ayante y Melissa empezó en «Vino y padres» | Ahí se conocieron; el beso es de `s17_09`. **Regresión de esta ronda** | ✅ Corregido, y un vínculo que cambió de tipo ya no se cuenta con el tipo de hoy |
| NUX-02 | P2 | «Mortis rechaza el trato», marcado «sin confirmar» | El hecho es seguro; lo dudoso era si la voz es Torog | ✅ «Vínculo con el arco sin confirmar» |
| NUX-03 | P2 | «Quiénes estaban» incluía a gente que solo se nombra, como Ripley, ya muerta | Los vínculos dicen que se la nombra | ✅ «Quiénes aparecen». Se quitaron dos vínculos sin respaldo (`s15_09`, `s16_04`) |
| NUX-05 | P3 | El vínculo entre la Reina Cuervo y Mortis «se fortaleció» | Él jura seguir sirviéndola; nada dice que cambiara | ✅ Quitado, con otras tres lecturas parecidas |
| NUX-06 | P3 | El registro de la sesión 17 perdió una duda sobre Torog | Es tu pregunta pendiente | ✅ Repuesta |
| NUX-07 | P3 | Ayante «cree» que su hazaña está junto a Sorfon | Solo consta en la sesión 1 | ✅ En pasado, en el arco y en la misión |
| NUX-08 | P3 | Torog tentó a Mortis para llegar a la Reina Cuervo | Lo dice ella | ✅ «Según la Reina Cuervo» |

A partir de estos hallazgos, cada especialista releyó todos sus textos en busca de los mismos dos errores: contar como hecho lo que dijo un personaje, y contar en presente lo que se dijo una vez.

## 3. Lo que necesita tu respuesta

La lista completa está en [REFINEMENT_REPORT.md](REFINEMENT_REPORT.md), punto 9. Las que surgieron de esta auditoría:

1. ¿Aprobás los dos arcos y los dos compromisos nuevos?
2. ¿El beso de `s17_09` es un punto de inflexión en la historia de Ayante?
3. ¿Cuándo se resintió la relación de Ereldra con Ashardalon, si es que se resintió?
4. ¿Quién firmó la carta que prometía devolver el hacha?
5. ¿Es seguro que Zerxus gobierna Dis? Ereldra lo escuchó de colegas.

## 4. El DM con el teléfono en la mano

Trece tareas reales, con toques, a 375×812. Una pantalla son 692 px.

| Tarea | Toques | Pantallas | Cómo quedó |
|---|---|---|---|
| Qué debe Ereldra y para cuándo | 0 | 0 | Muy bien |
| Qué día es | 0 | 0 | Muy bien |
| Dónde está cada uno | 0 | 1,4 | Era confusa. ✅ Ahora 0 pantallas: arriba de todo, un renglón por lugar |
| Quién está cautivo | 1 | 2,3 | Era lenta. Sigue abajo (2,5 pantallas), pero ✅ el título plegado ya lo dice |
| Lo último que hizo Torog | 3 | 2,7 | Era lenta. ✅ Ahora 0 pantallas: un enlace arriba, en el arco |
| Quién es Fungrim y cómo lo sabemos | 2 | 4,4 | Sigue lenta: las pruebas de cada vínculo están al final de la ficha |
| Qué se le prometió a Kraghammer | 1 | 0 | Bien. ✅ Ahora avisa que no consta quién responde |
| Qué pasó el día 38 | 3 | 1,2 | Antes eran 4,1 pantallas |
| Cómo terminó la pelea del claro | 3 | 0 | Bien |
| Lo abierto en la historia de Mortis | 1 | 1,3 | Bien |
| Qué une a Fungrim con Elías | 2 | 0,3 | Bien |
| Qué pidió callar la Reina Cuervo | 2 | 0 | Bien |
| Cómo terminó la última sesión | 1 | 0,3 | Bien |

## 5. Pantallas de todos los tamaños

- **522 vistas** (58 direcciones a 320, 375, 390, 412, 768, 1280 y 1920 px, en inglés y con todo desplegado): ninguna se desborda hacia los lados ni da errores.
- En el mes, a 320 px, las marcas de cada día tapaban el número (NUX-11, P3). ✅ Ya no se tocan.
- En «Ahora», el teléfono muestra hoy 2.306 px de alto, contra 2.350 px en `main` y con más arcos y compromisos cargados.

## 6. Accesibilidad y uso

| Id | Sev. | Qué pasaba | Estado |
|---|---|---|---|
| NUX-04 | P2 | Muchos controles medían entre 17 y 40 px de alto en el teléfono: 24 de 40 en Ahora, 25 de 48 en un combate | ✅ A 375 px, ningún control suelto por debajo de 44 px en las páginas como abren. A 320, solo los días del mes: miden 41,5 de ancho, porque siete columnas no dan más |
| NUX-09 | P3 | Cuatro nombres para tres lugares, sin decir quién está dónde | ✅ Un renglón por lugar |
| NUX-10 | P3 | «Servicio de El perro intermitente de Melissa a Melissa» | ✅ «Servicio del perro intermitente de Melissa a Melissa» |
| NUX-12 | P3 | El conteo del día elegido tenía 4,36:1 de contraste | ✅ 7,02:1 |
| NUX-13 | P3 | En pantalla grande hay dos títulos principales, el de la lista y el de la ficha | Sin cambios: son dos páginas abiertas a la vez, y cada título encabeza la suya |
| NUX-14 | P3 | Botones de idioma y flechas de Lugares, algo chicos | ✅ Ampliados |

Un detalle a favor y uno en contra: el calendario y las listas ganaron aire para el dedo, y a cambio Ahora mide un 15 % más que `main` en la computadora (2.091 px contra 1.823).

**Bien desde el principio:** foco siempre visible, «Saltar al contenido», flechas, `Enter` y `Esc` en el mes y el grafo, el foco vuelve a su lugar al cerrar, y ninguna animación con movimiento reducido.

## 7. Verificación de los arreglos

Dos vueltas, las dos por el mismo especialista que encontró los problemas.

| Vuelta | Versión | Resultado |
|---|---|---|
| Primera | `c276b6e` | 11 de 13 corregidos, dos a medias, y un P2 que no se había visto (R2-1) |
| Segunda | `63a6da6` | R2-1 corregido, NUX-14 completo, sin defectos nuevos |

**R2-1 · P2 · un toque abría otra cosa.** En la página de un acontecimiento, tocar la parte baja de «Sesión 10» podía abrir el lugar. Pasaba en 70 de 120 páginas a 375 px y en 91 a 320. Era una regresión de esta ronda. ✅ 0 de 120 en los dos tamaños, y una prueba lo vigila.

**Quedan abiertos, todos P3:**

- En un teléfono de 320 px, 7 de 119 palabras del grafo quedan más cerca de la línea de otro vínculo que de la suya. A 375 px, una. El color, la lista de abajo y la tarjeta siguen diciendo lo correcto.
- «Sesión N» ofrece menos de 44 px en tres lugares: las notas de una ficha (35 px), los detalles desplegados de un acontecimiento (33) y la página de una misión (21,5; igual que en `main`).
- «Servicio de Miembro desconocido de Vox Machina a la Reina Cuervo» suena raro: es un nombre propio usado tal como está registrado.

**Mediciones de las dos vueltas:** 522 páginas de la muestra general y unas 12.400 mediciones de zona táctil. Sin desbordes, textos cortados ni errores de consola.

## 8. Recomendaciones que quedan

- Mostrar las pruebas de cada vínculo más cerca del nombre en la ficha de un personaje.
- Sumar a los registros el tomo de Eskeliga como consecuencia del combate, si estás de acuerdo.
- Probar una sesión entera con tu propio teléfono: es lo único que esta auditoría no pudo reemplazar.

## 9. Límites

- Teléfono emulado en Edge: sin teclado en pantalla ni gestos de pellizco, y sin lector de pantalla.
- El contraste se calculó sobre colores lisos, sin la textura del papel ni los textos sobre el mapa.
- De las fichas se midió una muestra, además de todos los arcos y combates.
- Un error que esté igual en los dos idiomas y en el registro no se puede detectar sin las notas originales.
