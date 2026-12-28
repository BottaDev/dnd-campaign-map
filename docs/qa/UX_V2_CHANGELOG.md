# Registro de cambios V2 — el códice

> 28-12-2026. Qué cambió respecto de la V1 (`main` @ `805dd2d`). Punto de partida: [UX_V2_AUDIT.md](UX_V2_AUDIT.md). Reglas de uso: [UX_V2_DESIGN_SYSTEM.md](../UX_V2_DESIGN_SYSTEM.md). Pruebas y mediciones: [UX_V2_QA_REPORT.md](UX_V2_QA_REPORT.md).

## Lo que se nota

| Dónde | Antes | Ahora |
|---|---|---|
| **Ahora** | Una columna de bloques con el mismo peso | Rueda del mes con la fecha, lo que vence en un panel de brasas con un emblema por exigencia, el grupo repartido en campamentos y lo demás en pestañas |
| **Crónica** | Renglones corridos | Un panel por día con su número, guía de días al costado y una marca en los hechos que un arco o un combate registra como giro |
| **Sesiones** | Una lista pareja | La última en una tapa carmesí; las demás, tomos en una estantería; los huecos, apagados |
| **Misiones** | Grupos en una página | Pestañas (En curso, Del grupo, De sus miembros, Completadas, Todas) y «Con plazo» en su propio panel |
| **Personajes** | 55 nombres seguidos | Los cuatro del grupo y una categoría por vez, cada una con su marco y su color; el buscador cruza todas |
| **Combates** | El resultado, en una frase | El resultado en un estandarte y, debajo, cuántos murieron, cayeron en cautiverio, escaparon o sobrevivieron, con sus figuras |
| **Fichas** | Un pergamino con un índice | Cabecera con emblema o retrato y pestañas que tienen dirección propia |
| **Movimiento** | Los paneles se iban de golpe | Entradas y salidas cortas; con «reducir movimiento», nada |

## Decisiones de diseño

- **Dos familias de íconos.** Línea fina para los controles; emblemas de dos tonos para las cosas de la campaña. Son 63, dibujados para este sitio.
- **No se inventan retratos.** Quien no tiene uno lleva un emblema o dos letras en el marco de su categoría.
- **El panel de brasas es de los plazos registrados.** Nada más lo lleva.
- **«Cayó en cautiverio», nunca «sigue cautivo».** El desenlace de un combate y lo que se supo después van por separado.
- **Resultado y destino no se mezclan.** Que un bando gane no dice que el otro perdió, si nadie lo registró.
- **Si se supo algo después, se dice eso.** Cassandra murió en un combate y Pike la trajo de vuelta: su tarjeta dice lo segundo.
- **Volver sale de la ficha.** Cambiar de pestaña no agrega pasos.
- **El texto de un hecho se muestra entero** en su propia ficha: es el lugar para leer.
- **El atlas y el mapa cambiaron poco**: ya se reconocían.

## Piezas nuevas y modificadas

- **Estilos:** `css/lists.css` y `css/people.css` son nuevos; `tokens`, `base`, `entry`, `overlays` y los de cada función cambiaron. Se borraron las tarjetas viejas que ya no usaba nadie.
- **Página (`index.html`):** `emblemOf`, `figureEl`, `tokenEl`, `panelHeadEl`, `entryHeadEl`, `tileEl`, `moreEl`, `tabsEl`, `tabPanelEl`, `_tabbed`, `_overOf`; el aviso de que una tira sigue (`stripEdges`); direcciones con pestaña (`ENTRY_TABS`); movimiento (`_enter`, `_leave`, `_move`, `_still`).
- **Íconos (`js/chronicle-icons.js`):** `EMBLEM_SHAPES`, `personEmblem`, `placeEmblem`.
- **Modelo:** `turningPoints`; en el calendario, `readDay` y `monthAt`.
- **Pruebas:** `tests/lists.test.js` y `tests/people.test.js` son nuevas; las que fijaban la estructura vieja ahora comprueban lo mismo en la nueva. El peso de la página tiene su propia prueba (`tests/pwa.test.js`).

## Datos

No se tocó ningún texto de la campaña. Se agregaron dos campos optativos, solo de presentación:

- `short` en seis compromisos: su nombre en pocas palabras, en los dos idiomas.
- `emblem` en nueve lugares y cuatro personajes: qué emblema llevan.

## Dependencias

Ninguna nueva. Las animaciones usan CSS y la API del navegador. La transición nativa entre vistas se probó y se descartó: durante el cambio perdía toques.
