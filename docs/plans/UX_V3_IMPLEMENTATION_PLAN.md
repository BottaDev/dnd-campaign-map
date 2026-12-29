# Plan de implementación V3 — pulido final

> 29-12-2026 · Team Lead. Punto de partida: `main` @ `e28740f`. **El DM pidió implementarlo directamente, sin revisión previa del plan.**
> Se apoya en [UX_V3_AUDIT.md](../qa/UX_V3_AUDIT.md). Rama de trabajo: `ux-v3`.

## 1. La idea

El mismo códice, más cómodo en la mesa: el grupo a la vista, la gente fácil de encontrar, los vínculos dibujados y nada que haga esperar.

![Ahora](../images/ux-v3/propuesta-ahora.jpg)

![Personajes](../images/ux-v3/propuesta-personajes.jpg)

![Personajes en el teléfono](../images/ux-v3/propuesta-personajes-telefono.jpg)

![Relaciones](../images/ux-v3/propuesta-relaciones.jpg)

*Prototipos sobre la página real, con datos reales. Lo construido puede diferir: ver el [registro de cambios](../qa/UX_V3_CHANGELOG.md).*

## 2. Decisiones

| | Decisión | Por qué |
|---|---|---|
| 1 | En escritorio, los módulos de arriba se acuestan en vez de achicar la letra | Se gana alto sin perder lectura ni emblemas |
| 2 | En el teléfono, otro orden: día, lo que vence, el grupo, la última sesión y recién después los contadores | Dos de los cuatro contadores solo llevaban a bloques que ahora están en la primera pantalla |
| 3 | El descanso largo se dice una vez, **solo** si el efecto nombra el mismo día que el registro | Así es seguro que es el mismo dato. Ningún efecto se borra ni se reescribe |
| 4 | Personajes tiene su propia preferencia: Galería, Lista o Detallada | Hoy cambiarla ahí cambia todas las listas |
| 5 | Empieza en Galería; en el teléfono, en Lista | En un iPhone entran 6 NPC en lugar de 2 |
| 6 | Quien había elegido «Detallada» la conserva; el resto ve la nueva de entrada | Ninguna preferencia guardada se rompe |
| 7 | El retrato es un campo opcional, siempre dibujado sobre la figura de hoy | Si falta o falla, se ve lo de siempre. Los símbolos del grupo no se reemplazan |
| 8 | No se agrega ningún retrato | No hay ninguno con autor y licencia conocidos |
| 9 | Mapa de vínculos en la pestaña Relaciones: hasta seis personas, y «+N más» | Contexto rápido; el grafo sigue a un toque |
| 10 | Orden de los seis: familia, afectos, fe, pactos, guía, enemistades, grupos, conocidos. Lo dudoso o terminado, al final | Es el orden que la ficha ya usaba |
| 11 | Sin filtro por tipo de vínculo | Serviría en 2 de 55 fichas, y la lista de al lado ya agrupa por tipo |
| 12 | El contenido se lee desde el primer cuadro; la animación acompaña | Es la mayor parte de la espera |

**Descartado:** animar el alto de los pliegues, destellos al abrir un enlace directo, más efectos en los favoritos y una silueta detrás de las iniciales.

## 3. Quién hace qué

Cada equipo trabaja en su copia y su rama; el Team Lead une.

| Equipo | Hallazgos | Archivos | Tope (KB) |
|---|---|---|---|
| Ahora y consistencia | D, T-3, V | `js/chronicle-now*.js`, `css/now.css` | 1,1 |
| Personajes y retratos | P-1 a P-5 | directorio y figuras en `index.html`, `css/people.css`, modelo, validador, `docs/portraits.md` | 3,0 |
| Relaciones | R, P-6 a P-8 | `js/chronicle-graph*.js`, `css/graph.css`, `_personTies` y `_personSummary` | 4,0 |
| Teléfono y movimiento | M, T-1, T-2, T-4, T-5 | `css/base.css`, `entry.css`, `overlays.css`, tránsitos y barras en `index.html` | 1,0 |
| Team Lead | – | integración, `sw.js`, `CLAUDE.md`, documentos | – |
| QA independiente | – | todo, sin haber construido nada | – |

## 4. Riesgos

| Riesgo | Cómo se controla |
|---|---|
| Quedan 13 KB de código | Un tope por equipo; lo comprueba `tests/pwa.test.js` |
| Cuatro equipos sobre `index.html` | Cada uno con sus funciones; se une de a una rama, con pruebas en cada paso |
| Un quinto miembro o un nombre largo rompen la fila del grupo | Casos de prueba propios |
| Una preferencia guardada que se pierde | Prueba por cada valor posible |
| Los retratos pesan | Tope de 20 KB recomendado; el validador avisa |

## 5. Criterios de aceptación

- A 1280 × 800, el grupo entero en la primera pantalla; en un iPhone, lugares y nombres.
- Las tres modalidades se distinguen de un vistazo y se recuerdan.
- Una persona sin retrato, o con uno roto, se ve completa.
- Los vínculos de Sorfon se entienden sin abrir el grafo, y nada dudoso parece seguro.
- El último resultado del buscador se alcanza con el teclado abierto, en Safari.
- El contenido se lee desde el primer cuadro.
- Sin desbordes desde 320 px, sin dependencias nuevas, código ≤ 450 KB, datos intactos.
- Sin problemas críticos ni altos abiertos.
