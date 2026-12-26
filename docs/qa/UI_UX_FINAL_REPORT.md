# Informe final del rediseño

> 26-12-2026 · Team Lead. Punto de partida: `main` @ `08e5a0f`. Los cambios se subieron juntos a `main` con la autorización del DM.
> Detalle: [auditoría](UI_UX_AUDIT.md) · [plan](../plans/UI_UX_REDESIGN_PLAN.md) · [sistema de diseño](../DESIGN_SYSTEM.md) · [teléfonos y tablets](MOBILE_UX_REPORT.md) · [plan de pruebas](QA_TEST_PLAN.md) · [informe de QA](UI_UX_QA_REPORT.md)

## 1. Resumen ejecutivo

**El rediseño está terminado y QA dice que se puede entregar.** No quedan defectos críticos, altos ni medios. No se perdió contenido, no se rompió ningún enlace y los datos de la campaña son idénticos a los de antes.

La crónica se lee mejor, muestra antes lo que se consulta en la mesa y se usa con el pulgar. Conserva el fondo oscuro, el cuero, el dorado, la cinta roja, los sellos de cera y la inicial iluminada.

| Qué | Antes | Después |
|---|---|---|
| Crónica: acontecimientos enteros en la primera pantalla (1366 × 768) | 1 | 3 |
| Crónica: qué sesión abre «Recientes primero» | la 12 | la 17, la última jugada |
| Calendario: días visibles al abrir (1366 × 768) | ninguno | cinco semanas |
| Ahora: el plazo registrado | gris, 13 px | naranja, 15 px, con ícono, arriba de todo |
| Ahora: largo a 1366 px | 3 pantallas | 1,8 |
| Textos de menos de 13 px | 866 | 34, todos en el mapa y el grafo |
| Textos con contraste insuficiente | 7 | 0 de 7.020 |
| Abrir el mapa en un teléfono | 16,3 MB | 1,6 MB |
| Abrir un acontecimiento en un teléfono | 1,8 MB | 0,9 MB |
| Tipografías | 4 | 2 |
| Textos, enlaces y datos de la campaña perdidos | – | 0 de 34.474 textos, 0 de 1.506 enlaces |

## 2. Antes y después

A la izquierda, la versión publicada; a la derecha, el rediseño. Mismos datos y misma pantalla.

**Ahora**, 1366 × 768: el plazo y los cuatro integrantes entran en la primera pantalla.

![Ahora antes y después, en una notebook](../images/redesign/now-escritorio.webp)

**Crónica**, 1366 × 768: una franja en lugar de seis, y empieza por la última sesión.

![Crónica antes y después, en una notebook](../images/redesign/chronicle-escritorio.webp)

**Misiones**, 1366 × 768: cada una dice de quién es y qué falta cumplir.

![Misiones antes y después, en una notebook](../images/redesign/quests-escritorio.webp)

**Grafo**, 1366 × 768:

![Grafo de relaciones antes y después, en una notebook](../images/redesign/graph-escritorio.webp)

**En el teléfono**, 390 × 844: Ahora y Crónica; un acontecimiento y el mapa.

![Ahora y Crónica antes y después, en un teléfono](../images/redesign/celular-1.webp)

![Un acontecimiento y el mapa antes y después, en un teléfono](../images/redesign/celular-2.webp)

## 3. Qué hizo cada agente

| Agente | Trabajo |
|---|---|
| `ux-auditor` | Midió el estado inicial: 31 hallazgos y 38 criterios de aceptación. No tocó la aplicación |
| `design-system` | Sacó los estilos de `index.html` a `css/` sin cambiar un píxel (118 capturas idénticas) y después los rediseñó: colores, dos tipografías, tamaños, componentes y estados. Escribió `DESIGN_SYSTEM.md`. Hizo la revisión de integración y corrigió ocho defectos de QA |
| `dashboard` | Rediseñó Ahora: orden por urgencia, integrantes agrupados por lugar, detalles que se abren. Hizo que otras secciones puedan saber de quién es cada misión |
| `app-ui` | Rediseñó Crónica, Calendario, Sesiones, Misiones, Personajes, Lugares, Arcos, Combates, Grafo, Mapa, las páginas de cada entrada, el buscador y los recorridos. Corrigió siete defectos de QA |
| `mobile-ux` | Auditó teléfonos y tablets (22 hallazgos y 17 criterios) y después resolvió barra inferior, hoja de *Más*, filtros en hoja, botón Atrás, teléfono acostado y peso del mapa |
| `qa` | Midió la versión inicial, escribió el plan y probó el resultado sin haber participado en la implementación. Repitió las pruebas dos veces después de las correcciones |
| Team Lead | Plan, decisiones, dueños de cada archivo, revisión del código de cada etapa, últimos arreglos, regresión e informe |

La sesión se interrumpió dos veces. Al retomarla, `app-ui` y `design-system` siguieron con agentes nuevos, que recibieron por escrito lo hecho hasta ahí.

## 4. Decisiones de diseño

| Decisión | Por qué |
|---|---|
| **Dos tipografías:** Cormorant Garamond para títulos, Source Sans 3 para leer | Lo pedía el encargo, y las letras chicas con remates costaban en pantalla. El carácter de códice queda en los títulos y la inicial iluminada |
| **El dorado significa «se pulsa» o «es lo actual»** | Marcaba enlaces, títulos, etiquetas y estados por igual, así que no distinguía nada. «En curso» pasó a azul |
| **Una franja por sección:** nombre, un dato y las vistas | El encabezado ocupaba 135 px antes de cualquier contenido |
| **Lo vigente primero, lo largo plegado** | Los compromisos de un personaje estaban a más de siete pantallas en su página |
| **La última sesión primero** | «Recientes primero» abría en la sesión 12, porque las sesiones 12 a 17 pasan el mismo día. El orden dentro de cada sesión no cambió |
| **«Urgente» quiere decir «tiene un plazo registrado»** | Los datos no guardan prioridades, y no se inventó ninguna |
| **Barra inferior:** Ahora · Crónica · Buscar · Misiones · Más | Buscar queda al alcance del pulgar. Sesiones pasó a *Más* y también se llega desde Ahora y la Crónica |
| **Atrás cierra lo que está abierto** antes de salir | Es lo que espera quien usa un teléfono, y lo que ya hacían el buscador y la ayuda |
| **La imagen grande del mapa se descarga al acercar** | Eran 15 MB sin que nadie tocara nada |
| **El aviso «Sin conexión» tiene su propia franja** | Flotaba y tapaba botones |

## 5. Archivos y componentes

Son 74 archivos modificados y 20 nuevos, contando los informes y las imágenes.

- **Estilos:** siete archivos nuevos en `css/` (`tokens`, `base`, `sections`, `entry`, `map`, `overlays`, `taller`) y los cinco de las funciones. Los colores y tamaños se definen solo en `tokens.css`.
- **Aplicación:** `index.html` (quedó en 3.533 líneas; tenía 4.581), las vistas de Ahora, Calendario, Arcos, Combates y Grafo, el mapa, los recorridos, el Taller y los textos en los dos idiomas.
- **Sin conexión:** `sw.js` guarda los estilos nuevos.
- **Documentación:** `DESIGN_SYSTEM.md` reemplaza a `design-system.md`. Se actualizaron las guías afectadas y las ocho imágenes de `docs/images/`.
- **Sin cambios:** `data/`, `tests/fixtures/`, `support.js`, `vendor/` y las dependencias.

## 6. Resultados de QA

QA probó en tres vueltas: la primera encontró los defectos, la segunda comprobó las correcciones y la tercera, más corta, los últimos arreglos. **Lo que se entrega es exactamente lo que QA probó.** Los números de uso, pantallas, accesibilidad y rendimiento son de la segunda vuelta.

**Pruebas del proyecto, sobre los archivos finales**

| Prueba | Antes del rediseño | Ahora |
|---|---|---|
| Validador de datos | sin avisos | sin avisos |
| Unitarias | 346 de 346 | 366 de 366 |
| Navegador | 227 de 227 | 263 de 263, a la primera |

**Uso**

| Qué | Resultado |
|---|---|
| Direcciones abiertas, en los dos idiomas | 642, sin errores |
| Comprobaciones de uso | 37 de 37 |
| Criterios de aceptación | 49 cumplidos, 6 en parte, 0 sin cumplir, de 55 |
| Actualización desde la versión publicada | funciona, y conserva favoritos e idioma |

**Pantallas:** 320, 360, 390, 430, 768, 1024, 1366 y 1920 px, y teléfono acostado. En 6.420 combinaciones de página, tamaño e idioma no hay nada cortado hacia el costado.

**Accesibilidad**

| Qué | Antes | Ahora |
|---|---|---|
| Textos con contraste insuficiente | 7 | 0 de 7.020 |
| Contraste del borde de los campos | 1,3 | 3,8 |
| Texto que un lector de pantalla leía de corrido en una misión | 2.474 caracteres | 51 |
| Lugar libre para leer con zoom de 400 % | 79 px | 212 px |

Todo se alcanza con el teclado, el foco siempre se ve y los paneles lo devuelven al cerrarse. Con movimiento reducido no se anima nada. No afirmamos que cumpla WCAG por completo: esto es lo que se midió.

**Rendimiento**, en un teléfono con red lenta, simulado:

| Página | Contenido principal | Descarga |
|---|---|---|
| Ahora | 6,9 → 5,8 s | 1.000 → 923 KB |
| Crónica | 6,0 → 5,6 s | 982 → 901 KB |
| Acontecimiento | 6,5 → 5,3 s | 1.800 → 923 KB |
| Mapa | 9,8 → 9,5 s | 1.672 → 1.595 KB |
| Grafo | 6,7 → 5,7 s | 991 → 911 KB |

La descarga bajó seguro. Los tiempos varían entre una carga y otra y los rangos se superponen, así que la mejora exacta no es segura, sobre todo en el mapa. Los 16,3 MB del resumen son los que la versión anterior pedía en el mapa después de esa carga, sin que nadie tocara nada.

## 7. Defectos

| | Críticos | Altos | Medios | Bajos |
|---|---|---|---|---|
| Primera vuelta de QA | 0 | 0 | 3 | 11 |
| Segunda vuelta | 0 | 0 | 0 | 4 |
| Final | 0 | 0 | 0 | 1 |

**Queda abierto uno, bajo (Q-18):** en pantallas muy bajas, la ficha del mapa pierde su parte del medio. Pasa con zoom de 400 %, o con un teléfono chico acostado y sin conexión. La lista de un grupo no se ve, y de un título largo casi no se ve el resumen. Se resuelve ocultando el aviso, enderezando el teléfono o yendo a la Crónica. En la versión publicada la lista tampoco se veía.

**Los tres medios**, corregidos y comprobados por QA:

- Tocar dos veces *Más* cambiaba el idioma.
- El grafo se abría con el título y el selector *Lista / Grafo* tapados.
- El mapa perdía el lugar al girar el teléfono.

**Los últimos arreglos**, después de la segunda vuelta de QA:

- El grafo entra entero en la primera pantalla de una notebook de 1366 × 768.
- El marcador que se está ubicando en el editor cartográfico sigue a la vista al girar el teléfono (Q-15).
- En los teléfonos más chicos, la ficha del mapa se desplaza y se llega a sus botones (Q-16 y Q-17).
- En una ventana angosta y baja, la ficha usa todo el ancho y los nombres de la barra inferior no se tocan. Este caso lo encontré al revisar los anteriores.
- Las notas largas ya no pasan de 80 caracteres por renglón (Q-13), salvo dos o tres de Ahora.
- Un enlace que respondía en 40 px ahora responde en 44, y «De cualquiera» se lee entero a 320 px.

También se corrigieron los once defectos que la versión publicada ya tenía. El detalle está en el [informe de QA](UI_UX_QA_REPORT.md).

## 8. Limitaciones

**No se pudo probar**

- En teléfonos y tablets reales, Safari ni Firefox. Todo corrió en Edge, con pantalla y toque simulados.
- Con un lector de pantalla. Se revisó lo que recibe, pero nadie lo escuchó.
- Con el teclado y la muesca de un teléfono real.
- En el sitio publicado. Se probó una copia servida igual que en GitHub Pages.

**Criterios que se cumplen en parte**

- A 390 px, Ahora muestra dos de los cuatro integrantes en la primera pantalla. Mostrar los cuatro exigía achicar el texto; quedó así a propósito.
- El calendario tiene tres filas de controles, y se pedían dos. Las cinco semanas se ven enteras igual.
- En Ahora, dos notas llegan a 90 caracteres por renglón en pantallas anchas. Cortarlas dejaba un hueco entre las columnas.
- Con los filtros abiertos a 1366 × 768 se ve el 35 % del grafo, y se pedía la mitad. En la versión publicada se veía el 11 %.
- A 320 px, los días del mes están a 3 px uno de otro, y la Crónica en inglés empieza 14 px más abajo de lo pedido.

## 9. Riesgos pendientes

- **iPhone.** Safari puede comportarse distinto en las hojas, el mapa y la barra inferior. Conviene mirarlo una vez antes de compartir el enlace.
- **React y las tipografías se descargan de otros sitios** (unpkg y Google Fonts). Ya era así. En una corrida, unpkg respondió mal una vez y esa página no arrancó. Quien ya visitó la crónica tiene una copia guardada.
- **El editor cartográfico se abrió mal centrado 2 de 12 veces** durante el trabajo. Después no volvió a pasar en 340 intentos, pero no encontramos la causa.
- **Cambió la barra inferior:** quien usaba *Sesiones* desde el teléfono la va a encontrar en *Más*.
- **Restos de estilo:** cerca de 4 de cada 10 espaciados no usan la escala nueva. No se nota al usarla, pero conviene ordenarlo si se sigue diseñando.

## 10. Estado final

- **Implementación:** completa, sobre `main` @ `08e5a0f`.
- **Git:** un solo commit en `main`, autorizado por el DM. GitHub Pages publica desde ahí.
- **`CLAUDE.md`:** actualizado al diseño nuevo, con el visto bueno del DM.
- **Lo que sigue:** mirarlo una vez en un iPhone y, si se quiere, corregir Q-18.
