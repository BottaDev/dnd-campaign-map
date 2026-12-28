# Cambios de la revisión visual

> 28-12-2026 · Rama `ux-visual`, comparada con lo publicado (`e039161`). Qué se buscaba: [plan](../plans/UX_IMPLEMENTATION_PLAN.md). Qué se comprobó: [QA](QA_UX_REPORT.md).

**La primera pantalla de cada sección ahora alcanza para entender la situación, y el detalle queda a un toque.** Los textos de la campaña son los mismos: cambió cómo se presentan.

| En el teléfono (390 × 844) | Antes | Ahora |
|---|---|---|
| Acontecimientos enteros en la primera pantalla de Crónica | 3 | 10 |
| Largo de la Crónica, en pantallas | 8,8 | 3,7 |
| Misiones enteras en la primera pantalla | 3 | 8 |
| Palabras en la página de Misiones | 752 | 152 |
| Palabras en la página de Sesiones | 371 | 149 |
| Palabras en Ahora | 306 | 241 |

**Antes**

![Ahora, Crónica, Misiones, Sesiones y Personajes en el teléfono, antes](../images/ux-overhaul/antes-telefono.jpg)

**Ahora**

![Las mismas cinco secciones, ahora](../images/ux-overhaul/despues-telefono.jpg)

## Para quien usa la crónica

- **Dos vistas en todas las listas.** *Compacta*, la inicial, muestra una línea por entrada; *Detallada*, la tarjeta con su texto. La elección se guarda.
- **Ahora** es un panel de situación: fecha, cuatro contadores, lo que tiene plazo, el grupo y lo que conviene recordar. Las listas largas se pliegan; lo que tiene plazo, nunca. Cada contador abre exactamente lo que cuenta.
- **Misiones** pone primero las que tienen un plazo registrado y muestra de quién es cada una.
- **Personajes** se filtra por tipo, vínculo con el grupo, desenlace en combate y dónde se lo nombra.
- **Fichas:** primero los datos, con íconos; después, el texto. La de un personaje empieza por lo último que dicen los registros. De quien solo fue nombrado dice «Última mención», nunca que estuvo ahí.
- **Combates** agrupa a los participantes según cómo terminaron, cada uno con el acontecimiento que lo respalda.
- **En el teléfono**, la barra inferior pasa a Ahora · Crónica · Misiones · Personajes · Más, y la búsqueda queda arriba a la derecha. Los filtros de Misiones y Personajes se abren en una hoja. Anterior y siguiente quedan al pie de cada ficha, con su nombre.
- **Cada ícono significa una sola cosa.** Los que cambiaron están en el [plan, §4](../plans/UX_IMPLEMENTATION_PLAN.md#4-íconos), y *Ayuda › Íconos y colores* explica todos los de las listas y los botones.

**En la computadora, antes**

![Ahora, Crónica y Misiones en escritorio, antes](../images/ux-overhaul/antes-escritorio.jpg)

**En la computadora, ahora**

![Las mismas tres secciones en escritorio, ahora](../images/ux-overhaul/despues-escritorio.jpg)

## Lo que no cambió

- El tema oscuro, las texturas, las tipografías, los sellos y la paleta.
- Los textos, fechas y vínculos de la campaña. En `data/` solo se agregó el campo opcional `icon` a los seis compromisos abiertos.
- Las direcciones: los enlaces guardados siguen funcionando.
- Las dudas del registro: «≈», «(?)» y «No consta…» siguen a la vista.

## Para quien mantiene el código

| Qué | Dónde |
|---|---|
| Íconos, por concepto | `js/chronicle-icons.js` (nuevo) |
| Línea compacta, datos con ícono, selector de vista | `index.html` (`lineEl`, `factEl`, `_densityEl`) y la fachada `ui` |
| Enlaces que abren una sección sin los filtros que quedaron puestos | `ui.linkTo` |
| Texto corto, sin reescribir el registro | `ChronicleModel.firstClause` |
| Plazos en pocas palabras | `ChronicleCalendar` (`dueShort`, `dueHint`) |
| Lo propio de cada miembro, la última mención y los filtros de Personajes | `ChronicleNow` (`memberOf`, `lastOf`, `castOf`, `castFilter`, `castOptions`) |
| Colores por significado | `css/tokens.css` (`--sem-*`) |

También se corrigió un problema anterior a esta revisión: al recorrer una lista con el teclado, la barra fija podía tapar el elemento con el foco.

## Pendiente

- **Ahora tiene 241 palabras en español; la meta era 230.** Lo que queda son títulos, nombres y frases del registro.
- **Falta probar en un iPhone y con un lector de pantalla real.**
- **El peso de arranque subió un 4,5 %** (de 771 a 806 KB comprimidos). El límite era 5 %, así que casi no queda margen para sumar más.
- **Para que lo decida el DM:** el vínculo entre Ereldra y Mortis «se quebró» en español y *has cracked* (se agrietó) en inglés. No se tocó.
