Actuá como Senior Software Engineer especializado en aplicaciones web y sistemas de registro de campañas de juegos de rol.

## Objetivo

Implementar una nueva sección llamada Combates (Battle Log en inglés) dentro de Crónica de Exandria.

Su propósito es registrar y explorar los enfrentamientos que ocurrieron durante la campaña, permitiendo consultar su contexto, participantes, desarrollo, resultado y consecuencias narrativas.

No se busca implementar un simulador de combate ni un gestor de encuentros en tiempo real.

## Análisis previo

Analizá especialmente:

- Los acontecimientos actualmente clasificados como combates.
- La estructura de personajes, criaturas y facciones.
- El modelo de sesiones y fechas narrativas.
- Las referencias entre acontecimientos, misiones y lugares.
- La existencia de combates distribuidos en múltiples acontecimientos y sesiones.

Un acontecimiento de tipo combate no necesariamente representa un combate completo. Varios acontecimientos consecutivos o relacionados pueden formar parte del mismo enfrentamiento.

## Requerimientos funcionales

### Listado de combates

- Mostrar todos los enfrentamientos registrados.
- Permitir buscar por nombre, participante, ubicación y descripción.
- Filtrar por sesión, personaje, resultado y ubicación.
- Permitir ordenar cronológicamente en ambas direcciones.
- Mostrar información resumida de cada enfrentamiento.
- Diferenciar combates finalizados de aquellos que permanecen en curso.

### Detalle de combate

Cada combate debe admitir:

- Identificador único.
- Título.
- Resumen.
- Contexto y motivo del enfrentamiento.
- Fecha narrativa o intervalo de fechas.
- Sesiones relacionadas.
- Ubicación o ubicaciones.
- Participantes organizados por bandos.
- Acontecimientos que forman parte del enfrentamiento.
- Resultado.
- Consecuencias narrativas.
- Recompensas obtenidas, cuando estén documentadas.
- Misiones y arcos narrativos relacionados, si están disponibles.

### Participantes

- Asociar participantes mediante referencias a personajes, criaturas o facciones existentes.
- Permitir múltiples bandos, incluyendo terceros neutrales.
- Diferenciar participación confirmada, indirecta o desconocida.
- Admitir incorporación, retirada o cambio de bando durante el combate.
- Registrar resultados individuales cuando exista evidencia: sobrevivió, derrotado, fallecido, capturado, escapó o desconocido.

No utilizar un simple atributo aliado/enemigo permanente para representar relaciones que únicamente aplican a un enfrentamiento específico.

### Desarrollo del combate

Mostrar una secuencia cronológica de los acontecimientos relevantes, incluyendo:

- Inicio del enfrentamiento.
- Incorporación de participantes.
- Acciones destacadas.
- Cambios importantes en la situación.
- Revelaciones.
- Desenlace.

Asociar cada momento con su acontecimiento original. No reconstruir turnos, tiradas ni acciones que no estén registrados.

### Resultado

Admitir diferentes resultados:

- Victoria.
- Derrota.
- Retirada.
- Interrupción.
- Resultado inconcluso.
- Resultado ambiguo.

El resultado debe representar lo ocurrido desde una perspectiva claramente identificada, sin asumir que todos los enfrentamientos terminan con la eliminación de los enemigos.

### Integración bidireccional

- Incorporar un historial de combates en las fichas de personajes.
- Mostrar el combate relacionado desde sus acontecimientos.
- Mostrar enfrentamientos asociados desde sesiones y lugares.
- Integrar la sección con el buscador global.
- Permitir navegar hacia cualquier entidad relacionada.
- Integrar con el calendario y los arcos narrativos si ya están implementados.

## Contenido inicial

Analizá las fuentes existentes para identificar los enfrentamientos que puedan registrarse.

Como caso de referencia, evaluá el enfrentamiento contra Elías, Eskeliga y Hungar durante las sesiones 14 y 15, determinando sus límites y acontecimientos asociados a partir de la información real disponible.

No asumir automáticamente que todos los acontecimientos consecutivos de combate pertenecen al mismo enfrentamiento.

## Fuera de alcance

No implementar:

- Initiative Tracker.
- Gestión de HP.
- Simulación de combate.
- Tiradas de dados.
- Gestión de turnos.
- Estadísticas de daño o DPS.
- Bestiario independiente.
- Sistema independiente de hazañas o logros.
- Integraciones con plataformas VTT.

## UX/UI

- Mantener la identidad visual actual.
- Priorizar diseño mobile-first.
- Mostrar los bandos y participantes de forma fácilmente identificable.
- Distinguir visualmente el resultado y los momentos importantes.
- Evitar fichas excesivamente extensas.
- Reutilizar componentes existentes para personajes, acontecimientos y navegación.
- Implementar estados vacíos y manejo de información desconocida.

## Restricciones técnicas

- No introducir un backend obligatorio.
- Mantener una única fuente de verdad para los acontecimientos.
- Evitar duplicación de información.
- Respetar principios SOLID y separación de responsabilidades.
- Mantener compatibilidad con el sistema de rutas existente.
- Mantener soporte para español e inglés.

## Criterios de aceptación

- Un combate puede contener múltiples acontecimientos y sesiones.
- Sus participantes están vinculados a las entidades existentes.
- Los resultados generales e individuales se representan correctamente.
- El usuario puede navegar desde un personaje hacia sus combates y viceversa.
- Los filtros y el buscador funcionan correctamente.
- No se introduce información narrativa inventada.
- Los enfrentamientos incompletos pueden representarse sin inconsistencias.
- No se producen regresiones en las funcionalidades actuales.

## Metodología de trabajo

Antes de implementar:

1. Analizá el repositorio y el contenido narrativo disponible.
2. Identificá los posibles combates iniciales.
3. Proponé el modelo de datos y sus relaciones.
4. Identificá los componentes reutilizables.
5. Diseñá la navegación y las vistas necesarias.
6. Elaborá un plan incremental de implementación.
7. Definí tests funcionales y casos límite.
8. Documentá el resultado en un archivo Markdown.

Esperá mi aprobación antes de modificar el código.