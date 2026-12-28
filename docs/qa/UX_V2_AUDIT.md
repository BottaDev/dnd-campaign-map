# Auditoría visual V2 — punto de partida

> 28-12-2026 · Team Lead. Estado auditado: `main` @ `805dd2d` (la V1 publicada, la de [UX_CHANGELOG.md](UX_CHANGELOG.md)).
> Plan que sale de esta auditoría: [UX_V2_IMPLEMENTATION_PLAN.md](../plans/UX_V2_IMPLEMENTATION_PLAN.md).

## 1. En pocas palabras

La V1 ordenó la información y la hizo compacta. Lo que falta es que **se reconozca antes de leerse**:

1. **Todo es la misma hoja.** Cada sección es un único papel oscuro con títulos y renglones. Tapando el título, Misiones, Sesiones y Arcos no se distinguen.
2. **Los íconos acompañan al texto, no lo reemplazan.** Miden de 15 a 21 px y son de línea fina: el dragón que persigue al grupo y un pueblo llamado Damali se dibujan con el mismo peso.
3. **Lo urgente tiene el tamaño de lo demás.** Las exigencias de Ashardalon son cuatro renglones de texto.
4. **Las fichas son pergaminos.** La de Ereldra muestra 1.512 palabras seguidas; la de la sesión 17, 2.474.
5. **Personajes es una guía telefónica.** 55 nombres seguidos, 33 de ellos una inicial en un círculo.
6. **El movimiento es casi nulo.** Los paneles aparecen, pero se van de golpe; cambiar de sección no se siente.

![Antes, a 1440 px](../images/ux-v2/antes-escritorio.jpg)

![Antes, a 390 px](../images/ux-v2/antes-telefono.jpg)

## 2. Cómo se midió

- 20 páginas a 1440 × 900 y 390 × 844, con los datos reales y en español: 40 cargas en Chromium.
- **Palabras a la vista:** solo las que se dibujan en la primera pantalla. **En toda la página:** las que se leen bajando, sin abrir nada.
- Toques y pantallas recorridas para ocho preguntas concretas, con un teléfono emulado (puntero grueso comprobado), partiendo siempre de Ahora.
- Rendimiento: carga en frío a 390 px con el procesador frenado 4×; mediana de tres.
- **Lo que no se midió:** segundos de una persona real. En ningún documento de esta etapa hay tiempos estimados.

## 3. Números de partida

| Página | Palabras, 1.ª pantalla (1440 / 390) | En toda la página (1440 / 390) | Largo en pantallas (1440 / 390) |
|---|---|---|---|
| Ahora | 136 / 154 | 262 / 368 | 1,5 / 1,8 |
| Crónica | 123 / 75 | 494 / 377 | 3,6 / 3,7 |
| Sesiones | 155 / 130 | 155 / 153 | 1,0 / 1,1 |
| Misiones | 127 / 78 | 160 / 151 | 1,3 / 1,7 |
| Personajes | 152 / 65 | 276 / 272 | 1,7 / 3,8 |
| Arcos | 37 / 34 | 37 / 34 | 0,9 / 0,9 |
| Combates | 19 / 16 | 19 / 16 | 0,9 / 0,9 |
| Ficha: Sorfon | 119 / 117 | 1.339 / 1.339 | 4,0 / 4,7 |
| Ficha: Ereldra | 185 / 171 | 1.512 / 1.512 | 4,8 / 5,7 |
| Ficha: Ashardalon | 90 / 88 | 921 / 921 | 3,5 / 4,0 |
| Ficha: sesión 17 | 240 / 230 | 2.474 / 2.471 | 3,5 / 3,9 |
| Ficha: un combate | 182 / 114 | 904 / 881 | 3,6 / 4,4 |
| Ficha: un arco | 156 / 154 | 799 / 799 | 3,1 / 3,7 |
| Ficha: una misión | 361 / 359 | 983 / 983 | 2,3 / 2,9 |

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
| V-5 | Personajes mezcla personas, deidades, criaturas y facciones en una lista de casi cuatro pantallas de teléfono | Alta |
| V-6 | 33 de los 55 personajes son una inicial en un círculo igual a las demás. No hay retratos registrados y no se inventan: tienen que distinguirse por marco, categoría y lo que les pasó | Media |
| V-7 | Combates: el resultado y el destino de cada uno se leen en frases; no hay un resumen visual | Media |
| V-8 | Sesiones: la última pesa lo mismo que la primera; lo que falta registrar se confunde con lo registrado | Media |
| V-9 | En Ahora, «16 en el mapa» cuenta marcadores, un dato que nadie busca, en lugar de dónde está el grupo | Media |
| V-10 | A 1440 px, Crónica, Sesiones y Lugares usan una sola columna de 988 px, con el dato en la otra punta del renglón | Media |
| V-11 | Paneles y secciones cambian sin transición; los que se cierran desaparecen | Baja |
| V-12 | El marcador del mapa chico late sin fin | Baja |

## 5. Lo que se conserva

Tema oscuro, cuero, papel y dorado; Cormorant Garamond y Source Sans 3; los sellos del grupo; la cinta roja; los dos idiomas; todas las direcciones; las dos densidades; el buscador; la barra inferior del teléfono; el índice de papel del atlas; el mapa. Y los datos: ningún hecho, estado, lugar ni fecha cambia por este rediseño.
