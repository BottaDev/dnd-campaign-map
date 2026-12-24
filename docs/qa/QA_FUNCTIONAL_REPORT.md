# QA funcional — segunda ronda de refinamiento

> 24-12-2026. Auditoría independiente de `functional-qa-specialist`, que no escribió nada de lo que revisó. Versión auditada: `9523ab0`, con las cinco ramas ya integradas. Los arreglos se verificaron sobre `63a6da6`.
> Resumen y veredicto: [FINAL_VALIDATION_REPORT.md](FINAL_VALIDATION_REPORT.md) · Contenido y experiencia: [QA_CONTENT_UX_REPORT.md](QA_CONTENT_UX_REPORT.md)

## 1. Resultado

**En la primera auditoría: ningún P0, P1 ni P2, y ocho P3 (cuatro de esta ronda y cuatro que ya estaban en `main`). Al verificar los arreglos aparecieron un P2 y dos P3 más. El P2 está corregido; de los P3 queda uno abierto, en teléfonos muy angostos.**

## 2. Qué se probó

Campaña real (97 acontecimientos, 11 sesiones, 21 misiones, 6 arcos, 2 combates, 7 compromisos, 57 vínculos), en Edge, a 1280×820 y como teléfono de 375×812, bajo `/dnd-campaign-map/` y con mayúsculas exactas, como en GitHub Pages.

| Área | Cómo | Comprobaciones | Resultado |
|---|---|---|---|
| Rutas y enlaces | 356 direcciones en cada idioma; unos 1.530 enlaces por pasada | Barrido | Sin errores ni enlaces muertos |
| Navegación | Carga directa, recarga, Atrás y Adelante, «Volver», 28 direcciones inválidas | 18 | 18 bien |
| Ahora | Cada dato contra los archivos, pliegues, archivos faltantes o rotos | 19 | 19 bien |
| Calendario | Conteos con filtros, día denso, teclado, días imposibles | 12 | 12 bien |
| Arcos | 111 combinaciones de filtros, búsqueda, las seis páginas y 184 páginas que los muestran | 7 | 7 bien |
| Combates | Acción desde cada personaje, filtros, páginas en dos idiomas, en curso, vacío | 7 | 7 bien |
| Grafo | 42 centros: extremos, sentido de cada flecha y lista contra los registros; 40 vínculos juntos | 15 | 15 bien |
| Recorridos y bienvenida | Los tres completos, 45 formas de salir, recarga en el medio | 10 | 10 bien |
| Secciones base | Guardados, buscador, preferencias, almacenamiento roto, «Reintentar» | 9 | 9 bien |
| Crónica y mapa | 131 opciones de filtro contra los datos; marcadores con teclado | 3 | 3 bien |
| Taller | Borrado simulado de 217 registros y camino completo hasta aplicar los cambios, sobre una copia | 5 y 2 barridos | Bien, salvo FQ-01 y FQ-02 |
| Próxima sesión | Una sesión 18 inventada, sobre una copia de los datos de hoy | 4 | 4 bien |
| Sin conexión | 11 direcciones, recarga y regreso de la conexión | 3 | 3 bien |

Son **112 comprobaciones propias en navegador**, además del barrido y de las suites del proyecto.

## 3. Defectos

| Id | Sev. | Qué pasaba | Origen | Estado |
|---|---|---|---|---|
| FQ-01 | P3 | El Taller dejaba eliminar un lugar con ficha de lore; después la exportación quedaba bloqueada con un mensaje en inglés | `main` | ✅ Avisa antes y nombra la ficha |
| FQ-02 | P3 | Lo mismo con una sesión que solo nombra una relación | Esta ronda | ✅ Avisa antes; también si la nombra una misión |
| FQ-03 | P3 | La palabra tapaba parte de algunas puntas de flecha: 6 de 107 en PC y 7 de 107 en teléfono | `main` (4 y 3) | ✅ 0 de 107 en PC y en teléfono de 375 px; a 320 px queda una |
| FQ-04 | P3 | Las exigencias de Ashardalon cambiaban de orden entre dos listas | `main` | ✅ Un solo orden en todas |
| FQ-05 | P3 | La leyenda del grafo llamaba «punteada» a una línea de rayas | Esta ronda | ✅ «Línea de rayas» y «línea de puntos» |
| FQ-06 | P3 | `docs/now.md` daba un alto de Ahora que no era el de la campaña publicada | Esta ronda | ✅ Aclarado qué mide |
| FQ-07 | P3 | `docs/features.md` decía dos cosas viejas sobre Arcos y la bienvenida | `main` | ✅ Actualizado |
| FQ-08 | P3 | «Borrar filtros» perdía el lugar del teclado en Arcos y en la Crónica | Esta ronda en Arcos, `main` en la Crónica | ✅ El foco sigue en Filtros o en el buscador |
| FQ-09 | **P2** | Al tocar la parte baja de «Sesión 15» se abría el lugar: 66 de 97 acontecimientos a 375 px. En combates, también en PC | Esta ronda | ✅ 0 en todos los anchos, con una prueba que lo vigila |
| FQ-10 | P3 | A 320 px, algunas palabras del grafo quedan sobre la línea de otro vínculo | Esta ronda | Parcial: 7 de 119 palabras. En PC, ninguna; a 375 px, ninguna según esta auditoría y una según la de contenido |
| FQ-11 | P3 | A 320 px, el nombre del lugar se salía hasta 9 px del margen en 4 acontecimientos | El arreglo de FQ-09 | ✅ Corregido; lo comprobó el responsable técnico, no QA |

De sus cuatro recomendaciones se hicieron dos: Ahora dice quién está en cada lugar, y ningún renglón del calendario empieza con un punto suelto. Quedan los mensajes del validador en inglés dentro del Taller y los títulos de pestaña repetidos entre dos entradas con el mismo nombre.

## 4. Verificación de los arreglos

| Vuelta | Versión | Resultado |
|---|---|---|
| Primera | `c276b6e` | 7 de 8 corregidos y uno a medias. Dos defectos nuevos: FQ-09 y FQ-10 |
| Segunda | `63a6da6` | FQ-09 corregido. Un defecto nuevo, cosmético: FQ-11 |

**Primera vuelta.** Se repitieron las 112 comprobaciones: 109 pasaron de entrada y las otras 3 esperaban el comportamiento anterior; pasaron al adaptarlas. De 34 nuevas pasaron 33; la restante es un guion tapado, sin ninguna palabra cubierta. Se borraron en un borrador los 217 registros, uno por uno, y ninguna mención quedó sin detectar.

**Segunda vuelta.** 396 pulsaciones reales sobre la línea corregida: 395 abren lo suyo y una cayó a 1 px del borde entre dos enlaces. Ningún control de los 18.980 revisados responde por un vecino; en la vuelta anterior eran 48. De sus 30 comprobaciones con aprobado o fallo pasaron 21: 8 de las otras 9 marcan que el nombre del sitio mide 43,5 px de alto en vez de 44, y la última es ese mismo toque en el borde.

**FQ-11 se corrigió después de esa vuelta.** El responsable técnico lo midió en los 97 acontecimientos, a cinco anchos y en los dos idiomas: 0 desbordes. Con el estilo anterior, la misma medición marca los cuatro que encontró QA. No hubo una tercera vuelta de QA para ese cambio de dos líneas.

## 5. Pruebas del proyecto

Última corrida completa, sobre `31eed26`, que es el código final:

| Suite | Ejecutadas | Aprobadas | Fallidas |
|---|---|---|---|
| Validador de datos | 1 | 1, sin advertencias | 0 |
| Unitarias | 346 | 346 | 0 |
| Navegador · general | 99 | 99 | 0 |
| Navegador · calendario | 26 | 26 | 0 |
| Navegador · grafo | 24 | 24 | 0 |
| Navegador · combates | 22 | 22 | 0 |
| Navegador · Taller y editor del mapa | 19 | 19 | 0 |
| Navegador · arcos | 15 | 15 | 0 |
| Navegador · Ahora | 12 | 12 | 0 |
| **Total de pruebas** | **563** | **563** | **0** |

En `main`, antes de empezar, eran 324 unitarias y 185 de navegador.

**Dos pruebas fallaron en corridas anteriores a esa.** Ninguna por un error de la página:

- **«Una página corta», en Ahora.** Medía antes de que llegaran las tipografías, que vienen de internet. Causa comprobada: con las letras demoradas a propósito fallaba siempre, y ahora espera y pasa.
- **«Cerrar la página con un marcador sin confirmar», en el Taller.** El navegador preguntó lo que debía, y después se cortó al cerrar la prueba: 3 veces en unas 100 corridas. Se ordenó el cierre y no volvió a pasar, pero **la causa no quedó demostrada**. Podría repetirse.

Los arreglos sumaron pruebas propias: marcas y contraste del mes, áreas táctiles en cinco páginas, orden de los compromisos, foco al borrar filtros, artículos en español y vínculos que cambiaron de tipo.

## 6. Regresiones

| Regresión de esta ronda | Quién la encontró | Estado |
|---|---|---|
| Un enlace respondía por el de al lado (FQ-09) | Las dos auditorías, por separado | ✅ |
| Un vínculo empezaba en el acontecimiento equivocado (NUX-01) | QA de contenido | ✅ |
| Una duda quitada del registro de la sesión 17 (NUX-06) | QA de contenido | ✅ |
| Leyenda del grafo y foco en Arcos (FQ-05, FQ-08) | QA funcional | ✅ |
| Una sesión que nombra una relación se podía borrar sin aviso (FQ-02) | QA funcional | ✅ |
| Palabras del grafo sobre otra línea, a 320 px (FQ-10) | Las dos | Parcial, P3 |

No se conoce ninguna otra. Se buscaron en particular en la portada, las marcas del mes, el enlace al último momento de un arco y los cambios de cada vínculo.

## 7. Límites

- Se probó en un servidor local que imita a GitHub Pages, no en la página publicada.
- Solo Edge. Ni Firefox, ni Safari, ni un teléfono real, ni un lector de pantalla.
- No se abrieron los 26 enlaces a otras páginas.
- No se probó actualizar una copia sin conexión de una versión a otra: la versión del service worker no cambió.
- Algunas situaciones que la campaña todavía no tiene (un enfrentamiento menor, un vínculo descartado) se vieron solo en copias.
