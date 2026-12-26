# Plan de pruebas del rediseño

> 24-12-2026 · Responsable: `qa` (Agente 6, independiente de quienes implementan). Estado inicial: `main` @ `08e5a0f`.
> Resultados del rediseño: `UI_UX_QA_REPORT.md`, cuando esté integrado. Cubre §11, §12, §14 y §15 del pedido.

**Contenido:** [1. En pocas palabras](#1-en-pocas-palabras) · [2. Alcance](#2-alcance) · [3. Ambiente](#3-ambiente) · [4. Matriz](#4-matriz) · [5. Pruebas](#5-pruebas) · [6. Build y lint](#6-qué-reemplaza-al-build-y-al-lint) · [7. Defectos](#7-defectos-severidad-formato-y-ciclo) · [8. Entrada y salida](#8-criterios-de-entrada-y-de-salida) · [9. Línea de base](#9-línea-de-base) · [10. Defectos previos](#10-defectos-que-ya-estaban) · [11. Pruebas frágiles](#11-pruebas-que-el-rediseño-va-a-romper) · [12. Huecos de cobertura](#12-huecos-de-cobertura-de-las-pruebas-del-proyecto) · [13. Lo que no se puede verificar](#13-lo-que-no-se-puede-verificar-acá) · [14. Ajustes](#14-ajustes-hechos-durante-las-pruebas-integrales)

## 1. En pocas palabras

- El estado inicial funciona: pasaron todas las pruebas del proyecto, dos veces seguidas, y las 37 comprobaciones propias. No hay errores de consola ni enlaces rotos.
- Cada medición es un script que corre igual sobre la versión inicial y sobre la rediseñada. Así se comparan números, no impresiones.
- Registré 11 defectos previos: 1 alto, 4 medios y 6 bajos. El alto: con el teléfono acostado, de la ficha de un acontecimiento en el mapa solo se alcanza el botón de cerrar.
- Muchas pruebas del proyecto miran nombres de clases, medidas en píxeles y el CSS literal. El rediseño va a romper varias sin que haya un defecto: están en el punto 11.

## 2. Alcance

**Entra:** todas las secciones (Ahora, Crónica, Calendario, Sesiones, Misiones, Personajes, Grafo, Lugares, Arcos, Combates, Mapa, Guardados, Taller), la página de cada tipo de registro, el buscador general, la ayuda, el recorrido guiado, los menús, los dos idiomas, la copia sin conexión y la publicación en GitHub Pages.

**No entra:** corregir los defectos (los informo y los corrige quien implementa), juzgar los textos de la campaña (solo compruebo que no cambien) y el contenido de los sitios externos enlazados.

## 3. Ambiente

| Qué | Valor |
|---|---|
| Equipo | Windows 11 Pro, compartido con el resto del equipo durante las pruebas |
| Navegador | Microsoft Edge instalado, sin ventana, manejado con `playwright-core` 1.52 (ya era dependencia de desarrollo) |
| Versión inicial | `http://127.0.0.1:5501/`, copia intacta de `08e5a0f` |
| Versión rediseñada | `http://127.0.0.1:5500/`, los archivos de trabajo |
| Datos | `data/` real en las mediciones; la campaña congelada `tests/fixtures/campaign-17/` en las pruebas del proyecto |
| Dependencias nuevas | Ninguna. Sin axe ni Lighthouse: parte de lo que miden se cubre con scripts propios |

Los scripts están en `KIT\work\qa`, la carpeta temporal de este rediseño, fuera del repositorio. Si se quieren conservar, hay que moverlos a `tests/`.

| Script | Qué mide | Tiempo |
|---|---|---|
| `run-suites.mjs --out before\|after` | Todas las pruebas del proyecto, en 21 partes, 4 a la vez | 4 min |
| `crawl.mjs --base …` | Las 321 direcciones en los dos idiomas: errores, enlaces, imágenes, ids repetidos y el texto de cada página | 30 s |
| `content.mjs --a before --b after` | Que cada página siga mostrando los textos de la campaña que mostraba | 5 s |
| `functional.mjs --base …` | 37 comprobaciones de uso, por rol, nombre y dirección, no por clases CSS | 45 s |
| `responsive.mjs --base …` | Desborde lateral en las 321 direcciones × 10 tamaños × 2 idiomas | 2 min |
| `a11y.mjs --base …` | Contraste sobre los píxeles reales, nombres, encabezados, regiones y áreas táctiles, en 64 pantallas | 90 s |
| `keys.mjs --base …` | Teclado, foco, diálogos, zoom al 200 y 400 %, espaciado de texto y movimiento reducido | 45 s |
| `probe.mjs --base …` | Las preguntas puntuales detrás de los defectos previos | 40 s |
| `perf.mjs --base before,after` | Carga en frío, 5 veces por página, alternando las dos versiones | 5 min por versión |
| `tech.mjs --base …` | Lo que reemplaza al build y al lint (punto 6) | 6 s |
| `shots.mjs --base …` | 343 capturas | 2,5 min |

## 4. Matriz

| Tipo | Tamaño | Español | Inglés |
|---|---|---|---|
| Teléfono chico | 320 × 568 | capturas y desborde | desborde |
| Teléfono estándar | 360 × 740 | capturas y desborde | desborde |
| Teléfono moderno | 390 × 844 | capturas y desborde | capturas y desborde |
| Teléfono grande | 430 × 932 | capturas y desborde | desborde |
| Tablet | 768 × 1024 | capturas y desborde | desborde |
| Tablet horizontal | 1024 × 768 | capturas y desborde | desborde |
| Escritorio | 1366 × 768 | capturas y desborde | capturas y desborde |
| Escritorio Full HD | 1920 × 1080 | capturas y desborde | desborde |
| Teléfono horizontal | 844 × 390 y 667 × 375 | capturas y desborde | desborde |

El desborde se mide en todas las direcciones; las capturas cubren 24 pantallas de muestra. Accesibilidad y teclado se miden a 390 y 1366 px. Los paneles abiertos (buscador, ayuda, *Más*, filtros, ficha del mapa, bienvenida, recorrido) se capturan a 320, 390, 768, 1366 y en horizontal.

## 5. Pruebas

### 5.1. Funcionales

«Suite» = pruebas del proyecto. «Propias» = comprobaciones de `functional.mjs`. Como no dependen de clases CSS, sirven de control aunque las suites se adapten al rediseño.

| Función (§14.2) | Suite | Propias |
|---|---|---|
| Navegación, *Más*, Atrás y Adelante | smoke `bar`, `home`, `back`, `scroll` | 3 |
| Buscador general | smoke `search` | 1 |
| Buscadores de sección | smoke `find`, `places`; arcs, battles, graph | 7 |
| Filtros | smoke `order`, `map`; calendar, arcs, battles | 2 |
| Ordenamiento y agrupación | smoke `order` | 2 |
| Modales y menús | smoke `help`, `search`, `keyboard` | 1, más `keys.mjs` |
| Acordeones | smoke `lore`; calendar, battles, now | 1 |
| Enlaces internos y deep links | smoke `published`; cada función | 3, más `crawl.mjs` (todos) |
| Guardados e historial | smoke `saved` | 2 |
| Mapa: zoom, arrastre, fichas, grupo | smoke `map` | 3 |
| Calendario | calendar | 1 |
| Relaciones entre personajes | graph | 1 |
| Combates y arcos | battles, arcs | 2 |
| Lugares | smoke `places` | 1 |
| Tutorial | smoke `tour`, `onboarding` | 1 |
| Cambio de idioma | smoke `i18n` | 1 |
| Persistencia de preferencias | smoke `order`, `saved` | 1 |
| Ahora: compromisos, integrantes, sesión y fecha | now | 1 |
| Misiones: estado y conteos | smoke `quests` | 1 |
| Taller y editor del mapa | taller | 1 (abre y muestra un formulario) |
| Girar el teléfono con una página abierta | — | 1 |
| Sin conexión | smoke `pwa` | `tech.mjs` |

### 5.2. Visuales

Comparo de a pares las capturas de antes y después: alineación, espaciado, recortes, textos largos, jerarquía, coherencia entre secciones y que siga siendo «Grimorio». Los estados hover, foco, activo y deshabilitado se miran aparte, sobre los componentes compartidos. La comparación automática de píxeles sirve en dos momentos: al mover los estilos a `css/`, que debe dar cero diferencias, y en la regresión final.

### 5.3. Responsive

- Desborde lateral en **todas** las direcciones. Las columnas recortan lo que no entra, así que el ancho del documento nunca crece. El script mide cada columna y, antes, fuerza un bloque de 3000 px para demostrar que la prueba puede fallar.
- Cruce con las mediciones de `mobile-ux` (`KIT\work\mobile-ux`), escritas por separado: textos cortados, áreas táctiles, barras fijas y paneles abiertos.
- Alto que queda para leer entre las barras, largo de cada pantalla y dónde empieza el primer registro.

### 5.4. Accesibilidad (WCAG 2.2 AA, lo medible)

| Criterio | Cómo |
|---|---|
| 1.4.3 Contraste de texto | Color de cada texto contra los píxeles pintados detrás, texturas incluidas |
| 1.4.11 Contraste de controles | Borde de cada campo contra lo que lo rodea |
| 1.4.4 y 1.4.10 Zoom y reflujo | 683 × 384 (200 % en 1366) y 320 × 256 (400 % en 1280) |
| 1.4.12 Espaciado de texto | Con los valores de la norma, ningún texto cortado |
| 1.3.1 y 2.4.6 Estructura | Encabezados sin saltos y regiones |
| 1.3.4 Orientación | Las mismas funciones con el teléfono acostado |
| 2.1.1, 2.1.2, 2.4.3 Teclado | Recorrido con Tab en 16 pantallas; diálogos; abrir y cerrar páginas |
| 2.4.7 y 2.4.11 Foco | Indicador visible y no tapado en cada paso |
| 2.5.8 Área táctil | 24 px como mínimo exigible, 44 px como objetivo del pedido |
| 4.1.2 Nombre y rol | Nombres según el árbol de accesibilidad del navegador; ids de ARIA rotos |
| 2.3.3 Movimiento | Con movimiento reducido, nada se anima |
| 1.4.1 Uso del color | Revisión a ojo: cada estado con texto o ícono |

### 5.5. Rendimiento

Carga en frío, una página a la vez, mediana de 5. **Teléfono:** 390 px, procesador 4 veces más lento, 1,6 Mb/s y 150 ms. **Escritorio:** 1366 px, 10 Mb/s y 40 ms. Los archivos se sirven comprimidos, como en GitHub Pages. Miro FCP, LCP, CLS, cuándo aparece la primera sección, bytes por tipo, pedidos, fuentes e imágenes.

La comparación final alterna una carga de cada versión, para que el estado del equipo pese igual en las dos. Solo llamo mejora o empeoramiento a una diferencia mayor que la variación entre cargas. En bytes y pedidos cuenta cualquier diferencia.

### 5.6. Técnicas

Punto 6, la revisión del diff completo y la comparación de `data/`, `tests/fixtures/`, `support.js`, `vendor/` y las dependencias con la versión inicial.

## 6. Qué reemplaza al build y al lint

El proyecto se publica tal como está: no tiene paso de compilación ni linter, y no se agrega ninguno. `tech.mjs` hace comprobaciones equivalentes.

| Pedido | Qué se ejecuta |
|---|---|
| Build de producción | Se sirven los archivos como en GitHub Pages: bajo `/dnd-campaign-map/`, distinguiendo mayúsculas (Windows no lo hace) y con 404 para lo demás. Ningún pedido debe fallar ni salir de esa carpeta |
| | El *service worker* guarda todos los archivos de inicio y todos existen. Después de una visita, la aplicación abre con el servidor apagado y avisa que es una copia guardada |
| | Ningún archivo publicado empieza con `_` o `#` (GitHub Pages los omite) |
| Lint | Cada script se analiza, incluidos los que están dentro de `index.html`; cada JSON es válido |
| | Cada variable CSS usada está definida; el navegador no descarta ninguna declaración |
| | Cada texto de la interfaz está en los dos idiomas, con la lista de los que cambiaron |
| Datos | `node tools/validate-data.js` |

## 7. Defectos: severidad, formato y ciclo

| Severidad | Criterio |
|---|---|
| Crítica | La aplicación o una función esencial no se puede usar |
| Alta | Problema funcional, visual o de accesibilidad importante |
| Media | Problema relevante, con otra forma de lograr lo mismo |
| Baja | Inconsistencia menor o detalle visual |

Un incumplimiento de WCAG AA que impide leer o usar algo es Alto; si no lo impide, Medio o Bajo según a cuánto afecte. Perder información de la campaña o romper un enlace existente es siempre Alto o Crítico.

**Cada defecto lleva:** ID, título, severidad, pantalla, tamaño e idioma, pasos, esperado, obtenido, evidencia, responsable, estado y resultado del retest. `B-xx` = ya estaba en la versión inicial. `Q-xx` = encontrado en la rediseñada.

**Ciclo:** Abierto → Asignado (por el Team Lead) → Corregido → Verificado o Reabierto. Verifico yo, con los mismos pasos y la prueba que lo detectó, más las pruebas de lo que esté cerca. Un defecto no se cierra leyendo el código.

## 8. Criterios de entrada y de salida

**Para empezar el QA integral:** rediseño integrado y sin ediciones en curso; aviso del Team Lead; validador y pruebas unitarias en verde; cada prueba adaptada, con su motivo por escrito.

**Para darlo por terminado:**

1. Ningún defecto Crítico ni Alto abierto, salvo un bloqueo externo documentado.
2. Todas las pruebas del proyecto pasan, y ninguna se borró ni se aflojó sin una decisión del plan que lo justifique.
3. `functional.mjs`: 37 de 37. Solo se adapta a un cambio decidido en el plan, y queda anotado.
4. `crawl.mjs`: 0 errores y 0 enlaces rotos. `content.mjs`: 0 textos de la campaña perdidos.
5. `responsive.mjs`: 0 desbordes en las 6.420 pantallas.
6. Accesibilidad: 0 textos bajo AA, 0 controles sin nombre, foco siempre visible y ningún valor peor que en la línea de base.
7. Rendimiento en teléfono: sin empeoramiento mayor que la variación entre cargas; bytes iguales o menores, o el aumento justificado.
8. Cada criterio `AC-` y `MC-` de las auditorías, con su resultado medido: cumple, no cumple o no verificado.
9. `tech.mjs` completo en verde.
10. Regresión final completa después de la última corrección.

## 9. Línea de base

Medida el 24-12-2026 sobre la versión inicial.

### Pruebas del proyecto

| Prueba | Resultado |
|---|---|
| Validador de datos | Correcto, 0 advertencias (97 acontecimientos, 11 sesiones, 21 misiones, 55 personajes y facciones, 33 lugares) |
| Unitarias | 346 de 346 |
| smoke | 106 de 106 |
| taller | 21 de 21 |
| calendar | 27 de 27 |
| arcs | 15 de 15 |
| battles | 22 de 22 |
| graph | 24 de 24 |
| now | 12 de 12 |

Las suites del navegador suman 227. Al correrlas en partes, la comprobación final «sin errores» se repite en cada una: sin contar repeticiones son 99 en smoke, 19 en taller y 26 en calendar. Las corrí dos veces completas y el resultado fue el mismo: no apareció ninguna prueba inestable, aunque dos corridas no alcanzan para descartarlo.

### Mediciones propias

| Medición | Resultado |
|---|---|
| Páginas recorridas | 321 direcciones × 2 idiomas = 642; 1.506 enlaces distintos |
| Errores de consola, pedidos fallidos, enlaces rotos, imágenes rotas, ids repetidos | 0 |
| Comprobaciones funcionales propias | 37 de 37 |
| Desborde lateral | 0 en 6.420 pantallas |
| Reemplazos del build y del lint | Todo correcto; 60 archivos guardados para usar sin conexión (1.918 KB sin comprimir) |
| Huella de `data/` | `105072ee13acb35b` |

### Accesibilidad (64 pantallas)

| Medición | Resultado |
|---|---|
| Textos medidos | 7.655 |
| Textos bajo AA | 7, todos el número chico de los marcadores del mapa (mínimo 4,41:1) |
| Textos de menos de 13 px | 866 (el más chico, 11 px) |
| Controles sin nombre, saltos de encabezado, ids de ARIA rotos, imágenes sin `alt` | 0 |
| Áreas táctiles de menos de 24 px | 0 |
| Áreas táctiles de menos de 44 px, a 390 px, primera pantalla | 28 |
| Borde de los campos | 1,2:1 a 1,5:1 en las páginas; 1,6:1 y 2,4:1 en el buscador general |
| Foco sin indicador o tapado | 0 en 32 recorridos con Tab |
| Diálogos | Toman el foco, lo retienen y lo devuelven, salvo *Más* en el teléfono (B-05) |
| Zoom 200 % y espaciado de texto | Sin cortes ni desbordes |
| Movimiento reducido | Nada se anima |

### Rendimiento (carga en frío, mediana de 5)

| Página | Perfil | FCP | Primera sección | LCP (mín.–máx.) | CLS | KB | Pedidos |
|---|---|---|---|---|---|---|---|
| Ahora | teléfono | 3,1 s | 5,9 s | 6,1 s (6,0–6,3) | 0,004 | 1.000 | 65 |
| Crónica | teléfono | 3,0 s | 5,8 s | 6,1 s (6,0–6,3) | 0,004 | 982 | 61 |
| Acontecimiento | teléfono | 3,0 s | 5,8 s | 6,4 s (5,8–6,4) | 0,004 | 1.800 | 66 |
| Mapa | teléfono | 3,0 s | 5,6 s | 9,9 s (9,8–10,1) | 0,040 | 1.672 | 62 |
| Ahora | escritorio | 0,9 s | 1,3 s | 1,5 s (1,4–2,3) | 0,002 | 1.000 | 65 |
| Crónica | escritorio | 0,9 s | 1,3 s | 1,4 s (1,3–1,5) | 0,002 | 982 | 61 |
| Acontecimiento | escritorio | 0,9 s | 1,4 s | 1,6 s (1,3–1,7) | 0,033 | 1.800 | 66 |
| Mapa | escritorio | 0,9 s | 1,3 s | 1,3 s (1,3–2,4) | 0,034 | 1.672 | 63 |

Peso de Ahora, comprimido: scripts 318 KB, imágenes 243, datos 142, fuentes 137 (5 archivos), `index.html` 98, React 47, estilos 16.

En el escritorio, el mapa pide además la imagen completa de 15 MB. En esta medición está bloqueada y no se cuenta. `mobile-ux` midió que también la piden los teléfonos con pantalla de densidad 3 (M-03).

### Forma de la página

| Medición | Inicial |
|---|---|
| Ancho de las secciones de lista, a 1366 px | 840 px |
| Largo de Ahora | 2.091 px a 1366 · 2.271 px a 390 |
| Largo de la Crónica (aproximado: el navegador estima lo que no dibujó) | 15.465 px a 1366 · 14.434 px a 390 |
| Dónde empieza el primer registro, a 1366 px | Crónica 576 px · Misiones 470 · Sesiones 468 · Personajes 414 |
| Estilos | 38 tamaños de letra, 56 colores sueltos fuera de las variables, 43 % de los espaciados múltiplos de 4 |

## 10. Defectos que ya estaban

Todos se ven en la versión inicial. «Relación» es el hallazgo equivalente de las auditorías, que también registran problemas de diseño que no repito acá. La asignación la decide el Team Lead.

| ID | Severidad | Pantalla y tamaño | Defecto | Esperado | Obtenido | Relación |
|---|---|---|---|---|---|---|
| B-01 | Alta | Mapa, 844 × 390 y 667 × 375 | La ficha de un acontecimiento se sale por abajo. Abrir `#/map/at/s11_04` | Los seis controles al alcance | Solo se alcanza la ✕. A 844 × 390, tampoco se llega con el teclado a «Leer entrada». En la ficha con varios, el último botón queda 36 y 71 px afuera | M-02 |
| B-02 | Media | Campos de búsqueda y filtros, todas | El borde casi no se distingue del fondo | 3:1 si el borde es lo que identifica el campo (1.4.11) | 1,2:1 a 1,5:1 | A-24 |
| B-03 | Media | Misiones, Crónica, Sesiones y Arcos | La tarjeta entera es un solo enlace, y un lector de pantalla lee todo como su nombre | Un nombre breve | Hasta 2.505 caracteres en Misiones y 1.139 en la Crónica | A-11 |
| B-04 | Media | Página de acontecimiento, todas | Descarga la imagen del mapa (818 KB) aunque «Dónde y cuándo» esté plegado | Descargarla al abrir | Se descarga siempre: la página pesa 1.800 KB | M-23 |
| B-05 | Baja | *Más*, 390 px | Se abre como diálogo, pero el foco queda en el botón | El foco entra al abrir | Entra recién con el siguiente Tab | M-18 |
| B-06 | Baja | Mapa, 1366 y 1920 px | El rótulo de un marcador tapa el número del vecino | Número legible | «Sesiones 12–17» tapa el 13; a 1920, «Sesiones 14–17» tapa el 42 | A-23 |
| B-07 | Baja | Mapa | El número chico de los marcadores no llega a AA | 4,5:1 | 4,41:1 a 11,5 px (el nombre del botón dice la cantidad) | — |
| B-08 | Baja | Dirección inexistente | «No se encontró esta página» no tiene encabezado | Un `h1` | Ninguno a 390 px | — |
| B-09 | Media | Páginas de registro, zoom 400 % | Las barras fijas dejan muy poco para leer a 320 × 256 | Barras que cedan lugar | 79 de 256 px | M-04 |
| B-10 | Baja | General | Demasiado texto chico y tamaños muy parecidos entre sí | La escala del pedido (§7) | 866 textos de menos de 13 px; 38 tamaños | A-13 |
| B-11 | Baja | Mapa, 844 × 390 | La ayuda del zoom se dibuja encima de la ficha abierta | La ficha por encima | Se superponen | — |

Pasos: abrir la dirección o la sección en el tamaño indicado. Evidencia: `KIT\work\qa\before\` (`a11y.json`, `keys.json`, `probe.json`, `perf.json`) y, en `shots\`, `o-mapcard-land.jpg`, `map-1920.jpg` y `o-notfound-390.jpg`.

B-07, B-08 y B-11 no están en ninguna auditoría: necesitan responsable.

## 11. Pruebas que el rediseño va a romper

Que una de estas falle no es, por sí solo, un defecto. Quien la adapte tiene que conservar lo que protege y anotar por qué la cambió. Yo reviso cada adaptación.

| Prueba | Qué fija hoy | Qué la rompe |
|---|---|---|
| `design.test.js` 2, 3, 4, 7, 8 y 9 | Lee el CSS del `<style>` de `index.html` con texto literal: familias `--ev-…`, `--ribbon:#b8404c; --ribbon-text:#e5848c;`, el fondo `#0e0d0c`, los selectores sin textura, cuero solo en cuatro clases | Mover los estilos a `css/`, cambiar la paleta o reformatear |
| `extensions.test.js` | CSS de las funciones: solo variables, solo `.cc-…`, solo `@media` y `@supports`, sin texturas | Colores sueltos o texturas en las cinco hojas de las funciones. No lee otras: las hojas nuevas de `css/` quedan sin esta protección si no se suman |
| `find`, `places`, `tour`, `guide`, `taller` y `pwa` (unitarias) | Expresiones regulares sobre el marcado de `index.html` y la lista de archivos guardados | Cambiar la estructura de una sección; agregar hojas de estilo sin sumarlas a `PRECACHE` y subir `VERSION` |
| `now.mjs` | Orden de los bloques, textos completos, largo de página (1700 y 2050 px en escritorio, 1800 y 2380 en teléfono) y altura de la primera tarjeta | El nuevo orden de Ahora |
| `smoke.mjs` · `bar` | Los cinco botones del teléfono y que cada nombre entre | Buscar en la barra y Sesiones en *Más* (DM-1) |
| Todas las del navegador | Cambian el idioma con los botones de `.cc-lang`, casi siempre en escritorio. `smoke.mjs` exige además que se vean en la barra de arriba en cada ancho que recorre | ES/EN dentro de *Más* en teléfonos (DM-3) |
| `smoke.mjs` · `order` | El orden de los días y de lo que contienen | Dividir por sesión los días compartidos (DL-3) |
| `smoke.mjs` · `back`, `keyboard` | Cuántos pasos da Atrás | Atrás cierra hojas y paneles (DM-4) |
| `smoke.mjs` · `cards`, `find` | Tarjeta de hasta 180 px a 360 px; título de 18 px o más; la ayuda de cada campo entra medida con su letra | La nueva escala y las nuevas fuentes |
| `smoke.mjs` · `tour`, `onboarding` | El recorrido apunta a clases (`.cc-statusbar`, `.cc-list .cc-scard`, `.cc-mapbar .cc-mapbtn`…) | Renombrar o mover esos elementos: el paso cae en su texto alternativo **sin dar error**. Hay que mirarlo |
| `battles.mjs` | Página de hasta 3700 px a 375 | Más aire o letra más grande |
| `graph.mjs`, `calendar.mjs`, `arcs.mjs` | Nombres, flechas, números y marcas que no se pisan, según el ancho de la letra | Cambio de fuente o de tamaño |

También cambian mis propias comprobaciones de la barra del teléfono (DM-1). Las adapto a lo decidido y lo anoto en el informe.

Las suites usan hasta 148 clases `cc-` distintas (smoke). Lo menos riesgoso es conservar los nombres de clase y cambiar su estilo.

## 12. Huecos de cobertura de las pruebas del proyecto

1. **Desborde lateral: casi todas esas comprobaciones no pueden fallar.** `.cc-app`, `.cc-main` y `.cc-detail` recortan lo que sobra, así que `document.documentElement.scrollWidth` nunca supera la pantalla. Solo miden algo las que leen el ancho de esas columnas (cinco en `smoke.mjs` y una en `graph.mjs`) y la propia de `now.mjs`. Lo descubrió `mobile-ux`. **No cuento las demás como cobertura**; las reemplaza `responsive.mjs`.
2. **1920 px y teléfono horizontal:** casi sin pruebas. Ahí aparecieron B-01, B-06 y B-11.
3. **Contraste, zoom, espaciado de texto y rendimiento:** sin pruebas generales.
4. **El recorrido** no avisa si un paso perdió el elemento al que apuntaba.
5. **Mayúsculas en nombres de archivo:** en Windows no se notan y en GitHub Pages dan 404. Lo cubre `tech.mjs`.
6. **Independencia:** las suites se van a adaptar junto con el rediseño. Por eso `functional.mjs`, `crawl.mjs` y `content.mjs` no dependen de clases ni los toca quien implementa.

## 13. Lo que no se puede verificar acá

- **Teléfonos y tablets reales:** se simulan en Edge (tamaño y toque). Quedan afuera Safari en iOS, la barra del navegador que aparece y desaparece, y las muescas reales.
- **Teclado virtual:** no se abre en la simulación. Se puede medir una ventana más baja, no el comportamiento real.
- **Lectores de pantalla:** reviso nombres, roles y avisos, pero no escuché la aplicación con NVDA, VoiceOver ni TalkBack.
- **Firefox y Safari:** no se prueban. Todo corre en Edge (Chromium).
- **El sitio publicado:** no se publica sin autorización. Se prueba una copia servida como en GitHub Pages.
- **Red real:** se simula. React y las fuentes vienen de internet, y su demora varía.
- **Sitios externos** (wikis enlazadas): compruebo que el enlace sea seguro, no que la página siga existiendo.
- **Cumplimiento integral de WCAG:** no se va a afirmar. Se informa cada criterio medido; el resto queda como no verificado.

## 14. Ajustes hechos durante las pruebas integrales

Agregado el 26-12-2026. Ningún ajuste quita una comprobación.

**Scripts adaptados**

| Script | Cambio | Motivo |
|---|---|---|
| `functional.mjs` | En el teléfono, *Sesiones* se busca dentro de *Más*. Las cantidades se leen de su lugar nuevo | DM-1 y el encabezado nuevo |
| `shots.mjs` | En el teléfono, la ayuda se abre desde *Más* | DM-1 |
| `tech.mjs` | No cuenta como «declaración ignorada» lo que está dentro de `@font-face` | Era un falso positivo: esas propiedades solo valen ahí |

Las versiones originales de `functional` y `tech` quedaron al lado, como `*.orig.mjs`.

**Scripts nuevos**, en `KIT\work\qa\x`

| Script | Qué mide |
|---|---|
| `criteria.mjs`, `deltae.cjs` | Los criterios `AC-` |
| `mobile.mjs` | Los criterios `MC-`, en ocho tamaños |
| `explore.mjs` | Atrás y Adelante, giro, cambio de idioma y recarga con algo abierto |
| `tours.mjs` | Los tres recorridos completos y la bienvenida |
| `gest.mjs`, `fc.mjs` | Arrastre y pellizco, aviso sin conexión y alto contraste |
| `update.mjs` | El paso de la versión publicada a la nueva, con y sin conexión |
| `editor.mjs` | Dónde queda centrado el editor cartográfico al abrirlo |
| `gap.mjs`, `caret.mjs` | Distancia de borde a borde entre controles chicos y área real donde responden |
| `retest.mjs` | Los defectos `B-`, sobre las dos versiones |
| `again.mjs`, `last.mjs`, `hint.mjs`, `more.mjs`, `was.mjs`, `small.mjs` | Repetición de cada defecto `Q-` y comparación con la versión inicial |

**Segunda vuelta, después de las correcciones**

Repetí los scripts generales y los de cada defecto sobre la versión corregida. Los resultados están en `after15`; los de la primera vuelta siguen en `after`. Agregué estos:

| Script | Qué mide |
|---|---|
| `q01.mjs`, `q02b.mjs` | Toques repetidos en *Más*; qué queda a la vista al abrir el grafo, al cambiar de centro y al abrir un día por enlace |
| `q14.mjs`, `q14b.mjs` | Recargar con cada panel abierto y en medio de un recorrido; después Atrás, Adelante y un enlace |
| `mapbox.mjs`, `mapbox2.mjs`, `edturn.mjs` | Centro, tamaño, franjas vacías y fichas cuando cambia el lugar del mapa |
| `low.mjs` | Si se llega a cada control de la ficha del mapa en pantallas bajas, con y sin el aviso de conexión |
| `shell.mjs`, `menunote.mjs` | El aviso «Sin conexión» en 17 pantallas y cinco tamaños |
| `fc2.mjs`, `out.mjs` | Lo elegido en alto contraste; los seis resultados de combate, con datos de prueba que solo recibe ese navegador |
| `links.mjs`, `lines.mjs`, `anyone.mjs`, `ent.mjs` | Área real de los enlaces, largo de los renglones, ayudas de búsqueda y capturas de las entradas |

**Tercera vuelta, sobre los últimos arreglos**

Los resultados están en `after16`. Fue acotada a ocho puntos y a lo que tienen al lado.

| Script | Qué mide |
|---|---|
| `t3card.mjs`, `t3wide.mjs`, `t3same.mjs` | La ficha de un acontecimiento y la de un grupo en 21 tamaños, con y sin el aviso de conexión: si entra, qué la tapa y si se llega a cada botón |
| `t3sw.mjs`, `t3ver.mjs` | Desplazar la ficha con el dedo, y cuánto se ve de la lista y del resumen, en las dos versiones |
| `t3ed.mjs`, `t3turn.mjs`, `t3own44.mjs` | Girar el teléfono en el editor y con una ficha abierta; alto de los nombres en los compromisos |
| `t3graph.mjs`, `t3ac41.mjs` | Cuánto del grafo se ve al abrirlo, con una entrada al lado y con los filtros abiertos |
| `t3bar.mjs`, `t3own.mjs`, `t3pics.mjs` | Barra inferior, ayuda y panel del mapa en ventanas chicas; «De cualquiera»; capturas de lo vecino |

**Medida corregida:** en AC-41, `criteria.mjs` tomaba toda la sección del grafo en lugar del dibujo. La medida válida es la de `t3ac41.mjs`. En `t3ver.mjs` valen los altos, no los desplazamientos: su gesto no movía ni la página de control. Los desplazamientos válidos son los de `t3sw.mjs`.

**Correcciones a este plan**

- B-03 también afectaba a Combates, no solo a las cuatro secciones que nombra el punto 10.
- El rendimiento de una página se decide con 15 cargas cuando 5 dejan rangos que se pisan. Con 5, Ahora parecía más lenta que antes; con 15, resultó más rápida.
