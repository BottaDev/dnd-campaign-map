# Informe final de QA — Crónica de Exandria

> Auditoría independiente del 23-12-2026 sobre `main` @ `699ddc5`.
> **Durante la auditoría no se modificó código ni datos.** Este informe describe lo que se encontró ese día. Después se corrigieron FUN-01, FUN-02, REG-01, RES-01, RES-02, A11Y-01 y A11Y-02, y el 24-12-2026, en la rama `integration/refinement-2`, casi todo lo demás. El estado de cada hallazgo está en [PRIORITIZED_FIX_PLAN.md](PRIORITIZED_FIX_PLAN.md) y la validación de esa ronda, en [FINAL_VALIDATION_REPORT.md](FINAL_VALIDATION_REPORT.md).
> El informe de la ronda anterior sigue en [docs/plans/FINAL_QA_REPORT.md](../plans/FINAL_QA_REPORT.md).

## 1. Conclusión

**La aplicación está en buen estado y se puede seguir usando.** No hay ningún bloqueo (P0) ni problema de impacto alto (P1). Las 495 pruebas existentes pasan, y en 311 pantallas recorridas no apareció ni un error ni un enlace muerto.

Hay 79 hallazgos. Los que conviene resolver primero son los que aparecen solos con el uso normal:

1. **Antes de cargar la próxima sesión:** un compromiso registrado como «vencido» desaparece de Ahora (FUN-02), y agregar una sesión válida pone en rojo la suite de pruebas (REG-01).
2. **Pérdida silenciosa:** una falla momentánea del servidor borra favoritos e historial para siempre (FUN-01).
3. **Se ve mal hoy:** en la ficha de un combate, media página queda vacía en tabletas y pantallas grandes (RES-01).
4. **Textos que dicen algo que ya no es cierto,** o que nunca lo fue: siete resúmenes de misiones y cuatro traducciones.

## 2. Hallazgos por severidad y tipo

| | Bug confirmado | Riesgo potencial | Mejora | Total |
|---|---|---|---|---|
| **P0** bloqueante | 0 | 0 | 0 | **0** |
| **P1** impacto alto | 0 | 0 | 0 | **0** |
| **P2** impacto moderado | 19 | 2 | 6 | **27** |
| **P3** menor u opcional | 23 | 9 | 20 | **52** |

- **Bug confirmado:** se reprodujo, o los propios datos se contradicen.
- **Riesgo potencial:** hoy no falla, o hace falta una respuesta del DM para saber si está mal.
- **Mejora:** funciona, pero podría estar mejor.

## 3. Resultado por área

| Área | Resultado | Informe |
|---|---|---|
| Funcional | ✅ Flujos, filtros, búsquedas y estados vacíos correctos. 2 bugs P2 | [FUNCTIONAL_TEST_REPORT.md](FUNCTIONAL_TEST_REPORT.md) |
| Integración | ✅ Los 7 escenarios pasan en computadora y celular | [FUNCTIONAL_TEST_REPORT.md](FUNCTIONAL_TEST_REPORT.md) |
| Integridad de datos | ✅ Vínculos, fechas e identificadores sin errores. ⚠️ Resúmenes desactualizados | [DATA_INTEGRITY_REPORT.md](DATA_INTEGRITY_REPORT.md) |
| Contenido y traducciones | ⚠️ Cobertura completa; 6 bugs P2 de sentido, certeza o idioma | [DATA_INTEGRITY_REPORT.md](DATA_INTEGRITY_REPORT.md) |
| Arquitectura | ✅ Sólida; la deuda es repetición y un componente muy grande | [ARCHITECTURE_REVIEW.md](ARCHITECTURE_REVIEW.md) |
| Diseño adaptable | ✅ 0 desbordes en 5 tamaños. ⚠️ Combates y barra en tableta | [RESPONSIVE_ACCESSIBILITY_REPORT.md](RESPONSIVE_ACCESSIBILITY_REPORT.md) |
| Accesibilidad | ✅ Contraste, nombres y diálogos. ⚠️ Foco en pantalla ancha y en el grafo | [RESPONSIVE_ACCESSIBILITY_REPORT.md](RESPONSIVE_ACCESSIBILITY_REPORT.md) |
| Rendimiento | ✅ Rápida, sin fugas, aguanta ×10. ⚠️ Mapa de 15 MB y primera visita con mala red | [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) |
| Regresión | ✅ 318 unitarias y 177 de navegador | [REGRESSION_TEST_REPORT.md](REGRESSION_TEST_REPORT.md) |

## 4. Qué pasa al agregar una sesión

Se simuló la sesión 18 en una copia. **La página se actualiza sola y bien.** Lo que falla alrededor:

- Si se marcan los compromisos vencidos como sugiere el validador, desaparecen (FUN-02).
- Fallan 5 pruebas unitarias y 15 de navegador, aunque los datos sean válidos (REG-01).
- Nada avisa que un resumen de misión quedó viejo. DAT-02 y DAT-03 son de ese tipo.

## 5. P2 · Bugs confirmados

| Id | Hallazgo |
|---|---|
| [FUN-01](FUNCTIONAL_TEST_REPORT.md) | Una falla momentánea del servidor borra favoritos e historial |
| [FUN-02](FUNCTIONAL_TEST_REPORT.md) | Un compromiso registrado como «vencido» desaparece de Ahora y del calendario |
| [REG-01](REGRESSION_TEST_REPORT.md) | Agregar una sesión válida pone la suite en rojo |
| [RES-01](RESPONSIVE_ACCESSIBILITY_REPORT.md) | En la ficha de un combate, los bandos ocupan solo media página |
| [A11Y-01](RESPONSIVE_ACCESSIBILITY_REPORT.md) | En pantalla ancha, abrir una ficha con teclado no lleva a la ficha |
| [A11Y-02](RESPONSIVE_ACCESSIBILITY_REPORT.md) | En el grafo, tres controles quedan tapados al enfocarlos |
| [DAT-01](DATA_INTEGRITY_REPORT.md) | La misión de la voz le atribuye a la Reina Cuervo la oferta del dios |
| [DAT-02](DATA_INTEGRITY_REPORT.md) | «Los catorce» dice a la vez que Elías está de pie, armado, y que está preso |
| [DAT-03](DATA_INTEGRITY_REPORT.md) | Dos misiones dejan el Barûk-Kazad en Kraghammer y como arma de pacto; ya no es así |
| [DAT-04](DATA_INTEGRITY_REPORT.md) | El arco de Sorfon dice que «vino a Exandria» (solo en inglés) |
| [DAT-05](DATA_INTEGRITY_REPORT.md) | Las misiones y el registro 17 siguen dudando de que la voz sea Torog |
| [DAT-06](DATA_INTEGRITY_REPORT.md) | «Hunted and Watched» afirma que La Toma caza a Mortis; la única fuente es un diablillo que mentía |
| [DAT-07](DATA_INTEGRITY_REPORT.md) | El templo antiguo perdido y el Templo de Sarenrae de Vasselheim son la misma ficha |
| [I18N-01](DATA_INTEGRITY_REPORT.md) | La ventaja de Mortis pasa a ser de Ripley |
| [I18N-02](DATA_INTEGRITY_REPORT.md) | «Primes» traducido como «Primordiales» |
| [I18N-03](DATA_INTEGRITY_REPORT.md) | «La patrona de Ereldra es Ashardalon» |
| [I18N-04](DATA_INTEGRITY_REPORT.md) | «ancient» traducido como «antiguo» |
| [I18N-05](DATA_INTEGRITY_REPORT.md) | «Registrado como “…”» muestra el nombre en inglés |
| [I18N-07](DATA_INTEGRITY_REPORT.md) | El parentesco Cousland, hecho o probabilidad |

## 6. P2 · Riesgos potenciales

| Id | Hallazgo |
|---|---|
| [DAT-08](DATA_INTEGRITY_REPORT.md) | La noche del día 38: Locus está dentro de la capilla donde no puede entrar, y el grupo duerme en dos lugares |
| [DAT-13](DATA_INTEGRITY_REPORT.md) | «Los catorce» da por hecho lo que las relaciones dejan sin confirmar |

## 7. P2 · Mejoras

| Id | Hallazgo |
|---|---|
| [RES-02](RESPONSIVE_ACCESSIBILITY_REPORT.md) | Entre 720 y 1180 px, las secciones se ven solo como íconos |
| [PER-01](PERFORMANCE_REPORT.md) | Abrir el mapa en una computadora baja 15,4 MB |
| [PER-02](PERFORMANCE_REPORT.md) | La primera visita es lenta en un celular con mala red |
| [ARQ-01](ARCHITECTURE_REVIEW.md) | El componente principal concentra demasiado |
| [ARQ-02](ARCHITECTURE_REVIEW.md) | Agregar una función obliga a tocar listas repetidas |
| [I18N-11](DATA_INTEGRITY_REPORT.md) | «(?)» tiene tres significados y ninguno está explicado |

## 8. P3 · Bugs confirmados

| Id | Hallazgo |
|---|---|
| [FUN-03](FUNCTIONAL_TEST_REPORT.md) | «Volver» saltea una ficha cuando se vuelve por un enlace a la ficha anterior |
| [FUN-04](FUNCTIONAL_TEST_REPORT.md) | Se pierde la posición de lectura al pasar de la lista al calendario o al grafo |
| [FUN-05](FUNCTIONAL_TEST_REPORT.md) | Los arcos muestran un rango de sesiones continuo que no es tal |
| [FUN-06](FUNCTIONAL_TEST_REPORT.md) | El Taller no avisa que un acontecimiento está en uso |
| [FUN-07](FUNCTIONAL_TEST_REPORT.md) | Falta un texto de interfaz en Arcos |
| [A11Y-03](RESPONSIVE_ACCESSIBILITY_REPORT.md) | En el teléfono, cerrar la Ayuda abierta desde «Más» pierde el foco |
| [A11Y-04](RESPONSIVE_ACCESSIBILITY_REPORT.md) | La tarjeta de un marcador del mapa se abre sin avisar |
| [A11Y-06](RESPONSIVE_ACCESSIBILITY_REPORT.md) | El nombre accesible no contiene el texto que se ve |
| [ARQ-03](ARCHITECTURE_REVIEW.md) | El mismo descuido en los datos se trata distinto según el archivo |
| [DAT-09](DATA_INTEGRITY_REPORT.md) | Acontecimientos que nombran a alguien sin enlazarlo |
| [DAT-10](DATA_INTEGRITY_REPORT.md) | Relaciones cuyo texto cuenta algo que sus acontecimientos no muestran |
| [DAT-12](DATA_INTEGRITY_REPORT.md) | Sorfon, dormido y escuchando a la vez; y nadie cuenta cómo Ayante volvió a la alfombra |
| [DAT-16](DATA_INTEGRITY_REPORT.md) | La misión de Ashardalon todavía muestra a Ereldra leal |
| [DAT-17](DATA_INTEGRITY_REPORT.md) | «Salenroy» |
| [DAT-22](DATA_INTEGRITY_REPORT.md) | Pines del mapa: otros planos ubicados en Vasselheim, y un mismo lugar en varios puntos |
| [DAT-25](DATA_INTEGRITY_REPORT.md) | La marca «(?)» no sigue una regla |
| [I18N-12](DATA_INTEGRITY_REPORT.md) | Mismo nombre o término con distinta traducción |
| [I18N-13](DATA_INTEGRITY_REPORT.md) | Detalles agregados o cambiados entre idiomas |
| [I18N-14](DATA_INTEGRITY_REPORT.md) | «1 relaciones» en la descripción accesible del grafo |
| [I18N-15](DATA_INTEGRITY_REPORT.md) | Pie de la Crónica con un recorrido fijo |
| [I18N-16](DATA_INTEGRITY_REPORT.md) | El Taller nombra los campos distinto que la página |
| [I18N-19](DATA_INTEGRITY_REPORT.md) | Ortografía, comillas y calcos en español |
| [I18N-20](DATA_INTEGRITY_REPORT.md) | Ortografía inglesa mezclada y «Eternal Light» |

## 9. P3 · Riesgos potenciales

| Id | Hallazgo |
|---|---|
| [ARQ-10](ARCHITECTURE_REVIEW.md) | Un número mal escrito en `campaignDayEnd` puede congelar la carga |
| [ARQ-11](ARCHITECTURE_REVIEW.md) | Dos vistas cambian el estado mientras se dibujan |
| [DAT-11](DATA_INTEGRITY_REPORT.md) | ¿Dónde se crió Sorfon? |
| [DAT-14](DATA_INTEGRITY_REPORT.md) | Que Zerxus gobierna Dis tiene tres grados de certeza |
| [DAT-15](DATA_INTEGRITY_REPORT.md) | Las 24 horas: cuatro exigencias en Compromisos, dos en la misión |
| [DAT-18](DATA_INTEGRITY_REPORT.md) | Un dato de Haftifaflmorhen sin respaldo |
| [DAT-20](DATA_INTEGRITY_REPORT.md) | El libro de Baba Yaga figura cerrado y mueve tres hilos abiertos |
| [DAT-21](DATA_INTEGRITY_REPORT.md) | Diferencias menores entre registros y acontecimientos |
| [DAT-23](DATA_INTEGRITY_REPORT.md) | Nombres que podrían ser la misma persona |

## 10. P3 · Mejoras

| Id | Hallazgo |
|---|---|
| [FUN-08](FUNCTIONAL_TEST_REPORT.md) | La pantalla de error de carga no deja reintentar |
| [RES-03](RESPONSIVE_ACCESSIBILITY_REPORT.md) | Con zoom de 400 %, casi no queda espacio para leer en Personajes y Grafo |
| [RES-04](RESPONSIVE_ACCESSIBILITY_REPORT.md) | Textos muy chicos |
| [A11Y-05](RESPONSIVE_ACCESSIBILITY_REPORT.md) | El título de la pestaña del navegador no cambia |
| [A11Y-07](RESPONSIVE_ACCESSIBILITY_REPORT.md) | Algunos objetivos táctiles son chicos |
| [A11Y-08](RESPONSIVE_ACCESSIBILITY_REPORT.md) | El mapa no tiene título principal, y la Crónica tampoco en el teléfono |
| [A11Y-09](RESPONSIVE_ACCESSIBILITY_REPORT.md) | No hay enlace para saltar al contenido |
| [PER-03](PERFORMANCE_REPORT.md) | La Crónica dibuja todos los acontecimientos a la vez |
| [PER-04](PERFORMANCE_REPORT.md) | Mover el mapa redibuja toda la página |
| [ARQ-04](ARCHITECTURE_REVIEW.md) | Ayudantes copiados en cada módulo |
| [ARQ-05](ARCHITECTURE_REVIEW.md) | Arcos y Combates repiten el mismo armazón |
| [ARQ-06](ARCHITECTURE_REVIEW.md) | Cuatro maneras de escribir un período |
| [ARQ-07](ARCHITECTURE_REVIEW.md) | Cada función informa los problemas de datos a su manera |
| [ARQ-08](ARCHITECTURE_REVIEW.md) | Interfaz pública sin uso |
| [ARQ-09](ARCHITECTURE_REVIEW.md) | Documentos y comentarios desactualizados |
| [ARQ-12](ARCHITECTURE_REVIEW.md) | Restos del trabajo en paralelo en el equipo |
| [DAT-24](DATA_INTEGRITY_REPORT.md) | Compromisos narrados que no están registrados |
| [DAT-26](DATA_INTEGRITY_REPORT.md) | Terminología y detalles del inglés |
| [I18N-17](DATA_INTEGRITY_REPORT.md) | Un mismo concepto de la interfaz con varias palabras |
| [I18N-18](DATA_INTEGRITY_REPORT.md) | Vocabulario de certeza y de dato desconocido |

## 11. Qué no se pudo comprobar

- **Fidelidad a lo que pasó en la mesa:** los documentos y transcripciones originales no están en el repositorio. Se comparó contra los registros de sesión cargados.
- **Sesiones 3–7 y 9:** no tienen registro.
- **Teléfonos, tabletas y lectores de pantalla reales; Firefox y Safari:** todo se probó en Edge, con tamaños emulados.
- **Lighthouse y axe-core:** no están en el proyecto y no se descargó nada. Las medidas de rendimiento y contraste son propias; cada informe explica cómo se tomaron.
- **El sitio publicado:** se midió con un servidor local.

## 12. Estado del repositorio

Lo único agregado es la carpeta `docs/qa/`, con estos ocho informes, sin confirmar en git. El cambio en `.claude/launch.json` ya estaba antes de empezar (ARQ-12).
