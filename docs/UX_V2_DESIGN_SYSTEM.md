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

Los dos están en [js/chronicle-icons.js](../js/chronicle-icons.js), dibujados para este sitio: no hay librería ni licencia de terceros. Reglas:

- Un emblema nunca va solo si su significado no es obvio: lleva la palabra al lado, y siempre la tiene para un lector de pantalla.
- El emblema de una persona sale de lo registrado: su campo `emblem`, si no su clase, si no su raza, si no su categoría. Un lugar, igual: `emblem` o su tipo.
- No se inventan retratos. Quien no tiene uno lleva su inicial en el marco de su categoría.

## 3. Figuras

`figureEl(persona, {size, mark})` dibuja a cualquiera: el retrato en su anillo dorado, o el marco de su categoría con su emblema o su inicial.

| Categoría | Marco | Color |
|---|---|---|
| Bund Der Vier | Retrato en anillo | `--cat-party` |
| Personas | Medallón | `--cat-person` |
| Deidades | Rayos | `--cat-deity` |
| Criaturas | Rombo | `--cat-creature` |
| Facciones | Escudo | `--cat-faction` |

`mark` pone un emblema chico sobre el borde (murió, cayó en cautiverio, escapó, sobrevivió). Forma, color **y** palabra: nunca solo color.

## 4. Pestañas

`tabsEl` + `tabPanelEl` (`ui.tabs`, `ui.tabPanel`): pestañas de verdad. Flechas, Inicio y Fin; una sola parada con Tab; en el teléfono la tira se desliza sola sin mover la página. Una pestaña sin contenido no existe.

## 5. Cabeceras

- `panelHeadEl(emblema, título, {n, end})`: la de un panel.
- `entryHeadEl({emblem | figure, tone, kick, title})`: la de una ficha. Emblema grande sobre un lavado de su color, y el mismo dibujo tenue detrás.

## 6. Movimiento

| Token | Duración | Uso |
|---|---|---|
| `--mo-quick` | 130 ms | Respuesta a un toque o al puntero |
| `--mo-state` | 200 ms | Cambio de estado: pestaña, pliegue, página |
| `--mo-panel` | 260 ms | Un panel que entra |

- Solo se mueven `transform` y `opacity`. Nada se repite sin fin.
- Un panel que se cierra deja una copia inerte que se va en 170 ms: el estado, el historial y el foco no la esperan.
- Con `prefers-reduced-motion` no se mueve nada, tampoco lo que anima el código (`_still()`).

## 7. Cuándo usar qué

- ¿Se toca? Pieza. ¿Se lee? Panel. ¿Es detalle? Hueco.
- ¿Más de cuatro temas en una ficha? Pestañas.
- ¿Un párrafo? Primera frase y «Seguir leyendo».
- ¿Un número? Con su emblema y su palabra; si lleva a algún lado, cuenta lo que hay allá.
