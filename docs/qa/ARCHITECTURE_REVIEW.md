# Revisión de arquitectura

> Auditoría del 23-12-2026 sobre `main` @ `699ddc5`. No se modificó código ni datos.
> Índice general: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) · Orden de arreglos: [PRIORITIZED_FIX_PLAN.md](PRIORITIZED_FIX_PLAN.md)

## Resultado

La arquitectura es sólida y las cinco funciones nuevas conviven bien: no se pisan, no se importan entre sí y ninguna altera el modelo original. No hay bloqueos ni fallas altas.

El costo de haberlas hecho en paralelo está en la **repetición**: los mismos ayudantes copiados, cuatro maneras de escribir un período, varias de informar un problema de datos. Una de esas repeticiones ya produjo un bug (ARQ-03) y otra, FUN-05.

Hay 1 bug P3, 2 riesgos P3 y 9 mejoras (2 P2 y 7 P3).

## 1. Cómo está armada

1. **Datos puros:** `js/chronicle-model.js` y un módulo por función, sin acceso a la pantalla.
2. **Vistas:** el componente principal en `index.html` y una vista por función, registradas en `js/chronicle-views.js`.
3. **Servicios:** idioma, favoritos, geometría del mapa, recorridos, Taller y service worker.

## 2. Evaluación por criterio

| Criterio | Valoración | Por qué |
|---|---|---|
| Separación de responsabilidades | Buena, salvo el componente principal | Los cálculos están fuera de la pantalla. El componente concentra casi todo lo demás (ARQ-01) |
| Acoplamiento | Bajo entre funciones | Cada módulo toma solo el modelo; lo demás pasa por `peer(id)`. Se verificó: ninguno nombra a otro directamente |
| Dependencias | Sin ciclos | Calendario ← Arcos, Combates, Grafo y Ahora; Arcos y Combates ← Ahora |
| Cohesión | Buena | Cada función vive en su módulo, su vista, su hoja de estilos y sus textos |
| Abierto/cerrado (SOLID) | Parcial | Agregar una función obliga a tocar listas en el núcleo (ARQ-02) |
| DRY | Débil en los ayudantes, buena en la lógica | Un solo buscador y un solo cálculo de fechas; ayudantes y armazones repetidos (ARQ-04 a ARQ-06) |
| KISS | Buena | Sin compilación, sin dependencias propias; hay interfaz pública que nadie usa (ARQ-08) |
| Consistencia del modelo | Buena | Cada función agrega solo propiedades declaradas; una prueba compara el modelo con y sin funciones |
| Tolerancia a fallas | Muy buena | Una función que falla queda aislada y el resto se muestra. Se provocó y se comprobó |
| Mantenibilidad | Buena, con dos deudas | El tamaño del componente (ARQ-01) y las pruebas atadas a la sesión 17 ([REG-01](REGRESSION_TEST_REPORT.md)) |

## 3. Problemas atribuibles al trabajo en paralelo

| Señal | Hallazgo |
|---|---|
| Dos versiones del mismo ayudante, con resultados distintos | ARQ-03 |
| Ayudantes copiados en 5 a 8 archivos | ARQ-04 |
| Arcos y Combates con el mismo armazón, ya divergentes | ARQ-05 |
| Seis formas de pedirle una fecha al calendario | ARQ-06 |
| Códigos, lugares y criterios de error distintos por función | ARQ-07 |
| Funciones ofrecidas a otras que nadie usa | ARQ-08 |
| Documentos que quedaron en «pendiente de aprobación» | ARQ-09 |
| Un choque de nombres de clase CSS dentro de una misma función | [RES-01](RESPONSIVE_ACCESSIBILITY_REPORT.md) |
| El validador recomienda algo que otra función no contempla | [FUN-02](FUNCTIONAL_TEST_REPORT.md) |

## 4. Hallazgos

### ARQ-01 · El componente principal concentra demasiado
**P2 · Mejora · Responsabilidad única · Toda la aplicación**

- **Descripción:** una sola clase resuelve direcciones e historial, carga, idioma, diálogos y foco, filtros, búsqueda, recorridos, favoritos, mapa, todas las páginas base y la conexión con las funciones.
- **Evidencia:** `index.html:2699-4466`: 1.768 líneas, unos 155 métodos, 50 claves de estado y 54 campos internos.
- **Reproducción:** abrir el archivo en esas líneas.
- **Esperado:** partes que se puedan entender y probar por separado. **Observado:** una clase que hay que conocer entera.
- **Atenuante:** la lógica de datos ya está afuera y no hay paso de compilación, así que partirlo tiene costo.
- **Archivos:** [index.html](../../index.html)
- **Solución:** extraer de a uno, sin apuro, lo más independiente: primero direcciones e historial (ahí están FUN-03 y FUN-04), después mapa, después diálogos y foco.

### ARQ-02 · Agregar una función obliga a tocar listas repetidas
**P2 · Mejora · Abierto/cerrado · Registro de funciones**

- **Descripción:** el registro ya sabe qué tipos y vistas aporta cada función, pero el núcleo los vuelve a enumerar a mano. Olvidar una lista da una falla parcial: sin favoritos, sin ícono o sin vista.
- **Evidencia:** tipos en [index.html:2658](../../index.html), `:2670`, `:2680` y en [chronicle-library.js:16](../../js/chronicle-library.js); vistas en `index.html:2661`; búsquedas en `:2676` y `:2727`. Una sexta función requiere unos 7 archivos nuevos y cambios en 7 u 8 existentes.
- **Reproducción:** buscar `KINDS`, `FAV_KINDS`, `GROUP_ICON`, `FIND_STATE` y `MODES`.
- **Esperado:** registrar una función alcanza. **Observado:** hay que repetirla en varios lugares.
- **Archivos:** los citados, `sw.js`, `tools/feature-modules.js`
- **Solución:** derivar esas listas de `ChronicleModel.extensions()` y `ChronicleViews`.

### ARQ-03 · El mismo descuido en los datos se trata distinto según el archivo
**P3 · Bug confirmado · Consistencia del modelo · Validación**

- **Descripción:** si se escribe un identificador suelto donde va una lista (`"questIds": "x"`), el modelo base y el calendario lo aceptan; arcos, grafo y combates lo descartan sin avisar; Ahora da error.
- **Evidencia:** resultado de construir el modelo con ese cambio:

  ```
  arc.questIds        → []                sin aviso
  relation.eventIds   → []                sin aviso
  battle.personIds    → []                sin aviso
  commitment.questIds → ["ashardalon"]    aceptado
  event.npcIds        → ["diomedes"]      aceptado
  ```
- **Reproducción:** en una copia, cambiar `"questIds": ["temple-sarenrae"]` por `"questIds": "temple-sarenrae"` en `arcs.json` y correr el validador: dice OK y el vínculo desaparece.
- **Esperado:** el mismo criterio y un aviso. **Observado:** el vínculo se pierde en silencio. Los datos actuales no tienen este problema.
- **Archivos:** [chronicle-model.js:110](../../js/chronicle-model.js), [chronicle-calendar.js:28](../../js/chronicle-calendar.js), [chronicle-arcs.js:40](../../js/chronicle-arcs.js), [chronicle-battles.js:50](../../js/chronicle-battles.js), [chronicle-graph.js:64](../../js/chronicle-graph.js), [chronicle-now.js:24](../../js/chronicle-now.js)
- **Solución:** un único ayudante en el modelo y una regla común «debe ser una lista».

### ARQ-04 · Ayudantes copiados en cada módulo
**P3 · Mejora · DRY · Módulos de datos**

- **Evidencia:** `arr`/`list` definido en 8 archivos; `str` e `isObj` en 7; `nonEmpty` en 6; `uniq` en 5. La inicial del sello está dos veces, y el orden «protagonistas primero», otras dos.
- **Reproducción:** buscar `const arr =` en `js/`. **Esperado:** una definición. **Observado:** hasta ocho.
- **Archivos:** `js/chronicle-*.js`
- **Solución:** exportarlos desde el modelo, del que ya dependen todos.

### ARQ-05 · Arcos y Combates repiten el mismo armazón
**P3 · Mejora · Reutilización · Secciones nuevas**

- **Evidencia:** buscador, botón de limpiar, conteo, estado vacío y anuncio en [chronicle-arcs-view.js:37](../../js/chronicle-arcs-view.js) y [chronicle-battles-view.js:81](../../js/chronicle-battles-view.js). El campo de búsqueda está escrito 11 veces en el proyecto.
- **Efecto:** ya divergieron. Combates muestra el conteo al filtrar; Arcos, solo al buscar.
- **Reproducción:** filtrar por personaje en `#/arcs` y en `#/battles`. **Esperado:** la misma conducta. **Observado:** distinta.
- **Archivos:** los citados, [index.html](../../index.html)
- **Solución:** tres piezas compartidas en la fachada `ui`: campo de búsqueda, estado sin resultados y fila con estado.

### ARQ-06 · Cuatro maneras de escribir un período
**P3 · Mejora · DRY · Fechas y sesiones**

- **Descripción:** el cálculo de fechas es único, como pide el contrato. Se repiten el acceso (6 lugares) y la redacción (4 lugares).
- **Evidencia:** `arcs-view:114`, `battles-view:32` y `:164`, `calendar-view:294`, `_sessionVm` en `index.html`; hay además cuatro funciones para escribir una lista de sesiones, y la de Arcos es la de FUN-05.
- **Reproducción:** comparar cómo escriben las sesiones un arco y un combate. **Esperado:** igual. **Observado:** distinto.
- **Archivos:** los citados
- **Solución:** `spanText` en el calendario y una sola función de sesiones en la fachada.

### ARQ-07 · Cada función informa los problemas de datos a su manera
**P3 · Mejora · Consistencia · Validación**

- **Evidencia:** Arcos los avisa también en la consola de la página; las otras cuatro, solo en el validador. Los códigos mezclan estilos (`calendar.commitment.noId`, `battles.unknown-event`). `commitmentIds` existe siempre y `arcIds`/`battleIds` solo cuando hay vínculo. Un estado desconocido se normaliza en Combates y se conserva en Arcos.
- **Reproducción:** poner una referencia rota en cada archivo y comparar consola y validador. **Esperado:** una convención. **Observado:** varias.
- **Archivos:** los cinco módulos, `docs/plans/SHARED_ARCHITECTURE.md`
- **Solución:** fijar la convención en el documento y alinear cada módulo cuando se lo toque por otro motivo.

### ARQ-08 · Interfaz pública sin uso
**P3 · Mejora · KISS · Varios módulos**

- **Evidencia:** solo los usan las pruebas `recentBeats` y `arcsOfEvents` (Arcos), `relationsOf`, `edgesAmong` y `graphHref` (Grafo). 9 de los 61 miembros de la fachada `ui` no los usa ninguna vista. Código muerto: `setDoc` ([index.html:3313](../../index.html)) y `bodyOf` (`:2519`). Textos sin uso: `common.clear` y `graph.legend.centre`. La ficha de un compromiso no muestra sus arcos ni combates, aunque el contrato lo prevé.
- **Reproducción:** buscar cada nombre en `js/`, `index.html` y `tools/`. **Esperado:** algún uso. **Observado:** ninguno.
- **Archivos:** los citados
- **Solución:** quitarlo o conectarlo.

### ARQ-09 · Documentos y comentarios desactualizados
**P3 · Mejora · Documentación**

- **Evidencia:**
  - `js/chronicle-graph.js:533`: «decision D10 pending». Se respondió el 23-12-2026.
  - `sw.js:24` y `docs/data-model.md`: los archivos de las funciones estarían vacíos. Hoy tienen 4 arcos, 2 combates y 5 compromisos.
  - `SHARED_ARCHITECTURE.md` y `MASTER_IMPLEMENTATION_PLAN.md`: «awaiting approval», ya implementados.
  - `CLAUDE.md:45`: «pending decisions D1–D11». Falta solo una parte.
- **Reproducción:** abrir esas líneas. **Esperado:** el estado actual. **Observado:** el anterior.
- **Archivos:** los citados
- **Solución:** actualizar y marcar los planes como históricos.

### ARQ-10 · Un número mal escrito en `campaignDayEnd` puede congelar la carga
**P3 · Riesgo potencial · Robustez · Calendario**

- **Descripción:** el índice recorre día por día y el validador solo pide un entero mayor o igual al día inicial.
- **Evidencia:** tiempo para armar el modelo: 100.000 → 0,1 s; 1.000.000 → 0,7 s; 20.000.000 → 13,7 s, y el calendario falla. El validador da una advertencia, no un error.
- **Reproducción:** en una copia, `"campaignDayEnd": 20000000` en un acontecimiento. **Esperado:** error de validación. **Observado:** espera larga.
- **Alcance:** ningún acontecimiento usa ese campo todavía.
- **Archivos:** [chronicle-calendar.js:241](../../js/chronicle-calendar.js), `:573`
- **Solución:** un tope razonable en la validación y en el recorrido.

### ARQ-11 · Dos vistas cambian el estado mientras se dibujan
**P3 · Riesgo potencial · Separación de responsabilidades · Calendario, Grafo**

- **Evidencia:** [chronicle-calendar-view.js:57](../../js/chronicle-calendar-view.js) navega durante el dibujo y [chronicle-graph-view.js:433](../../js/chronicle-graph-view.js) guarda estado. Las dos tienen una condición que evita el bucle.
- **Reproducción:** no se encontró ninguna falla. **Esperado:** dibujar no tiene efectos. **Observado:** los tiene, controlados.
- **Archivos:** los citados
- **Solución:** resolver esos argumentos al cambiar de dirección, no al dibujar.

### ARQ-12 · Restos del trabajo en paralelo en el equipo
**P3 · Mejora · Orden del repositorio**

- **Evidencia:** 9 copias de trabajo en `.claude/worktrees` (448 MB), todas con sus cambios ya integrados en `main`. `.claude/launch.json` tiene un cambio sin guardar en git que apunta a una carpeta temporal de otra sesión; es anterior a esta auditoría y no se tocó.
- **Reproducción:** `git worktree list` y `git diff .claude/launch.json`. **Esperado:** solo lo vigente. **Observado:** lo anterior.
- **Archivos:** `.claude/`
- **Solución:** borrar las copias si ya no te sirven y descartar ese cambio. Es decisión tuya: no se borró nada.

## 5. Medidas

| Medida | Valor |
|---|---|
| `index.html` | 4.470 líneas |
| Módulos en `js/` | 18 archivos, 8.944 líneas |
| Función más larga | `create` del Taller (1.671 líneas); le sigue `build` del modelo (565) |
| Código al inicio aportado por las cinco funciones nuevas | 357 KB sin comprimir, en 25 archivos |
| Clases CSS sin uso en las hojas nuevas | 0 |
| Escuchas globales sin limpieza | 0 |

## 6. Límites

- El Taller se revisó en estado, guardado, borrado y vista previa; no línea por línea.
- `support.js` (generado) y `vendor/` (de terceros) quedaron fuera.
- La plantilla y los estilos de `index.html` se revisaron con búsquedas, no completos.
