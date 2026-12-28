# Cambios de la revisión visual

> Rama `ux-visual`, comparada con lo publicado (`e039161`). Qué se buscaba: [plan](../plans/UX_IMPLEMENTATION_PLAN.md). Qué se comprobó: [QA](QA_UX_REPORT.md).

<!-- TODO capturas: antes/después teléfono, antes/después escritorio -->

## Para quien usa la crónica

- **Todas las listas tienen dos vistas.** *Compacta* (la inicial) muestra una línea por entrada; *Detallada*, la tarjeta con su texto. La elección se guarda.
- **Ahora** es un panel de situación: fecha, cuatro contadores, lo que tiene plazo, el grupo y lo que conviene recordar. El resto se pliega; lo que tiene plazo, nunca.
- **Misiones** pone primero las que tienen un plazo registrado y dice de quién es cada una.
- **Personajes** se filtra por tipo, vínculo con el grupo, desenlace en combate y presencia actual en los registros.
- **Fichas:** primero los datos con ícono, después el texto. La de un personaje empieza por cómo lo dejan los registros.
- **Combates** agrupa a los participantes por desenlace, cada uno con el acontecimiento que lo respalda.
- **Teléfono:** la barra inferior pasa a Ahora · Crónica · Misiones · Personajes · Más, y la búsqueda queda arriba a la derecha. Misiones y Personajes tienen sus filtros en una hoja.
- **Cada ícono significa una sola cosa.** Los que cambiaron están en el [plan, §4](../plans/UX_IMPLEMENTATION_PLAN.md#4-íconos); *Ayuda › Íconos y colores* los explica.

## Lo que no cambió

- El tema oscuro, las texturas, las tipografías, los sellos y la paleta.
- Los textos, fechas y vínculos de la campaña. En `data/` solo se agregó el campo opcional `icon` a los seis compromisos.
- Las direcciones: los enlaces guardados siguen funcionando.
- Las dudas del registro: «≈», «(?)» y «No consta…» siguen a la vista.

## Para quien mantiene el código

| Qué | Dónde |
|---|---|
| Íconos, por concepto | `js/chronicle-icons.js` (nuevo) |
| Línea compacta, datos con ícono, selector de vista | `index.html` (`lineEl`, `factEl`, `_densityEl`) y la fachada `ui` |
| Texto corto sin reescribir el registro | `ChronicleModel.firstClause` |
| Plazos en pocas palabras | `ChronicleCalendar` (`dueShort`, `dueHint`) |
| Vínculos, desenlaces y filtros de Personajes | `ChronicleNow` (`castOf`, `castFilter`, `castOptions`) |
| Colores por significado | `css/tokens.css` (`--sem-*`) |
| Versión de la copia sin conexión | `sw.js` |

También se corrigió un problema anterior a esta revisión: al recorrer una lista con el teclado, la barra fija podía tapar el elemento con el foco.

## Medidas

<!-- TODO tabla corta con los números de la segunda ronda de QA -->

## Pendiente o sin probar

<!-- TODO según la segunda ronda: iPhone, lector de pantalla real, Ahora ≤ 230 -->
