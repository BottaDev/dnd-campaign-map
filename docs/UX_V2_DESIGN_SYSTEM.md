# Sistema de diseño V2 — el códice

> 28-12-2026. Qué agregó la V2 y cómo se usa. La referencia completa (colores, tipografías, estados, accesibilidad) sigue siendo [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## 1. Tres superficies

Una sección ya no es una hoja: es un escritorio (`.cc-page.is-desk`) con piezas separadas.

| Superficie | Clase | Para qué |
|---|---|---|
| **Panel** | `.cc-panel` | Un tema. Papel, borde fino, cabecera propia |
| **Pieza** | `.cc-tile` | Lo que se toca. Sobresale, se levanta con el puntero y se hunde al tocarla |
| **Hueco** | `.cc-well` | Detalle dentro de un panel o de una pieza. Está hundido |

Un panel puede llevar un acento, y como mucho uno o dos por página:

- `.is-featured`: esquinas doradas. Lo principal de la página.
- `.is-ember`: brasas. **Solo lo que tiene un plazo registrado.**
- `--cover-bg`: tapa carmesí. Solo la última sesión.

La separación entre piezas es una sola: `--gap` (22 px; 14 en el teléfono).

## 2. Dos familias de íconos

| | Funcionales | Emblemas |
|---|---|---|
| Dibujo | Línea, 15–20 px | Dos tonos, 48 × 48, desde 20 px |
| Para | Controles y datos en un renglón | Cosas de la campaña |
| Se piden | `iconOf(concepto)` / `ui.icon` | `emblemOf(nombre)` / `ui.emblem` |
| Viven en | `ICON_SHAPES` y compañía | `EMBLEM_SHAPES` |

Los dos están en [js/chronicle-icons.js](../js/chronicle-icons.js) (63 emblemas), dibujados para este sitio: no hay librería ni licencia de terceros. Reglas:

- Un emblema nunca va solo si su significado no es obvio: lleva la palabra al lado, y siempre la tiene para un lector de pantalla.
- El emblema de una persona sale de lo registrado: su campo `emblem`, si no su clase, si no su raza, si no su categoría. Un lugar, igual: `emblem` o su tipo.
- No se inventan retratos. Quien no tiene uno lleva dos letras en el marco de su categoría: las iniciales de nombre y apellido, o cómo empieza el nombre.

## 3. Figuras

`figureEl(persona, {size, mark})` dibuja a cualquiera: el retrato en su anillo dorado, o el marco de su categoría con su emblema o sus dos letras. El retrato de una deidad, una criatura o una facción va dentro de ese marco, que sigue a la vista: qué es alguien nunca depende solo del color.

| Categoría | Marco | Color |
|---|---|---|
| Bund Der Vier | Retrato en anillo | `--cat-party` |
| Personas | Medallón | `--cat-person` |
| Deidades | Rayos | `--cat-deity` |
| Criaturas | Rombo | `--cat-creature` |
| Facciones | Escudo | `--cat-faction` |

`mark` pone un emblema chico sobre el borde (murió, cayó en cautiverio, escapó, sobrevivió). Forma, color **y** palabra: nunca solo color.

`tokenEl(persona, {mark, sub})` (`ui.token`) es la figura con su nombre debajo, todo un solo enlace.

## 4. Pestañas

`tabsEl` + `tabPanelEl` (`ui.tabs`, `ui.tabPanel`): pestañas de verdad. Flechas, Inicio y Fin; una sola parada con Tab; en el teléfono la tira se desliza sola sin mover la página. Una pestaña sin contenido no existe, y su número es lo que hay adentro. Si la tira no entra, una flecha sobre el borde avisa que sigue y la corre (`stripEdges`).

**Las fichas.** Las de personaje, sesión, misión, lugar, combate y arco se parten igual: la cabecera, la tira (`.cc-doctabs`, pegada bajo la barra) y una parte a la vista. Reglas:

- La pestaña abierta está en la dirección: `#/sessions/session/17/threads`. La primera no agrega nada. Una que no existe abre la primera.
- Cambiar de pestaña **reemplaza** la dirección: Volver sale de la ficha, no recorre pestañas.
- La primera responde la pregunta más común: dónde está, qué pasó, cómo terminó.
- Con una sola cosa para mostrar no hay tira. La vista previa del Taller muestra todo junto.

| Ficha | Pestañas |
|---|---|
| Personaje | Resumen · Compromisos · Misiones · Relaciones · Arcos · Combates · Historia |
| Sesión | Qué pasó · Hilos · Misiones · Arcos · Combates · Efectos · Notas globales · Elenco |
| Misión | Resumen · Sesión a sesión · Arcos · Combates |
| Lugar | Resumen · Qué pasó · Arcos · Combates · Registros |
| Combate | Desenlace · Bandos · Desarrollo · Consecuencias |
| Arco | Situación · Evolución · Vínculos |

## 5. Cabeceras y piezas

- `panelHeadEl(emblema, título, {n, end})`: la de un panel. El título nunca se parte: lo que baja de renglón es lo de al lado.
- `entryHeadEl({emblem | figure, tone, kick, title})`: la de una ficha. Emblema grande sobre un lavado de su color, y el mismo dibujo tenue detrás. Lo que se recorta es el dibujo, nunca el texto.
- `tileEl` (`ui.tile`): lo que lleva a otra ficha, con su emblema o su figura, el nombre y un renglón de datos.
- `moreEl` (`ui.more`): un texto largo, corto. Empieza por sus primeras frases y se abre entero en su lugar, palabra por palabra. Más de 30 palabras ya es largo.

Cada sección tiene una pieza que la hace reconocible:

| Sección | Su pieza |
|---|---|
| Ahora | La rueda del mes, las brasas de lo que vence y los campamentos del grupo |
| Crónica | El día, con su número grande, y la guía de días al costado, que marca el que se está leyendo |
| Sesiones | La tapa carmesí de la última y la estantería de tomos con el número en el lomo |
| Misiones | Pestañas por estado y el panel «Con plazo» |
| Personajes | Las figuras del grupo y el directorio por categoría, una por vez, en galería, lista o fichas detalladas |
| Combates | El resultado en el color de la pieza y cuántos terminaron cómo |
| Arcos | El capítulo con quien lo protagoniza |
| Lugares | El índice del atlas |

**Lo que se supo después manda.** Si alguien murió en un combate y los registros cuentan algo posterior, se muestra eso con su sesión («Pike la trajo de vuelta · S13»), no «Murió». El desenlace del combate sigue en la ficha del combate.

**Una ventana baja** (un teléfono acostado) deja la fecha en un renglón, pasa los números al final y achica categorías y retratos: lo que vence entra entero en la primera pantalla.

## 6. Movimiento

| Token | Duración | Uso |
|---|---|---|
| `--mo-quick` | 130 ms | Respuesta a un toque o al puntero |
| `--mo-state` | 200 ms | Cambio de estado: pestaña, pliegue, página |
| `--mo-panel` | 260 ms | Un panel que entra |

- Solo se mueven `transform` y `opacity`. Nada se repite sin fin.
- Un panel que se cierra deja una copia inerte que se va en 170 ms: el estado, el historial y el foco no la esperan.
- Con `prefers-reduced-motion` no se mueve nada, tampoco lo que anima el código (`_still()`).
- Lo que se abre se lee desde el primer cuadro: arranca a media opacidad, nunca en cero. El detalle, en [Motion](DESIGN_SYSTEM.md#motion).

## 7. Cuándo usar qué

- ¿Se toca? Pieza. ¿Se lee? Panel. ¿Es detalle? Hueco.
- ¿Más de un tema en una ficha? Pestañas, con las reglas de la sección 4.
- ¿Un párrafo? Primera frase y «Seguir leyendo».
- ¿Un número? Con su emblema y su palabra; si lleva a algún lado, cuenta lo que hay allá.
