Actuá como Senior Software Engineer, Product Designer y especialista en UX/UI para aplicaciones web.

## Objetivo

Implementar una nueva sección denominada Ahora (Now en inglés), que funcione como dashboard principal de Crónica de Exandria.

Su propósito es permitir que cualquier jugador o el DM comprenda rápidamente el estado actual de la campaña antes de comenzar una sesión.

Debe responder principalmente a las siguientes preguntas:

- ¿En qué momento de la historia estamos?
- ¿Dónde se encuentra el grupo?
- ¿Qué está ocurriendo actualmente?
- ¿Qué objetivos siguen pendientes?
- ¿Qué situaciones requieren atención?
- ¿Qué deberíamos recordar antes de continuar?

## Diferenciación respecto al recap existente

La aplicación ya cuenta con un sistema de recap de sesiones.

No se debe reemplazar ni duplicar esa funcionalidad.

El recap resume lo sucedido durante una sesión determinada. El dashboard debe representar el estado acumulado y vigente de toda la campaña, independientemente de cuándo se originó cada situación.

## Análisis previo

Analizá:

- El modelo de sesiones y acontecimientos.
- El sistema de recap existente.
- Los estados de las misiones.
- Las ubicaciones vinculadas a los personajes.
- Las relaciones entre entidades.
- El calendario, los plazos, los arcos narrativos y el Battle Log, si ya fueron implementados.

Determiná qué información puede obtenerse automáticamente y qué información requiere datos estructurados adicionales.

No utilizar inferencias narrativas no verificadas para establecer estados actuales.

## Requerimientos funcionales

### Contexto actual

Mostrar:

- Fecha narrativa actual.
- Última sesión registrada.
- Última ubicación conocida del grupo.
- Ubicaciones individuales cuando el grupo esté separado y exista información suficiente.
- Resumen breve de la situación actual.

Diferenciar la ubicación confirmada de la última ubicación conocida.

### Estado de los protagonistas

Mostrar a los integrantes de Bund Der Vier junto con información relevante para la narrativa:

- Situación actual.
- Ubicación conocida.
- Objetivos personales activos.
- Acontecimientos recientes importantes.
- Arcos narrativos relacionados.

No incorporar estadísticas mecánicas de D&D como HP, spell slots o recursos de combate.

### Objetivos y misiones

- Mostrar misiones activas.
- Destacar aquellas que requieren atención inmediata.
- Mostrar compromisos pendientes.
- Identificar el próximo paso cuando esté documentado.
- Permitir navegar hacia sus detalles.
- Mostrar la última actualización de cada misión.
- Diferenciar prioridades confirmadas de prioridades no establecidas.

No inventar prioridades ni próximos objetivos.

### Plazos narrativos

Si el calendario ya fue implementado:

- Mostrar los compromisos temporales activos.
- Destacar plazos próximos a vencer.
- Mostrar compromisos vencidos sin resolver.
- Calcular el tiempo restante según el tiempo narrativo conocido.
- Navegar hacia el detalle del plazo y sus fuentes.

### Arcos narrativos

Si la funcionalidad ya está disponible:

- Mostrar arcos activos.
- Mostrar su última actualización.
- Destacar nuevas revelaciones y puntos de inflexión.
- Identificar las historias que permanecen abiertas.
- Navegar hacia el detalle de cada arco.

### Combates

Si el Battle Log ya está disponible:

- Mostrar enfrentamientos actualmente en curso.
- Mostrar conflictos recientes con consecuencias todavía vigentes.
- Destacar prisioneros, huidas u otras situaciones pendientes documentadas.
- Navegar hacia el registro del enfrentamiento correspondiente.

No mostrar el historial completo de combates dentro del dashboard.

### Accesos rápidos

Proporcionar accesos hacia:

- Último recap.
- Última sesión.
- Misiones activas.
- Personajes protagonistas.
- Calendario.
- Arcos narrativos.
- Battle Log.

Mostrar únicamente accesos a funcionalidades realmente disponibles.

### Actualización de información

- Actualizar el dashboard a partir de las entidades existentes siempre que sea posible.
- Evitar mantener copias independientes de misiones, personajes o acontecimientos.
- Definir claramente qué campos son calculados y cuáles son narrativos y requieren actualización explícita.
- Garantizar que la incorporación de una nueva sesión no genere información obsoleta o contradictoria.
- Mostrar la sesión hasta la cual se encuentra actualizada la información.

## UX/UI

El dashboard debe estar especialmente diseñado para su uso en dispositivos móviles durante las partidas.

- Priorizar información accionable.
- Evitar textos narrativos extensos.
- Mostrar primero la información más relevante.
- Utilizar componentes compactos.
- Organizar el contenido mediante bloques claramente diferenciados.
- Mantener la estética actual de Crónica de Exandria.
- Evitar estadísticas decorativas, métricas irrelevantes y elementos redundantes.
- No convertir la sección en un nuevo listado de todos los acontecimientos.

El usuario debe poder comprender la situación general de la campaña en pocos segundos.

## Navegación

Proponer Ahora como primera sección del menú principal y nueva página inicial.

- Mantener Crónica como sección independiente.
- Conservar todas las rutas existentes.
- Garantizar compatibilidad con enlaces guardados previamente.
- Respetar el sistema de navegación y tutoriales existentes.
- Actualizar el buscador global y los recorridos guiados cuando sea necesario.

## Restricciones técnicas

- No introducir un backend obligatorio.
- Mantener una única fuente de verdad.
- Reutilizar modelos, servicios, selectores y componentes cuando corresponda.
- Evitar acoplamientos innecesarios entre funcionalidades.
- Respetar principios SOLID.
- Mantener soporte para español e inglés.
- Garantizar el correcto funcionamiento en ausencia de datos opcionales.
- No utilizar inteligencia artificial en tiempo de ejecución para generar estados narrativos.

## Criterios de aceptación

- El dashboard representa correctamente el último estado narrativo conocido.
- Los datos se mantienen consistentes con las demás secciones.
- Incorporar una nueva sesión actualiza los datos derivados correspondientes.
- Los plazos se calculan utilizando el tiempo ficticio.
- Los acontecimientos antiguos todavía relevantes pueden aparecer en el dashboard.
- Las entidades son navegables hacia sus detalles.
- Los estados desconocidos no se presentan como hechos.
- No se duplica el recap existente.
- La ausencia de funcionalidades opcionales no provoca errores.
- La experiencia es funcional tanto en desktop como en mobile.

## Metodología de trabajo

Antes de modificar el código:

1. Analizá el proyecto y las funcionalidades disponibles.
2. Identificá las fuentes de información necesarias.
3. Determiná qué datos pueden derivarse automáticamente.
4. Proponé cómo representar los estados narrativos que requieren actualización explícita.
5. Diseñá la estructura del dashboard.
6. Identificá dependencias e integraciones.
7. Elaborá un plan incremental de implementación.
8. Definí los tests y criterios de validación.
9. Documentá el plan en un archivo Markdown.

Esperá mi aprobación antes de comenzar la implementación.