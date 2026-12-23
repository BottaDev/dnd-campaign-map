Actuá como Senior Frontend Engineer especializado en grafos interactivos, visualización de datos y UX/UI.

## Objetivo

Refinar el grafo de relaciones existente en Crónica de Exandria, mejorando su utilidad narrativa, precisión, legibilidad y experiencia de navegación.

No reemplazar la implementación actual sin una justificación técnica.

## Problemas observados

Durante una revisión de la aplicación publicada se detectó que:

- Las 11 relaciones visibles en el grafo centrado en Sorfon aparecen como «Sin clasificar».
- Relaciones familiares, religiosas y personales utilizan una representación visual similar.
- Las conexiones no explican suficientemente su significado a primera vista.
- Sarenrae no aparece entre las conexiones directas de Sorfon, a pesar de los acontecimientos registrados.
- La navegación mediante un personaje central funciona, pero puede resultar limitada conforme crezca la cantidad de entidades.

Verificá estos hallazgos contra la implementación actual antes de corregirlos.

## 1. Clasificación semántica

Definí un sistema extensible de clasificación de relaciones.

Considerá las siguientes categorías:

- Familiares.
- Amistades.
- Alianzas.
- Rivalidades.
- Enemistades.
- Pactos.
- Mentoría.
- Devoción religiosa.
- Patronazgo.
- Protección.
- Relaciones románticas.
- Pertenencia a facciones.
- Vínculos mágicos.
- Relaciones desconocidas.

Reutilizá las clasificaciones existentes si ya fueron definidas.

No clasifiques automáticamente una relación basándote únicamente en la coincidencia de dos personajes dentro de un acontecimiento.

## 2. Auditoría de los datos existentes

Revisá todas las relaciones registradas en la campaña.

Clasificá aquellas cuya naturaleza pueda determinarse mediante evidencia narrativa.

Como ejemplos, verificá:

- Sorfon y Elira: relación familiar.
- Sorfon y Dargan: padre adoptivo.
- Sorfon y Ayante: pacto y alianza.
- Sorfon y Pelor: devoción.
- Sorfon y Sarenrae: vínculo divino.
- Sorfon y Aldis: vínculo mágico.
- Mortis y la Reina Cuervo: patronazgo y relación personal.
- Ereldra y Ashardalon: patronazgo.
- Ereldra y Mortis: evolución de una relación entre compañeros.

No incorporar relaciones o interpretaciones que no puedan fundamentarse en el contenido existente.

## 3. Dirección y certeza

Diferenciá:

- Relaciones recíprocas.
- Relaciones direccionales.
- Relaciones confirmadas.
- Relaciones sospechadas.
- Relaciones cuya naturaleza permanece desconocida.

Por ejemplo, una relación de padre a hijo no debe representarse semánticamente como si ambas entidades tuvieran exactamente el mismo rol.

Permití múltiples relaciones entre dos entidades cuando exista una justificación narrativa.

## 4. Evolución de las relaciones

Permitir representar cambios narrativos relevantes:

- Inicio de una relación.
- Ruptura.
- Cambio de naturaleza.
- Alianza temporal.
- Traición confirmada.
- Reconciliación.

Cada cambio debe vincularse con su acontecimiento o sesión de origen.

Si la implementación histórica resulta demasiado compleja, proponé una solución incremental que permita registrar esos cambios sin introducir un sistema innecesariamente complejo.

## 5. Representación visual

Mejorá las conexiones mediante:

- Colores según categoría.
- Líneas continuas y discontinuas según certeza.
- Indicadores de dirección cuando corresponda.
- Etiquetas legibles.
- Tooltips o paneles de detalle.
- Resaltado de conexiones al seleccionar un nodo.

Evitá depender exclusivamente del color para transmitir información.

Las etiquetas deben poder consultarse mediante interacción táctil y teclado, sin depender únicamente del hover.

No saturar el grafo con todas las etiquetas simultáneamente cuando esto perjudique la legibilidad.

## 6. Interacción y navegación

Refiná:

- Selección del personaje central.
- Expansión y contracción de relaciones.
- Zoom y desplazamiento.
- Ajuste automático a la vista.
- Filtros por entidad, relación, certeza y facción.
- Navegación hacia fichas y acontecimientos.
- Conservación del contexto al volver desde una ficha.

Evaluá incorporar un modo de pantalla completa.

Mantené la representación textual alternativa y verificá que sea coherente con el contenido del grafo.

## 7. Rendimiento y accesibilidad

- Evitá recalcular el layout innecesariamente.
- Verificá el comportamiento con una cantidad creciente de nodos.
- Garantizá controles táctiles adecuados.
- Verificá navegación mediante teclado.
- Evitá superposiciones de etiquetas y nodos.
- Mantené los tiempos de respuesta actuales.

## Criterios de aceptación

- Las relaciones conocidas están correctamente clasificadas.
- Las relaciones sin evidencia suficiente permanecen identificadas como desconocidas.
- Las relaciones direccionales se representan correctamente.
- Los filtros corresponden con los datos realmente disponibles.
- Las relaciones importantes documentadas aparecen en el grafo.
- Se puede consultar el origen narrativo de una relación cuando está registrado.
- El listado textual y el grafo representan información consistente.
- La visualización funciona correctamente en desktop y mobile.

Antes de implementar, presentá un análisis y un plan al Technical Lead.