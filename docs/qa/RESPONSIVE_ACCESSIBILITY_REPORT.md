# Diseño adaptable y accesibilidad

> Auditoría del 23-12-2026 sobre `main` @ `699ddc5`. No se modificó código ni datos.
> Índice general: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) · Orden de arreglos: [PRIORITIZED_FIX_PLAN.md](PRIORITIZED_FIX_PLAN.md)

## Resultado

La base es buena: **ninguna pantalla se desborda a lo ancho**, todo control tiene nombre, el contraste cumple AA en todo lo medido y los diálogos manejan bien el foco.

Hay tres bugs P2:

- **RES-01:** en la ficha de un combate, los bandos quedan apretados en media página y la otra mitad vacía.
- **A11Y-01:** con teclado, en pantalla ancha, abrir una ficha no lleva a la ficha: hacen falta hasta 105 tabulaciones para alcanzarla.
- **A11Y-02:** en el grafo, tres controles quedan tapados por la barra fija al llegar con Tab.

## Cómo se probó

- Edge real manejado con Playwright, en los cinco tamaños pedidos y en 13 anchos más para la barra superior.
- 311 pantallas abiertas y medidas una por una en cada tamaño (en español; también en inglés a 360 y 1366 px).
- El contraste se midió sobre los píxeles de la captura, con el fondo real detrás del texto. Se comprobó el medidor con un gris a propósito malo: dio 1,82:1, como debía.
- El teclado se probó con pulsaciones reales de Tab, flechas, Enter y Esc.

## 1. Resultados por tamaño

| Comprobación | 360×800 | 390×844 | 768×1024 | 1366×768 | 1920×1080 |
|---|---|---|---|---|---|
| Desborde horizontal (311 pantallas) | 0 | 0 | 0 | 0 | 0 |
| Controles sin nombre accesible | 0 | 0 | 0 | 0 | 0 |
| Identificadores repetidos en la página | 0 | 0 | 0 | 0 | 0 |
| Saltos en la jerarquía de títulos | 0 | 0 | 0 | 0 | 0 |
| Navegación principal | Barra inferior ✅ | Barra inferior ✅ | Solo íconos ⚠️ RES-02 | Con texto ✅ | Con texto ✅ |
| Panel de detalle | ✅ | ✅ | ⚠️ RES-01 | ✅ | ⚠️ RES-01 |
| Grafo: dibujo, tarjeta, lista | ✅ | ✅ | ✅ | ✅ | ✅ |
| Calendario mensual / agenda | Agenda ✅ | Agenda ✅ | Mes ✅ | Mes ✅ | Mes ✅ |
| Ahora | ✅ | ✅ | ✅ | ✅ | ✅ |
| Diálogos: ayuda, buscador, Más, bienvenida | ✅ | ✅ | ✅ | ✅ | ✅ |
| Tarjetas del mapa y recorridos dentro de la pantalla | ✅ | ✅ | ✅ | ✅ | No probado de punta a punta |

Los textos más largos en español (por ejemplo, «Vencido según la fecha de la campaña (registrado como pendiente)») se acomodan a 360 px. El único que se corta es el rol de Mortis en su etiqueta, con puntos suspensivos; entero se lee en su ficha.

## 2. Accesibilidad

| Área | Qué se midió | Resultado |
|---|---|---|
| Contraste | 337 textos a 360 px y 532 a 1366 px | ✅ 0 por debajo de AA |
| Foco visible | Cada control alcanzado con Tab | ✅ Todos muestran un borde, incluidos los nodos del grafo |
| Diálogos | Foco al abrir, encierro, Esc, devolución | ✅ salvo A11Y-03 |
| Calendario | Flechas, inicio/fin, una sola parada de Tab | ✅ |
| Grafo | Una parada de Tab, flechas entre personas, `+` y `−` | ✅ salvo A11Y-02 |
| Alternativa a lo visual | El grafo tiene una lista equivalente; el mapa, el Índice de lugares y la Crónica; los colores van con ícono y texto | ✅ |
| Funciones que dependen de pasar el mouse | Solo los nombres de las secciones entre 720 y 1180 px | ⚠️ RES-02 |
| Zonas de la página | `main`, `nav`, `header`, `aside` presentes | ✅ |
| Zoom 200 % y 400 % | 683×384 y 320×256 | ✅ Sin desborde · ⚠️ RES-03 |

## 3. Hallazgos

### RES-01 · En la ficha de un combate, los bandos ocupan solo media página
**P2 · Bug confirmado · Diseño adaptable · Combates**

- **Descripción:** cuando la ficha tiene más de unos 530 px de ancho útil, el título «Bandos» queda solo en la mitad izquierda, flotando a media altura, y las tarjetas de los tres bandos se apilan en la mitad derecha. A 768 px el hueco mide unos 1.450 px de alto.
- **Evidencia:** medido en «La persecución de Elías»:

  | Ventana | Ancho del bloque | Dónde empiezan los bandos | Ancho que usan |
  |---|---|---|---|
  | 768×1024 | 632 px | 322 px desde la izquierda | 310 px |
  | 1366×768 | 490 px | 0 | 490 px ✅ |
  | 1920×1080 | 536 px | 274 px desde la izquierda | 262 px |

  Los otros seis bloques de la misma ficha usan todo el ancho.
- **Causa:** dos cosas distintas comparten la clase `cc-bt-sides`. El envoltorio de cada bloque arma su clase con el nombre del bloque (`cc-bt-${key}`), y para «sides» coincide con la de la grilla de tarjetas, así que el envoltorio también se vuelve una grilla de dos columnas.
- **Pasos:** abrir `#/battles/battle/hunt-for-elias` a 768×1024 y bajar hasta «Bandos».
- **Esperado:** el título arriba y los bandos lado a lado, a todo el ancho. **Observado:** media página vacía.
- **Archivos:** [chronicle-battles-view.js:157](../../js/chronicle-battles-view.js), `:254`; [battles.css:30](../../css/battles.css)
- **Solución:** cambiar uno de los dos nombres (por ejemplo, `cc-bt-part is-sides`). Es una línea.

### RES-02 · Entre 720 y 1180 px, las secciones se ven solo como íconos
**P2 · Mejora · Diseño adaptable · Navegación**

- **Descripción:** en una tableta, la barra muestra seis íconos sin texto. El nombre aparece solo al pasar el mouse, cosa que en una pantalla táctil no existe.
- **Evidencia:** 720–820 px, todas sin texto; 900–1100 px, solo la sección abierta lo muestra; desde 1180 px, todas. Por debajo de 720 px, la barra inferior siempre lleva texto. Los lectores de pantalla sí reciben el nombre.
- **Pasos:** abrir la página a 768×1024.
- **Esperado:** poder reconocer cada sección sin mouse. **Observado:** solo el ícono.
- **Archivos:** [index.html](../../index.html) (estilos de `.cc-tab`)
- **Solución:** usar la barra inferior con texto hasta unos 900 px, o poner el texto chico debajo del ícono.

### RES-03 · Con zoom de 400 %, casi no queda espacio para leer en Personajes y Grafo
**P3 · Mejora · Diseño adaptable · Zoom alto**

- **Descripción:** las barras fijas ocupan casi todo el alto.
- **Evidencia:** en 320×256 (equivale a 400 % en 1280×1024), entre la barra superior y la inferior quedan 136 px. La barra propia de la sección usa 63 px, y 117 px en Personajes y Grafo: quedan 19 px de contenido.
- **Pasos:** ventana de 320×256, `#/characters`.
- **Esperado:** que las barras dejen de estar fijas cuando la ventana es muy baja. **Observado:** siguen fijas.
- **Archivos:** [index.html:364](../../index.html) (`.cc-toolbar`)
- **Solución:** una regla `@media (max-height: 420px)` que las vuelva normales.

### RES-04 · Textos muy chicos
**P3 · Mejora · Legibilidad · Encabezado**

- **Evidencia:** «Exandria», sobre el nombre del sitio, mide 9–10 px; algunas etiquetas, 11 px.
- **Pasos:** inspeccionar el encabezado a 360 px. **Esperado:** 12 px o más. **Observado:** 9–11 px.
- **Archivos:** [index.html](../../index.html) (estilos)
- **Solución:** subirlos a 11–12 px.

### A11Y-01 · En pantalla ancha, abrir una ficha con teclado no lleva a la ficha
**P2 · Bug confirmado · Accesibilidad (foco y anuncio) · Todas las listas**

- **Descripción:** desde 1024 px la ficha se abre al lado de la lista, pero el foco se queda en la lista y no se anuncia nada. Quien usa teclado o lector de pantalla no se entera de que se abrió, y para llegar tiene que pasar por el resto de la lista. En el teléfono, en cambio, el foco sí va al título.
- **Evidencia:** cantidad de Tab desde la fila abierta hasta la ficha, a 1366 px:

  | Crónica | Personajes | Lugares | Ahora | Misiones |
  |---|---|---|---|---|
  | 105 | 55 | 50 | 44 | 21 |
- **Pasos:** `#/chronicle` a 1366×768, llegar con Tab a un acontecimiento, Enter, seguir con Tab.
- **Esperado:** el foco va al título de la ficha (y vuelve a la fila al cerrar), o al menos se anuncia. **Observado:** ninguna de las dos.
- **Referencia:** WCAG 2.4.3 (orden del foco) y 4.1.3 (mensajes de estado).
- **Archivos:** [index.html:3020](../../index.html) (`_afterRoute`: la condición `!this.state.isWide`)
- **Solución:** cuando la ficha se abre con teclado, enfocar su título también en pantalla ancha y devolver el foco a la fila al cerrar. Con mouse, dejarlo como está.

### A11Y-02 · En el grafo, tres controles quedan tapados al enfocarlos
**P2 · Bug confirmado · Accesibilidad · Grafo de relaciones**

- **Descripción:** al llegar con Tab a «Persona en el centro», «Filtros» o «Restablecer vista», la página se desplaza y los deja debajo de la barra fija.
- **Evidencia:** el control queda entre 83 y 129 px desde arriba y la barra ocupa de 64 a 131: no se ve nada, tampoco el borde de foco.
- **Pasos:** `#/characters/graph/ereldra`, desplazarse hacia abajo y volver con Shift+Tab hasta esos controles.
- **Esperado:** el control enfocado se ve. **Observado:** queda completamente oculto.
- **Referencia:** WCAG 2.4.11 (foco no oculto), nivel AA.
- **Archivos:** [index.html:364](../../index.html), [graph.css](../../css/graph.css)
- **Solución:** `scroll-margin-top` en los controles, o `scroll-padding-top` en el contenedor, con el alto de la barra.

### A11Y-03 · En el teléfono, cerrar la Ayuda abierta desde «Más» pierde el foco
**P3 · Bug confirmado · Accesibilidad · Ayuda**

- **Evidencia:** a 360 px: Más → Ayuda → Esc. El elemento activo pasa a ser `BODY`.
- **Pasos:** los mismos, con teclado o lector de pantalla.
- **Esperado:** vuelve al botón «Más». **Observado:** vuelve al principio de la página, porque el botón que abrió la Ayuda ya no existe.
- **Archivos:** [index.html:3112](../../index.html) (`_restoreFocus`)
- **Solución:** si el elemento original ya no está, enfocar «Más».

### A11Y-04 · La tarjeta de un marcador del mapa se abre sin avisar
**P3 · Bug confirmado · Accesibilidad · Mapa**

- **Descripción:** el marcador anuncia que abre un diálogo (`aria-haspopup="dialog"`), pero al abrirla no pasa nada que lo indique.
- **Evidencia:** el foco sigue en el marcador, no hay `aria-expanded` y la tarjeta queda 5 paradas de Tab más adelante.
- **Pasos:** `#/map`, Tab hasta un marcador, Enter.
- **Esperado:** el foco entra en la tarjeta, o el marcador indica que está abierto. **Observado:** ninguna de las dos.
- **Archivos:** [index.html](../../index.html) (`_buildPins` y la tarjeta)
- **Solución:** `aria-expanded` en el marcador y foco al título de la tarjeta cuando se abre con teclado.

### A11Y-05 · El título de la pestaña del navegador no cambia
**P3 · Mejora · Accesibilidad y uso · Navegación**

- **Descripción:** siempre dice lo mismo, en cualquier sección o ficha. Además, al cambiar de sección no se anuncia nada. El historial del navegador queda lleno de entradas iguales.
- **Evidencia:** `document.title` no cambió en ninguna de las pantallas recorridas.
- **Pasos:** abrir varias fichas y mirar el historial. **Esperado:** «Ereldra — Crónica de Exandria». **Observado:** siempre «Crónica de Exandria».
- **Archivos:** [index.html](../../index.html) (`_afterRoute`)
- **Solución:** poner el nombre de la ficha o sección en `document.title`.

### A11Y-06 · El nombre accesible no contiene el texto que se ve
**P3 · Bug confirmado · Accesibilidad · Varios controles**

- **Descripción:** quien maneja la página por voz dice lo que ve, y el control no responde.
- **Evidencia:** 31 casos a 360 px y 38 a 1366 px. Por ejemplo, se lee «Filtros» y el nombre es «Filtrar los enfrentamientos»; también «¿Cómo funciona?» y «Ponete al día».
- **Pasos:** inspeccionar esos botones. **Esperado:** el nombre incluye el texto visible (WCAG 2.5.3). **Observado:** es otra frase.
- **Archivos:** [index.html](../../index.html), `js/chronicle-battles-view.js`, `locales/*.js`
- **Solución:** empezar el nombre con el texto visible: «Filtros: enfrentamientos».

### A11Y-07 · Algunos objetivos táctiles son chicos
**P3 · Mejora · Accesibilidad táctil · Varias fichas**

- **Evidencia:** «Misión ›» 60×23 px (88 pantallas), enlaces a sesiones de unos 69×21 px, enlaces de la lista del grafo de 19 px de alto. Entre 24 y 44 px: idioma 42×38, flecha de Lugares 28×42.
- **Pasos:** medirlos a 360 px. **Esperado:** 24 px como mínimo y 44 px en lo principal. **Observado:** los valores de arriba.
- **Archivos:** [index.html](../../index.html), [graph.css](../../css/graph.css)
- **Solución:** más relleno vertical en `.cc-badge` y `.cc-a` cuando son enlaces sueltos.

### A11Y-08 · El mapa no tiene título principal, y la Crónica tampoco en el teléfono
**P3 · Mejora · Semántica**

- **Evidencia:** 0 `h1` en `#/map` en los cinco tamaños; 0 en `#/chronicle` por debajo de 720 px. Con lista y ficha a la vez hay dos (209 pantallas a 1366 px).
- **Pasos:** buscar `h1` en esas pantallas. **Esperado:** uno por pantalla. **Observado:** ninguno o dos.
- **Archivos:** [index.html](../../index.html) (plantilla)
- **Solución:** un `h1` oculto a la vista donde falta.

### A11Y-09 · No hay enlace para saltar al contenido
**P3 · Mejora · Teclado**

- **Evidencia:** la primera parada de Tab es el nombre del sitio; no existe ningún enlace de salto en la página.
- **Pasos:** cargar la página y pulsar Tab. **Esperado:** «Saltar al contenido» como primera parada. **Observado:** hay que pasar por toda la barra.
- **Archivos:** [index.html](../../index.html) (plantilla), `locales/*.js`
- **Solución:** agregar el enlace, visible solo con foco.

## 4. Límites

- No se probó con un lector de pantalla real (NVDA, VoiceOver, TalkBack): se verificaron nombres, roles, foco y anuncios en el árbol de accesibilidad.
- No se corrieron axe-core ni Lighthouse: no están en el proyecto y no se descargó nada sin permiso.
- No se usó un teléfono ni una tableta físicos, ni Safari ni Firefox.
- El contraste se midió en las pantallas principales y una ficha de cada tipo, no en las 311.
