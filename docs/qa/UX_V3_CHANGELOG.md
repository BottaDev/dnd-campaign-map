# Registro de cambios V3 — pulido final

> 29-12-2026. Qué cambió respecto de la V2 (`main` @ `e28740f`). Punto de partida: [UX_V3_AUDIT.md](UX_V3_AUDIT.md). Plan: [UX_V3_IMPLEMENTATION_PLAN.md](../plans/UX_V3_IMPLEMENTATION_PLAN.md). Pruebas y mediciones: [UX_V3_QA_REPORT.md](UX_V3_QA_REPORT.md).

## Lo que se nota

| Dónde | Antes | Ahora |
|---|---|---|
| **Ahora** | El grupo quedaba debajo de la primera pantalla | El Bund Der Vier entero a la vista en una notebook; en un iPhone, los cuatro con su lugar |
| **Ahora, en el teléfono** | El escritorio, apilado | Otro orden: día, lo que vence, combate en curso, el grupo, la última sesión y los contadores |
| **Contadores de Ahora** | Dos saltaban sin mostrar adónde | Bajan hasta su bloque y lo iluminan un instante |
| **Descanso largo** | Dicho dos veces | Una sola, al lado del efecto que lo cuenta |
| **Personajes** | «Compacta» eran tarjetas de 200 px | Tres vistas propias, *Galería*, *Lista* y *Detallada*, además del grafo. La elección se recuerda |
| **Retratos** | Si una imagen fallaba, un círculo negro | Cualquiera puede tener retrato. Si falta o falla, queda su emblema o sus letras |
| **Relaciones** | Solo una lista | Un mapa chico de hasta seis vínculos, «+N más», y al lado la lista completa |
| **Resumen de una ficha** | Seis vínculos sin decir cuáles eran | Los seis más cercanos, cada uno con lo que es: «Elira · Su madre» |
| **Buscador en un iPhone** | El teclado tapaba los últimos resultados | Se llega a todos |
| **Teléfono acostado** | Una ficha se abría sin contenido a la vista; las listas entraban en la muesca | La barra del sitio se va, el contenido se ve de entrada y nada toca la muesca |
| **Movimiento** | Todo arrancaba invisible | Se lee desde el primer cuadro. La marca de la pestaña se desliza |

## Decisiones

- **Un descanso solo se une a un efecto cuando es seguro que son el mismo dato:** el efecto habla del descanso largo y nombra el mismo día. En la sesión 15 no pasa, y siguen separados. Ningún efecto se reescribió.
- **Quien había elegido «Detallada» la conserva.** El resto empieza en Galería, y en Lista en el teléfono. Cambiar la vista de Personajes ya no cambia las demás secciones.
- **No se agregó ningún retrato.** No hay ninguno con autor y licencia conocidos. Los cuatro símbolos de clase siguen donde estaban. Cómo sumar uno: [portraits.md](../portraits.md).
- **La categoría no depende del color.** Un retrato va dentro del aro con puntas de una deidad, el rombo de una criatura o el estandarte de una facción.
- **El mapa de vínculos aparece con tres vínculos o más:** 17 de las 55 personas. Con menos, la lista dice lo mismo en menos lugar.
- **Nada se deduce.** El orden de los seis es el que la ficha ya usaba (familia, afectos, fe, pactos, guía, enemistades, grupos, conocidos). Lo dudoso va punteado y con «?», también en palabras para un lector de pantalla.
- **Tocar la sección en la que ya estás** vuelve arriba.
- **Cerrar una ficha en escritorio** devuelve la lista a donde estaba.

## Correcciones de consistencia

Subtítulos de pestaña del mismo tamaño, el mismo ícono para «Misiones» y para «Resumen», la marca de la ficha abierta siempre a la izquierda, retratos y emblemas de un solo tamaño por contexto, y el último descanso dicho siempre como día de la campaña.

## Archivos

| Área | Archivos |
|---|---|
| Página | `index.html` |
| Estilos | `css/{base,entry,lists,people,sections,overlays,map}.css` y los de cada función |
| Funciones | `js/chronicle-now*.js`, `js/chronicle-graph*.js`; ajustes en las vistas de arcos y combates |
| Modelo | `js/chronicle-model.js`: la preferencia de Personajes y su migración |
| Retratos | `tools/portrait.js` (nuevo) y `tools/validate-data.js`; `js/chronicle-editor.js` conserva los campos |
| Textos | `locales/`: los dos idiomas |
| Pruebas | `tests/` y `tests/browser/` |
| Guías | `CLAUDE.md`, `README*`, `docs/portraits.md` (nueva), `features`, `now`, `graph`, `data-model`, `DESIGN_SYSTEM` |

## Datos y dependencias

**`data/` no cambió**: ni un texto, ni una fecha, ni un vínculo. Hay dos campos optativos nuevos, `portrait` y `portraitCredit`, que todavía no usa nadie. Ninguna dependencia nueva.
