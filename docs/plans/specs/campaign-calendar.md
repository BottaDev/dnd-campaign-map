Actuá como Senior Software Engineer especializado en aplicaciones web, arquitectura de software y UX/UI.

## Objetivo

Implementar un calendario interactivo en Crónica de Exandria que permita visualizar y consultar el tiempo transcurrido dentro del universo narrativo de la campaña.

El calendario debe integrarse con la cronología existente y no convertirse en una herramienta de planificación de sesiones del mundo real.

## Análisis previo

Antes de implementar, analizá:

- La arquitectura del proyecto.
- El modelo de datos de sesiones y acontecimientos.
- La representación actual de las fechas narrativas.
- Los sistemas de filtrado, navegación y localización.
- Los componentes reutilizables.
- La posibilidad de incorporar fechas límite y compromisos narrativos.

## Requerimientos funcionales

### Calendario narrativo

- Utilizar el calendario de Exandria, respetando las convenciones temporales establecidas en la campaña.
- Permitir navegar entre días, meses y años.
- Identificar la fecha actual de la campaña.
- Destacar los días que contienen acontecimientos.
- Mostrar la cantidad de acontecimientos asociados a cada fecha.
- Permitir seleccionar una fecha y consultar sus acontecimientos.
- Navegar desde un acontecimiento hacia su detalle existente.
- Proporcionar una navegación rápida hacia la fecha actual.
- Diferenciar explícitamente la fecha narrativa de la fecha real de una sesión.

### Seguimiento temporal

- Registrar la duración de viajes cuando esté documentada.
- Representar acontecimientos que abarcan varios días.
- Admitir fechas exactas, aproximadas y desconocidas.
- No inventar fechas ni deducir precisiones temporales que las fuentes no permitan establecer.
- Gestionar los casos en los que varias sesiones transcurren durante el mismo día narrativo.

### Plazos y compromisos

- Permitir registrar compromisos con fechas límite dentro de la campaña.
- Asociar cada compromiso con personajes, misiones y acontecimientos.
- Representar estados como pendiente, cumplido, vencido o cancelado.
- Calcular el tiempo restante únicamente a partir del tiempo narrativo conocido.
- Mostrar información aproximada cuando no se pueda calcular un plazo exacto.

### Integración

Incorporar el calendario como una vista adicional dentro de Crónica, conservando las vistas actuales por día y sesión.

Reutilizar los datos existentes sin duplicar acontecimientos ni crear fuentes de información paralelas.

## Requerimientos de UX/UI

- Mantener la identidad visual actual del proyecto.
- Priorizar una experiencia mobile-first.
- Proporcionar una vista mensual y una vista de agenda adaptable a pantallas pequeñas.
- Utilizar indicadores visuales para acontecimientos y plazos.
- Mantener accesibles las funcionalidades mediante teclado.
- Implementar estados vacíos y manejo de fechas desconocidas.

## Restricciones técnicas

- No introducir un backend obligatorio.
- No incorporar dependencias innecesarias.
- Mantener compatibilidad con la arquitectura y el stack existente.
- Respetar principios SOLID, separación de responsabilidades y mantenibilidad.
- Mantener soporte para español e inglés.
- No romper las rutas ni funcionalidades actuales.

## Criterios de aceptación

- Todos los acontecimientos con fecha conocida aparecen correctamente.
- Seleccionar una fecha muestra únicamente los acontecimientos correspondientes.
- Las fechas narrativas no se confunden con fechas reales.
- Los acontecimientos de varios días se representan correctamente.
- Los plazos dependen del tiempo narrativo, no del reloj del dispositivo.
- El calendario es funcional en desktop y mobile.
- No existen regresiones en las vistas actuales de Crónica.

## Metodología de trabajo

Antes de modificar cualquier archivo:

1. Analizá el proyecto y sus datos actuales.
2. Identificá las limitaciones existentes.
3. Proponé el modelo de datos.
4. Elaborá un plan de implementación dividido en pasos pequeños y verificables.
5. Identificá los archivos que deberían crearse o modificarse.
6. Definí los tests y criterios de validación.
7. Documentá el plan en un archivo Markdown.

Esperá mi aprobación antes de comenzar la implementación.