Actuá como Senior Software Architect encargado de verificar el estado de la funcionalidad de Arcos narrativos de Crónica de Exandria.

## Objetivo

Determinar si los arcos narrativos fueron implementados, integrados y desplegados correctamente.

Durante una revisión externa de la aplicación publicada no se encontró una sección independiente de Arcos narrativos, ni accesos visibles desde Ahora o Misiones.

No asumir que la funcionalidad está ausente únicamente por este hallazgo.

## 1. Investigación

Revisá:

- Especificación funcional original.
- Plan de implementación.
- Historial de commits.
- Ramas relevantes.
- Archivos existentes.
- Modelos de datos.
- Rutas.
- Componentes.
- Integraciones.
- Tests.
- Proceso de publicación.

Determiná si la funcionalidad:

- Fue implementada completamente.
- Está implementada parcialmente.
- Está implementada pero carece de navegación.
- Está integrada en otra sección.
- No fue incorporada a la rama publicada.
- Fue descartada deliberadamente.
- Nunca llegó a implementarse.

Documentá evidencias concretas.

## 2. Diferenciación entre arcos y misiones

Verificá que el modelo permita diferenciar:

- Misiones: objetivos o conflictos específicos.
- Arcos: evolución de una historia a través de acontecimientos y sesiones.

No convertir automáticamente cada misión en un arco narrativo.

Un arco puede incluir múltiples misiones y una misión puede participar en diferentes arcos.

## 3. Verificación funcional

Si la funcionalidad existe, verificá:

- Listado de arcos.
- Detalle individual.
- Estados narrativos.
- Acontecimientos relacionados.
- Personajes protagonistas.
- Misiones relacionadas.
- Evolución cronológica.
- Buscador y filtros.
- Navegación bidireccional.
- Integración con el dashboard.
- Enlaces directos.
- Compatibilidad mobile.
- Localización.

## 4. Refinamiento del contenido

Evaluá posibles arcos basados en las fuentes existentes, como:

- El origen de Sorfon.
- El pasado de Mortis.
- La relación entre Ereldra y Ashardalon.
- La aristeia de Ayante.
- La redención de Locus.
- El conflicto con Torog.

Estos ejemplos son orientativos y deben validarse narrativamente.

No inventar conexiones, protagonistas o resoluciones.

## 5. Resolución

Si los arcos ya están implementados, corregí los problemas de integración siguiendo un plan aprobado.

Si la funcionalidad quedó incompleta, identificá exactamente qué falta.

Si nunca fue implementada o fue descartada deliberadamente, presentá la situación antes de iniciar una implementación nueva.

No duplicar sistemas ya existentes.

## Entregable

Generá NARRATIVE_ARCS_STATUS.md con:

- Estado actual.
- Evidencias.
- Requerimientos cumplidos.
- Requerimientos pendientes.
- Problemas detectados.
- Dependencias.
- Plan de resolución.
- Criterios de aceptación.

Esperá mi aprobación antes de implementar cambios significativos.