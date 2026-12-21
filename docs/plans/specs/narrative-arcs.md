Actuá como Senior Software Engineer y diseñador de sistemas de información narrativa.

## Objetivo

Implementar una nueva sección llamada Arcos narrativos, que permita explorar las grandes historias de la campaña independientemente del orden cronológico de las sesiones y de las misiones existentes.

Los arcos narrativos deben representar historias que evolucionan a través de múltiples acontecimientos, personajes, lugares, sesiones y misiones.

## Diferenciación conceptual

Un arco narrativo no es una misión.

Una misión representa un objetivo o conflicto que requiere resolución. Un arco narrativo representa la evolución de una historia a lo largo de la campaña y puede contener múltiples misiones, revelaciones, conflictos y decisiones.

Ejemplos potenciales basados en la campaña:

- El origen de Sorfon.
- Los catorce brujos de Ashardalon.
- El pasado de Mortis.
- La redención de Locus.
- La aristeia de Ayante.

Validá estos ejemplos contra el contenido existente antes de incorporarlos.

## Requerimientos funcionales

### Listado de arcos

- Mostrar los arcos narrativos registrados.
- Incorporar un buscador.
- Permitir filtrar por personaje, estado y tipo de arco.
- Diferenciar arcos individuales, grupales y relacionados con el mundo.
- Ordenarlos por última actualización o inicio cronológico.

### Detalle del arco

Cada arco debe poder incluir:

- Identificador único.
- Título.
- Resumen narrativo.
- Estado: activo, resuelto, suspendido o abandonado.
- Personajes protagonistas.
- Otros personajes involucrados.
- Misiones relacionadas.
- Lugares relacionados.
- Acontecimientos asociados.
- Primera y última aparición.
- Resolución, cuando corresponda.

### Evolución narrativa

- Representar los acontecimientos relevantes en orden narrativo.
- Diferenciar revelaciones, conflictos, decisiones y puntos de inflexión.
- Mostrar la situación del arco al finalizar el último acontecimiento registrado.
- Identificar asuntos que permanecen sin resolver.
- Permitir que un acontecimiento pertenezca a múltiples arcos.
- Admitir arcos secundarios o relacionados sin crear referencias circulares problemáticas.

### Integración bidireccional

- Mostrar los arcos relevantes desde las fichas de personajes.
- Mostrar los arcos asociados desde acontecimientos y misiones.
- Permitir navegar entre entidades utilizando el sistema de navegación existente.
- Incorporar los arcos al buscador global.
- Garantizar enlaces directos hacia cada arco.

## Integridad narrativa

- No inventar información, acontecimientos ni conexiones.
- Diferenciar hechos confirmados de hipótesis.
- No confundir protagonismo con simple participación.
- No asignar porcentajes de progreso artificiales.
- Mantener trazabilidad hacia los acontecimientos y sesiones originales.

## UX/UI

- Mantener el estilo visual de Crónica de Exandria.
- Diseñar una vista de listado y una vista de detalle.
- Priorizar la evolución de la historia por encima de la cantidad de información.
- Utilizar una jerarquía visual clara.
- Garantizar una experiencia mobile-first.
- Evitar duplicar innecesariamente los textos completos de otras entidades.

## Restricciones técnicas

- Reutilizar el modelo de entidades y los componentes existentes.
- No duplicar datos que puedan resolverse mediante referencias.
- Mantener una única fuente de verdad.
- Respetar principios SOLID y separación de responsabilidades.
- Mantener soporte bilingüe.
- No introducir un backend obligatorio.

## Criterios de aceptación

- Un arco puede contener acontecimientos de diferentes sesiones.
- Un acontecimiento puede pertenecer a más de un arco.
- Las referencias son consistentes y navegables en ambas direcciones.
- Los filtros y el buscador funcionan correctamente.
- El estado del arco es independiente del estado de sus misiones.
- Los datos narrativos provienen de fuentes existentes.
- Las funcionalidades actuales continúan funcionando.

## Metodología de trabajo

Antes de implementar:

1. Analizá la arquitectura y el modelo narrativo actual.
2. Identificá posibles solapamientos con las misiones.
3. Proponé un modelo de datos y relaciones entre entidades.
4. Proponé la estructura de navegación y los componentes visuales.
5. Elaborá un plan incremental.
6. Definí los tests necesarios.
7. Documentá todo en un archivo Markdown.

No modifiques el código hasta que apruebe el plan.