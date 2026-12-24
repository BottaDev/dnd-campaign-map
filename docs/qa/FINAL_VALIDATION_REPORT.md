# Validación final — segunda ronda de refinamiento

> 24-12-2026. Rama `integration/refinement-2`, sobre `main` @ `1f555b0`. **Nada se subió, publicó ni pasó a `main`.**
> Qué cambió: [REFINEMENT_REPORT.md](REFINEMENT_REPORT.md) · Auditorías: [funcional](QA_FUNCTIONAL_REPORT.md) y [contenido y experiencia](QA_CONTENT_UX_REPORT.md)

## 1. Resumen

**Lista para tu revisión.** Las cinco funcionalidades están refinadas e integradas, y dos auditorías independientes las revisaron tres veces.

- **563 pruebas, todas aprobadas,** y ningún P0 ni P1 en toda la ronda.
- **Los cinco P2 que aparecieron están corregidos** y verificados por quien los encontró. Dos eran regresiones de esta misma ronda.
- **Quedan dos P3 abiertos y un resto menor de un P2 ya corregido.** Ninguno impide usar la página.
- **Antes de publicar hace falta tu lectura:** hay dos arcos, dos compromisos y varios textos nuevos o corregidos que nadie más puede aprobar.

## 2. Estado por funcionalidad

| Funcionalidad | Estado | Lo que falta |
|---|---|---|
| Ahora | Lista | — |
| Grafo de relaciones | Lista | — |
| Calendario y compromisos | Lista | Aprobar dos compromisos nuevos |
| Arcos narrativos | Lista | Aprobar dos arcos nuevos y las notas de los momentos |
| Combates | Lista | Decidir si se suma algún enfrentamiento menor |
| Taller, buscador, mapa, recorridos, uso sin conexión | Sin cambios de concepto, revisados | — |

## 3. Compilación, lint y pruebas

El proyecto **no tiene paso de compilación, lint ni verificación de tipos**: es un sitio estático. Lo que cumple ese papel es el validador de datos y las pruebas.

Última corrida completa, sobre `31eed26`, que es el código final:

| Suite | Ejecutadas | Aprobadas | Fallidas |
|---|---|---|---|
| Validador de datos | 1 | 1, sin advertencias | 0 |
| Unitarias | 346 | 346 | 0 |
| Navegador · general | 99 | 99 | 0 |
| Navegador · calendario | 26 | 26 | 0 |
| Navegador · grafo | 24 | 24 | 0 |
| Navegador · combates | 22 | 22 | 0 |
| Navegador · Taller y editor del mapa | 19 | 19 | 0 |
| Navegador · arcos | 15 | 15 | 0 |
| Navegador · Ahora | 12 | 12 | 0 |
| **Total de pruebas** | **563** | **563** | **0** |

En `main`, antes de empezar, eran 324 unitarias y 185 de navegador.

**Dos pruebas fallaron en corridas anteriores a esa.** Ninguna por un error de la página:

- **«Una página corta», en Ahora.** Medía antes de que llegaran las tipografías, que vienen de internet. Causa comprobada: con las letras demoradas a propósito fallaba siempre, y ahora espera y pasa.
- **«Cerrar la página con un marcador sin confirmar», en el Taller.** El navegador preguntó lo que debía, y después se cortó al cerrar la prueba: 3 veces en unas 100 corridas. Se ordenó el cierre y no volvió a pasar, pero **la causa no quedó demostrada**. Podría repetirse.

## 4. Defectos

Encontrados por las dos auditorías, sin contar dos veces los que vieron ambas:

| Severidad | Encontrados | Corregidos | Abiertos | Se dejan por decisión |
|---|---|---|---|---|
| P0 | 0 | — | 0 | — |
| P1 | 0 | — | 0 | — |
| P2 | 5 | 5 | 0 | 0 |
| P3 | 23 | 19 | 2 | 2 |

Un P3 (FQ-11) se corrigió al final: lo comprobó el responsable técnico, sin otra vuelta de QA.

**Abiertos (P3):**

- En un teléfono de 320 px, algunas palabras del grafo quedan más cerca de la línea de otro vínculo, y una tapa una punta de flecha.
- «Servicio de Miembro desconocido de Vox Machina…» suena raro: es un nombre propio tal como está registrado.
- De un P2 ya corregido queda un resto: tres enlaces «Sesión N» ofrecen menos de 44 px al dedo.

**Por decisión:** dos títulos principales cuando hay una lista y una ficha abiertas a la vez, y dos vínculos que citan un acontecimiento donde a uno de los dos se lo alude sin nombrarlo.

## 5. Pendientes

**Esperan tu respuesta.** Las preguntas de [REFINEMENT_REPORT.md](REFINEMENT_REPORT.md), punto 9. Mientras tanto la página dice que el dato no consta, o lo marca como sin confirmar.

**Quedaron afuera, con su motivo.** Punto 8 del mismo informe. El que más se nota es el mapa: al acercarlo baja una imagen de 15 MB.

**Para probar a mano.** Un teléfono real, un lector de pantalla, Firefox y Safari. Nadie los probó en esta ronda.

## 6. Riesgos

| Riesgo | Qué tan probable | Qué lo cubre |
|---|---|---|
| Alguien con la página ya instalada ve la versión anterior la primera vez | Baja | Primero se busca en la red; la copia guardada solo se usa sin conexión. No se probó el paso de una versión a otra |
| Un texto nuevo no es como lo recordás | Media | Cada uno cita su registro: punto 6 del informe de refinamiento |
| La próxima sesión desordena alguna pantalla | Baja | Se probó con una sesión 18 inventada sobre una copia |
| Un gesto o un teclado de teléfono se comporta distinto que en la emulación | Media | Hace falta un teléfono real |

## 7. Lista de comprobación

- [x] Los cinco especialistas terminaron y sus ramas están integradas
- [x] Dos auditorías independientes, con verificación posterior de los arreglos
- [x] Ningún P0 ni P1 abierto
- [x] Pruebas existentes y nuevas en verde
- [x] Sin regresiones conocidas
- [x] Español e inglés con las mismas claves; 356 páginas recorridas en cada uno, sin enlaces muertos
- [x] Teléfono verificado a 320, 375, 390 y 412 px, en emulación
- [x] Consistencia narrativa auditada contra los registros
- [x] Modo oscuro, uso sin conexión y rutas de GitHub Pages intactos
- [x] El responsable técnico revisó el diff completo
- [x] Sin dependencias nuevas, sin servidor y sin nada publicado
- [ ] Tu aprobación de los textos (punto 6 del informe de refinamiento)
- [ ] Una prueba con un teléfono real

## 8. Veredicto

**Técnicamente está lista para producción.** Lo que falta es tuyo: leer los textos nuevos y decidir si pasa a `main`. Conviene probarla antes unos minutos con tu teléfono, que es lo único que esta ronda no pudo reemplazar.
