# Auditoría V3 — punto de partida

> 29-12-2026 · Team Lead. Estado auditado: `main` @ `e28740f` (la V2 publicada, la de [UX_V2_CHANGELOG.md](UX_V2_CHANGELOG.md)).
> Qué se hace con esto: [UX_V3_IMPLEMENTATION_PLAN.md](../plans/UX_V3_IMPLEMENTATION_PLAN.md).

## 1. En pocas palabras

La V2 funciona y tiene identidad propia: no hace falta rediseñarla. No hay defectos críticos. Lo que falta:

1. **El grupo queda abajo.** En una notebook se ve menos de la mitad del bloque del Bund Der Vier sin bajar; en un iPhone, solo el borde del título.
2. **«Compacta» no es compacta** en Personajes: son tarjetas de unos 200 px. En un iPhone entran 2 NPC.
3. **Si falla una imagen, queda un círculo negro**, sin iniciales ni emblema.
4. **Las relaciones se leen, no se ven.** Y el resumen de Sorfon muestra a Melissa y a Gerard Cousland (sin confirmar) antes que a Pelor o Sarenrae.
5. **En un iPhone con el teclado abierto no se llega a los últimos resultados del buscador.**
6. **El movimiento hace esperar.** El contenido está listo en 5 a 41 ms, pero arranca invisible y se lee recién a los 96–169 ms.

![Antes, escritorio](../images/ux-v3/antes-escritorio.jpg)

![Antes, en Safari de iPhone (simulador)](../images/ux-v3/antes-telefono.jpg)

## 2. Cómo se midió

- 20 páginas en 10 tamaños (320 a 1920 px, vertical y acostado), con los datos reales, en Chromium: sin desbordes ni errores de consola.
- **Safari de verdad, en el simulador** de iPhone 17e (iOS 27.2). La V2 nunca se había probado ahí. Todo se dibuja bien, pero **la pantalla útil es 390 × 699, no 390 × 844**: las barras de Safari no se esconden, porque la página se desplaza por dentro. Acostado, con varias pestañas abiertas, son 844 × 280. Desde ahora esos son los tamaños de referencia.
- Pruebas de partida: 408 de 408 de lógica y 282 de 282 en navegador.
- **No se midió:** personas, segundos, teléfonos físicos ni lectores de pantalla.

## 3. Números de partida

### Ahora

| | Módulos de arriba | Bloque del grupo a la vista |
|---|---|---|
| 1280 × 800 | 557 px | 46 % |
| 1440 × 900 | 557 px | 76 % |
| 768 × 1024 | 683 px | 80 % |
| iPhone en Safari | 551 px | 5 % |

### Once tareas, desde Ahora

Toques / pantallas que hay que bajar hasta ver la respuesta entera.

| | Tarea | iPhone (390 × 699) | Escritorio (1440 × 900) |
|---|---|---|---|
| 1 | Día actual | 0 / 0 | 0 / 0 |
| 2 | Próximo vencimiento | 0 / 0 | 0 / 0 |
| 3 | Dónde está Sorfon | 0 / 0,50 | 0 / 0,01 |
| 4 | Misiones de Ereldra | 1 / 1,09 | 1 / 0,26 |
| 5 | Quién cayó en cautiverio | 0 / 1,72 | 0 / 0,39 |
| 6 | Resultado de un combate | 2 / 0 | 2 / 0 |
| 7 | Quién es la madre de Sorfon | 2 / 0,50 | 2 / 0,01 |
| 8 | Resumen de la última sesión | 1 / 0,87 | 1 / 0 |
| 9 | Un personaje, con el buscador | 1 y 3 letras / 0 | 1 y 3 letras / 0 |
| 10 | Cambiar cómo se ve el directorio | 2 / 0 | 2 / 0 |
| 11 | Volver sin perder el lugar | Vuelve al mismo lugar | Vuelve 71 px más abajo |

### Carga y peso

Carga en frío, 390 px, procesador frenado 4×, mediana de 5.

| | Contenido principal | Corrimientos | Elementos | Peticiones | Transferido |
|---|---|---|---|---|---|
| Ahora | 424 ms | 0 | 722 | 73 | 979 KB |
| Personajes | 420 ms | 0,003 | 422 | 72 | 979 KB |
| Ficha de Sorfon | 408 ms | 0 | 663 | 70 | 970 KB |
| Crónica | 436 ms | 0,003 | 1.554 | 72 | 962 KB |
| Un combate | 692 ms | 0 | 723 | 68 | 943 KB |

Código comprimido: 437 KB de un tope de 450. Todo lo que se guarda sin conexión: 872 de 900. **Quedan 13 KB para toda la V3.**

## 4. Hallazgos

### Ahora

| | Gravedad | Qué pasa |
|---|---|---|
| D-1 | Alta | En escritorio el grupo empieza a 647 px de 800; los nombres, a 911 |
| D-2 | Alta | El teléfono es el escritorio apilado: dos de los cuatro contadores solo llevan a bloques que están más abajo |
| D-3 | Media | El descanso largo está dos veces: un efecto activo («Sigue sin descanso largo desde la noche del 39 de Horisal») y la línea del último descanso (39 Horisal). Es el mismo dato |
| D-4 | Baja | Con el teléfono acostado se pierden 26 px en margen |

### Personajes y retratos

| | Gravedad | Qué pasa |
|---|---|---|
| P-1 | Alta | Una imagen que falla deja un círculo negro en el directorio, la ficha y los sellos; en el grafo, el ícono de imagen rota |
| P-2 | Alta | «Compacta» promete una línea por entrada y dibuja tarjetas |
| P-3 | Media | Elegir «Detallada» en Personajes cambia todas las demás listas |
| P-4 | Media | En «Detallada» sobra espacio: Pike tiene 98 px de contenido en una tarjeta de 224 |
| P-5 | Media | En el teléfono pasan 327 px antes de la primera persona |
| P-6 | Media | El resumen de 41 NPC no muestra lo que dicen de ellos los registros |
| P-7 | Baja | «También registrado como» repite el nombre en 12 de 23 fichas |
| P-8 | Baja | «Haftifaflmorhen» se parte en dos en la ficha de Torog |

**Imágenes que hay:** cuatro símbolos de clase (JPEG de 128 × 128, de 4 a 5 KB) y el sello del grupo (PNG, 17 KB). No son retratos. El historial no dice quién los hizo y el README aclara que no tienen licencia declarada. De los 51 NPC, ninguno tiene imagen.

### Relaciones

| | Gravedad | Qué pasa |
|---|---|---|
| R-1 | Alta | «Vínculos», en el resumen, elige mal a los seis y no dice qué une a cada uno, salvo con el puntero |
| R-2 | Media | La pestaña repite la categoría en cada renglón: «Familia», «Su madre», «Familia» |
| R-3 | Media | En el teléfono, las diez relaciones de Sorfon ocupan 1.190 px, sin ningún dibujo |
| R-4 | Media | En el grafo, en pantallas chicas, alguien queda debajo de los botones de zoom |

Hay 55 personas y 57 vínculos registrados. Sin vínculos, 13; con uno o dos, 25; con tres o más, 17. Los seis ejemplos de Sorfon del pedido existen y están confirmados; el de Sarenrae figura además como resentido.

### Teléfono

| | Gravedad | Qué pasa |
|---|---|---|
| M-1 | Alta | Con el teclado abierto, los últimos resultados del buscador quedan tapados y no se puede bajar más. Confirmado en Safari |
| M-2 | Media | Acostado, una ficha se abre sin mostrar nada de su contenido |
| M-3 | Media | Acostado, las listas se meten 23 px en la zona de la muesca. Confirmado en Safari |
| M-5 | Baja | Tocar la sección en la que ya se está no vuelve arriba |
| M-6 | Baja | Acostado, el buscador deja 98 px para los resultados |
| M-7 | Baja | En la ficha de la sesión, el primer hecho cae justo debajo de la primera pantalla |
| M-8 | Baja | Dos enlaces chicos: «Sesión 13» en un combate y «Sorfon» en un arco |

### Movimiento

Medido a 390 × 698. Todo arranca con opacidad 0.

| Acción | Se lee a los | Con el procesador 4× más lento |
|---|---|---|
| Cambiar de sección | 132 ms | 152–163 ms |
| Abrir una ficha | 98 ms | 127 ms |
| Volver a la lista | 166 ms | 185 ms |
| Cambiar de pestaña o categoría | 96–98 ms | 104–120 ms |
| Abrir un panel | 122 ms | 131 ms |

- **T-1:** los fundidos arrancan de cero. **T-2:** en una ficha hay dos a la vez y se multiplican. **T-3:** los contadores de Ahora saltan sin mostrar adónde. **T-4:** la marca de la pestaña activa no se desliza. **T-5:** dos animaciones no cumplen las reglas de la V2.
- Con movimiento reducido no se mueve nada. Tocar rápido no deja nada trabado.

### Consistencia

| | Los dos lugares que no coinciden |
|---|---|
| V-1 | Los subtítulos de una pestaña: 15 px en un personaje, 13 en un combate |
| V-2 | «Misiones» lleva su ícono en un hecho y un ✦ en un combate |
| V-3 | La marca de la fila abierta: arriba en Lugares, a la izquierda en el resto |
| V-4 | El retrato de un arco en el teléfono: 92 px; los demás, 62 |
| V-5 | «Resumen» tiene ícono en Sesiones y no en Ahora |
| V-6 | El emblema de los paneles en el teléfono: 38, 32 y 30 px |
| V-7 | El último descanso: «Día 39» en Ahora, «39 Horisal 867» en la sesión |

## 5. Lo que no se toca

La paleta, las tipografías, los emblemas y los símbolos del grupo; el orden de las secciones; el panel de brasas, solo para lo que tiene plazo; la estantería de Sesiones; las listas de Arcos y Combates; la disposición del grafo; las pestañas de las fichas; los datos.
