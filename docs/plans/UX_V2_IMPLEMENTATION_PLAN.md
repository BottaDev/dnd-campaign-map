# Plan de implementación V2 — el códice

> 28-12-2026 · Team Lead. Punto de partida: `main` @ `805dd2d`. **Aprobado por el DM el 28-12-2026.**
> Se apoya en [UX_V2_AUDIT.md](../qa/UX_V2_AUDIT.md) (hallazgos `V-`). Lo construido se describe en [UX_V2_DESIGN_SYSTEM.md](../UX_V2_DESIGN_SYSTEM.md).

## 1. La idea

**Reconocer primero, leer después, profundizar solo cuando hace falta.** La hoja única pasa a ser un escritorio con piezas: cada panel es una cosa, con su emblema, su peso y su lugar. Lo que hoy es un párrafo se convierte en un emblema, una figura, una pestaña o un pliegue; el texto entero sigue a un toque.

![Bocetos con datos reales](../images/ux-v2/propuesta.jpg)

*Bocetos previos a construir. Marcan la dirección, no el acabado.*

## 2. Decisiones

| | Decisión | Por qué |
|---|---|---|
| 1 | **Emblemas propios**, dibujados para el sitio | Un solo trazo para toda la familia, sin licencias que cuidar ni librería que cargar |
| 2 | **Dos familias de íconos**: línea fina para controles, emblema de dos tonos para contenido | Un control y una cosa de la campaña dejan de confundirse |
| 3 | **Nombre corto opcional en los compromisos** (`short`) | El objetivo se reconoce de un vistazo; el texto completo queda en la ficha |
| 4 | El cuarto contador de Ahora pasa a ser **dónde está el grupo** | Responde una pregunta que se hace en la mesa |
| 5 | Personajes: **una categoría por vez**, el grupo primero | De cuatro pantallas de teléfono a una; el buscador sigue cruzando todas |
| 6 | Fichas con **pestañas reales**, solo las que tienen contenido, con su dirección propia | Se pueden compartir y Volver funciona |
| 7 | Misiones: **«Con plazo»**, nunca «Urgentes» | Los registros guardan plazos, no urgencias |
| 8 | «**Cayó en cautiverio**», nunca «sigue cautivo» | Es lo que está documentado |
| 9 | Animaciones con **CSS y la API del navegador** | Sin librería. La transición nativa entre vistas se probó y se descartó: pierde toques durante el cambio |
| 10 | El **atlas y el mapa** se tocan poco | El índice de papel ya se distinguía; el mapa es una lámina |

## 3. Quién hace qué

| Equipo | Archivos | Entrega |
|---|---|---|
| Team Lead + diseño | `css/tokens.css`, `css/base.css`, `js/chronicle-icons.js`, piezas comunes de `index.html`, Lugares, Guardados | Superficies, emblemas, figuras, pestañas, cabeceras, movimiento; integración |
| Ahora | `js/chronicle-now*.js`, `css/now.css`, `commitments` | Tablero de la campaña |
| Personajes | directorio, ficha y sus bloques, `css/people.css` | Categorías, ficha con pestañas |
| Combates y arcos | `js/chronicle-battles*`, `js/chronicle-arcs*`, ficha de compromiso | Resultado, destinos, momentos |
| Listas | Misiones, Sesiones, Crónica y sus fichas | Grupos, portada de la última sesión, días |
| Teléfono y movimiento | auditoría previa y repaso después de integrar | Toques, largo, paneles, rendimiento |
| QA independiente | todo, sin haber construido nada | [UX_V2_QA_REPORT.md](../qa/UX_V2_QA_REPORT.md) |

Las piezas comunes salieron primero; después, cada equipo trabajó en su propia rama y el Team Lead unió todo.

## 4. Límites que se comprueban solos

- Código ≤ 450 KB comprimidos (partía de 393) y todo lo que se guarda sin conexión ≤ 900 KB (partía de 828). *El límite de código se había fijado en 430; las correcciones de QA lo llevaron a 437 y se ajustó. Lo controla `tests/pwa.test.js`.*
- Ninguna dependencia nueva.
- Colores y tamaños de letra solo en `css/tokens.css`; ningún texto fuera de los dos idiomas.
- Todo se arma con los datos: una sesión nueva no pide tocar código.
- `prefers-reduced-motion` apaga todo el movimiento.
