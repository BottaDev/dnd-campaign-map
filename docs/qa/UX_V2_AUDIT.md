# Auditoría visual V2 — punto de partida

> 28-12-2026 · Team Lead. Estado auditado: `main` @ `805dd2d` (la V1 publicada, la de [UX_CHANGELOG.md](UX_CHANGELOG.md)).
> Plan que sale de esta auditoría: [UX_V2_IMPLEMENTATION_PLAN.md](../plans/UX_V2_IMPLEMENTATION_PLAN.md).

## 1. En pocas palabras

La V1 ordenó la información y la hizo compacta. Lo que falta es que **se reconozca antes de leerse**:

1. **Todo es la misma hoja.** Cada sección es un único papel oscuro con títulos y renglones. Tapando el título, Misiones, Sesiones y Arcos no se distinguen.
2. **Los íconos acompañan al texto, no lo reemplazan.** Miden de 15 a 21 px y son de línea fina: el dragón que persigue al grupo y un pueblo llamado Damali se dibujan con el mismo peso.
3. **Lo urgente tiene el tamaño de lo demás.** Las exigencias de Ashardalon son cuatro renglones de texto.
4. **Las fichas son pergaminos.** La de Ereldra tiene más de seis pantallas de teléfono y 569 palabras a la vista sin abrir nada; un combate, 634.
5. **Personajes es una guía telefónica.** 55 nombres seguidos, 33 de ellos una inicial en un círculo.
6. **El movimiento es casi nulo.** Los paneles aparecen, pero se van de golpe; cambiar de sección no se siente.

![Antes, a 1440 px](../images/ux-v2/antes-escritorio.jpg)

![Antes, a 390 px](../images/ux-v2/antes-telefono.jpg)

## 2. Cómo se midió

- 20 páginas a 1440 × 900 y 390 × 844, con los datos reales y en español, en Chromium.
- **Palabras a la vista:** solo las que se dibujan en la primera pantalla. **En toda la página:** las que se leen bajando, sin abrir nada. Se cuentan una por una, sin los pliegues cerrados, lo cortado con puntos suspensivos ni lo que es solo para lectores de pantalla.
- Toques y pantallas recorridas para ocho preguntas concretas, con un teléfono emulado (puntero grueso comprobado), partiendo siempre de Ahora.
- Rendimiento: carga en frío a 390 px con el procesador frenado 4×; mediana de tres.
- **Lo que no se midió:** segundos de una persona real. En ningún documento de esta etapa hay tiempos estimados.

## 3. Números de partida

| Página | Palabras, 1.ª pantalla (1440 / 390) | En toda la página (1440 / 390) | Largo en pantallas (1440 / 390) |
|---|---|---|---|
| Ahora | 248 / 112 | 379 / 235 | 1,6 / 2,1 |
| Crónica | 123 / 68 | 494 / 377 | 3,9 / 4,2 |
| Sesiones | 155 / 112 | 155 / 153 | 1,1 / 1,3 |
| Misiones | 127 / 73 | 160 / 151 | 1,4 / 1,9 |
| Personajes | 152 / 55 | 276 / 272 | 1,8 / 4,4 |
| Arcos | 81 / 72 | 81 / 72 | 1,0 / 1,0 |
| Combates | 37 / 34 | 37 / 34 | 1,0 / 1,0 |
| Lugares | 85 / 53 | 160 / 160 | 2,0 / 3,0 |
| Ficha: Sorfon | 119 / 105 | 441 / 441 | 4,6 / 5,1 |
| Ficha: Ereldra | 126 / 111 | 569 / 569 | 5,4 / 6,2 |
| Ficha: Ashardalon | 90 / 77 | 344 / 344 | 4,0 / 4,3 |
| Ficha: sesión 17 | 115 / 97 | 365 / 362 | 4,0 / 4,2 |
| Ficha: un combate | 168 / 109 | 634 / 634 | 4,1 / 4,8 |
| Ficha: un arco | 156 / 149 | 508 / 508 | 3,6 / 4,0 |
| Ficha: una misión | 197 / 149 | 384 / 384 | 2,6 / 3,2 |
| Ficha: un hecho | 166 / 149 | 172 / 171 | 1,2 / 1,4 |
| Ficha: un lugar | 65 / 64 | 396 / 395 | 4,1 / 4,4 |

**Ocho preguntas, desde Ahora, en el teléfono** (toques / pantallas que hay que bajar):

| | Pregunta | Antes |
|---|---|---|
| 1 | Próximo compromiso que vence | 0 / 0 |
| 2 | Dónde está Sorfon | 0 / 0,27 |
| 3 | Misiones de Ereldra | 1 / 0,97 |
| 4 | Una relación de Ereldra | 2 / 0 |
| 5 | Resultado de un combate | 2 / 0 |
| 6 | Quién cayó en cautiverio | 1 / 1,29 |
| 7 | Resumen de la última sesión | 1 / 0,84 |
| 8 | Un hecho viejo («La vigilia por Cassandra») | 2 y 7 letras / 0 |

**Rendimiento y peso:** contenido principal visible en 464–688 ms, corrimientos de diseño ≤ 0,003, código 392 KB comprimidos, sin librerías de animación ni de íconos, sin errores en la consola.

## 4. Hallazgos

| | Hallazgo | Severidad |
|---|---|---|
| V-1 | Ningún bloque tiene superficie propia: sin paneles, la vista no sabe dónde empieza cada cosa | Alta |
| V-2 | Un solo tamaño de ícono (15–21 px, línea fina) para controles y para contenido | Alta |
| V-3 | Lo que vence no se distingue por forma ni por tamaño, solo por un renglón naranja | Alta |
| V-4 | Las fichas muestran todo de una vez; el índice baja por la página, no la divide | Alta |
| V-5 | Personajes mezcla personas, deidades, criaturas y facciones en una lista de más de cuatro pantallas de teléfono | Alta |
| V-6 | 33 de los 55 personajes son una inicial en un círculo igual a las demás. No hay retratos registrados y no se inventan: tienen que distinguirse por marco, categoría y lo que les pasó | Media |
| V-7 | Combates: el resultado y el destino de cada uno se leen en frases; no hay un resumen visual | Media |
| V-8 | Sesiones: la última pesa lo mismo que la primera; lo que falta registrar se confunde con lo registrado | Media |
| V-9 | En Ahora, «16 en el mapa» cuenta marcadores, un dato que nadie busca, en lugar de dónde está el grupo | Media |
| V-10 | A 1440 px, Crónica, Sesiones y Lugares usan una sola columna de 988 px, con el dato en la otra punta del renglón | Media |
| V-11 | Paneles y secciones cambian sin transición; los que se cierran desaparecen | Baja |
| V-12 | El marcador del mapa chico late sin fin | Baja |

## 5. Lo que se conserva

Tema oscuro, cuero, papel y dorado; Cormorant Garamond y Source Sans 3; los sellos del grupo; la cinta roja; los dos idiomas; todas las direcciones; las dos densidades; el buscador; la barra inferior del teléfono; el índice de papel del atlas; el mapa. Y los datos: ningún hecho, estado, lugar ni fecha cambia por este rediseño.
