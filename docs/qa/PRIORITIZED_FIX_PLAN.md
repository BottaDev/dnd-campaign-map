# Plan de arreglos por prioridad

> Auditoría del 23-12-2026 sobre `main` @ `699ddc5`. **Etapas 1 y 2 hechas el 23-12-2026** (los siete hallazgos, cada uno con su prueba). **Etapas 3, 5 y 6 hechas casi por completo el 24-12-2026** en la rama `integration/refinement-2`, que espera tu revisión; lo que falta está marcado en cada una. La etapa 4 espera tus respuestas.
> Cada texto que cambió, con su prueba: [REFINEMENT_REPORT.md](REFINEMENT_REPORT.md), punto 6.
> Índice general: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md)

El orden sale de tres preguntas: si se pierde algo, si va a pasar con la próxima sesión y si se ve hoy. Podés aprobar por etapa.

**Tamaño:** chico = pocas líneas en uno o dos archivos · mediano = varios archivos con pruebas nuevas · grande = cambio de estructura.
**Riesgo:** qué tan probable es romper otra cosa al arreglarlo.

## Etapa 1 · Antes de cargar la próxima sesión · ✅ Hecha

| Id | Qué se hace | Tamaño | Riesgo | Pruebas |
|---|---|---|---|---|
| FUN-01 | Distinguir «no existe» de «falló» y no borrar favoritos ante una falla | Chico | Bajo | T-01, T-02, T-03 |
| FUN-02 | Mostrar como abiertos los compromisos pendientes y los vencidos | Chico | Bajo | T-04 |
| REG-01 | Congelar los datos de prueba en la sesión 17; sobre los reales, solo reglas que valgan siempre | Mediano | Bajo | T-05 |

REG-01 va antes que los cambios de textos: mientras no esté, una falla de la suite puede ser real o falsa alarma.

## Etapa 2 · Lo que se ve o impide usar · ✅ Hecha

| Id | Qué se hace | Tamaño | Riesgo | Pruebas |
|---|---|---|---|---|
| RES-01 | Cambiar el nombre de clase repetido en Combates | Chico | Bajo | T-11 |
| A11Y-02 | Que la barra fija no tape los controles del grafo | Chico | Bajo | T-13 |
| A11Y-01 | Llevar el foco a la ficha al abrirla con teclado, y devolverlo al cerrar | Mediano | Medio: toca la navegación de todas las secciones | T-12 |
| RES-02 | Nombres de sección visibles en tabletas | Chico | Bajo | Captura a 768 px |

## Etapa 3 · Textos que se corrigen con lo ya registrado · ✅ Hecha, espera tu visto bueno

No necesitaban respuestas nuevas, pero sí tu visto bueno a la redacción. De DAT-05 queda una parte abierta: el registro de la sesión 17 todavía dice «Torog (?)», como lo escribiste, hasta que decidas.

| Id | Qué se corrige | Archivos |
|---|---|---|
| DAT-01 | Quién le ofreció el trato a Mortis | Misiones, traducción |
| DAT-02, DAT-03, DAT-16 | Estados viejos en presente: Elías, el hacha, la lealtad de Ereldra | Misiones, traducción |
| DAT-04 | «came to Exandria» | Arcos (inglés) |
| DAT-05 | Torog sin duda en las misiones, desde `s17_11` | Misiones, traducción |
| DAT-06 | «el diablillo dijo que cazan a Mortis» | Misiones, traducción |
| I18N-01 a I18N-04 | Las cuatro traducciones que cambian el sentido | Traducción |
| I18N-05 | «Registrado como» en el idioma de la página | Modelo, `index.html` (T-18) |

Tamaño total: mediano. Riesgo: bajo.

**Para que no vuelva a pasar:** ya está en el procedimiento de [docs/development.md](../development.md) el paso «releer completo el resumen de cada misión que se toque».

## Etapa 4 · Esperan una respuesta del DM

DAT-07, DAT-08, DAT-13, I18N-07, DAT-11, DAT-12, DAT-14, DAT-17, DAT-18, DAT-20, DAT-21, DAT-22 y DAT-23. Las 13 preguntas están juntas en [DATA_INTEGRITY_REPORT.md](DATA_INTEGRITY_REPORT.md), punto 8. No conviene corregirlos por deducción.

Mientras tanto se quitó la certeza donde los registros no la dan: el parentesco Cousland es «probable» en todas partes (I18N-07), y Elías y Eskeliga son «probablemente» de los catorce (DAT-13).

## Etapa 5 · Bugs menores · ✅ Hecha, salvo tres detalles

Quedan abiertos:

- **«(?)» (DAT-25, I18N-11):** falta decidir una regla única y explicarla en el glosario. ¿Marca un nombre escrito de oído, un hecho dudoso, o los dos?
- **«Derechos» o «ritos» de peregrino, y «todo el tiempo» en una cita (I18N-13):** solo vos sabés qué se dijo en la mesa.
- **«Crió» y «crio» (I18N-19):** conviven las dos grafías; ninguna confunde.

| Grupo | Ids | Tamaño |
|---|---|---|
| Navegación | FUN-03, FUN-04 | Mediano. Riesgo medio: conviene hacerlos juntos y con T-06 y T-07 |
| Textos de interfaz | FUN-05, FUN-07, I18N-14, I18N-15, I18N-16 | Chico |
| Accesibilidad | A11Y-03, A11Y-04, A11Y-06 | Chico |
| Taller y validación | FUN-06, ARQ-03 | Mediano |
| Vínculos de datos | DAT-09, DAT-10 | Chico |
| Unificar términos | DAT-25, I18N-11, I18N-12, I18N-13, I18N-19, I18N-20 | Mediano. Primero hay que elegir las palabras |

## Etapa 6 · Mejoras

**Hechas:** ARQ-10, A11Y-05, A11Y-07, A11Y-08, A11Y-09, RES-03, RES-04, FUN-08, DAT-15, DAT-24 (dos compromisos, esperan tu aprobación) y casi todo ARQ-09. **En parte:** I18N-17 (siguen conviviendo «recorrido» y «tutorial», y «ficha» y «entrada»), I18N-18 (el grafo dice «sospechada» en su leyenda y su filtro, y «sin confirmar» en lo demás) y DAT-26 (en inglés, la Reina Cuervo es *patron* en los primeros registros y *matron* después). **Sin hacer, con su motivo** en [REFINEMENT_REPORT.md](REFINEMENT_REPORT.md), punto 8: PER-01 a 04, ARQ-01, 02, 04 a 08 y 11. **Decisión tuya:** borrar las copias de trabajo viejas (ARQ-12).

| Id | Qué se gana | Tamaño | Recomendación original |
|---|---|---|---|
| PER-01 | Abrir el mapa sin bajar 15 MB | Mediano | Hacerlo: es la mejora que más se nota |
| PER-02 | Primera visita más rápida en el celular | Chico | Hacerlo y volver a medir |
| ARQ-10 | Que un error de tipeo no congele la carga | Chico | Hacerlo antes de usar `campaignDayEnd` |
| A11Y-05, A11Y-07, A11Y-08, A11Y-09 | Título de pestaña, objetivos táctiles, títulos, salto al contenido | Chico | Hacerlas juntas |
| RES-03, RES-04, FUN-08 | Zoom alto, textos chicos, botón «Reintentar» | Chico | Cuando se toque esa parte |
| ARQ-02 | Agregar una función sin repetir listas | Mediano | Antes de la próxima función nueva |
| ARQ-09, ARQ-08, ARQ-12 | Documentos al día, menos código sin uso, orden | Chico | Cuando quieras |
| ARQ-04, ARQ-05, ARQ-06, ARQ-07, ARQ-11 | Menos repetición | Mediano | De a poco, al tocar cada módulo |
| ARQ-01 | Un componente principal más chico | Grande | De a partes. No justifica frenar lo demás |
| PER-03, PER-04 | Margen para una campaña muy larga | Mediano | No hacer ahora: hoy no se nota |
| DAT-15, DAT-24, DAT-26, I18N-17, I18N-18 | Contenido más parejo | Chico | A criterio del DM |

## Cómo se verifica cada etapa

1. La prueba propuesta se escribe primero y tiene que fallar.
2. Se corrige y pasa.
3. Se corren las 318 unitarias y las 177 de navegador.
4. En las etapas 1 y 3, además, se repite la simulación de la sesión 18.
