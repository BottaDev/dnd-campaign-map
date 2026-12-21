Actuá como Senior Frontend Engineer especializado en visualización de datos, grafos interactivos, rendimiento y UX/UI.

## Objetivo

Implementar un grafo interactivo de relaciones dentro de la sección Personajes de Crónica de Exandria.

El objetivo es permitir comprender visualmente las conexiones narrativas entre personajes, deidades, criaturas y facciones pertenecientes a la campaña.

## Análisis previo

Investigá:

- Cómo se representan actualmente las relaciones entre personajes.
- Si las relaciones son direccionales o bidireccionales.
- Qué tipos de entidades existen.
- Cómo se registran relaciones ambiguas o desconocidas.
- Qué componentes, librerías y modelos de datos pueden reutilizarse.
- Qué información permite establecer el origen temporal de una relación.

Evaluá las alternativas técnicas para implementar el grafo considerando el stack actual, el rendimiento en dispositivos móviles, el tamaño del bundle y la mantenibilidad.

No selecciones una librería antes de justificar su necesidad.

## Requerimientos funcionales

### Representación visual

- Representar personajes, criaturas, deidades y facciones mediante nodos.
- Representar sus relaciones mediante conexiones.
- Diferenciar visualmente los tipos de entidades.
- Diferenciar los tipos de relaciones.
- Mostrar etiquetas legibles que describan las conexiones.
- Evitar representar todas las relaciones como necesariamente recíprocas.

### Tipos de relaciones

Proponer un sistema extensible que permita representar, entre otras:

- Familiares.
- Aliados.
- Enemigos.
- Amistades.
- Pactos.
- Devoción.
- Patronazgo.
- Membresía de facciones.
- Mentoría.
- Protección.
- Relaciones desconocidas o sospechadas.

Los tipos deben surgir del análisis del contenido existente y no de una clasificación arbitraria que contradiga la narrativa.

### Interacción

- Seleccionar un personaje como nodo central.
- Mostrar inicialmente sus relaciones directas.
- Expandir nodos para explorar nuevas conexiones.
- Colapsar ramas.
- Permitir zoom y desplazamiento.
- Centrar y reajustar la visualización.
- Buscar un personaje dentro del grafo.
- Seleccionar un nodo para abrir su ficha existente.
- Seleccionar una conexión para consultar su descripción y acontecimientos asociados.
- Conservar el contexto de navegación cuando se consulta una entidad y se vuelve al grafo.

### Filtrado

Permitir filtrar por:

- Tipo de entidad.
- Tipo de relación.
- Relaciones confirmadas o sospechadas.
- Personajes protagonistas.
- Facciones.

Incorporar un mecanismo para limpiar los filtros activos y regresar a la vista inicial.

### Integridad narrativa

- Reutilizar las relaciones existentes.
- Representar adecuadamente relaciones direccionales.
- Admitir múltiples relaciones entre dos entidades.
- Diferenciar hechos confirmados de hipótesis.
- Vincular las relaciones con acontecimientos cuando existan fuentes registradas.
- No inventar relaciones a partir de la mera coincidencia de personajes en una sesión.
- No crear referencias duplicadas o contradictorias.

### Integración

Incorporar un selector de vista dentro de Personajes que permita alternar entre:

- Vista de listado actual.
- Vista de grafo.

Desde la ficha de un personaje debe poder abrirse el grafo centrado en dicho personaje.

Mantener las rutas actuales e incorporar enlaces directos al grafo y a sus nodos centrales cuando resulte compatible con la arquitectura existente.

## UX/UI

- Respetar la estética actual del proyecto.
- Priorizar un grafo legible y funcional antes que decorativo.
- Mantener una leyenda accesible.
- Evitar superposiciones excesivas entre nodos y etiquetas.
- Limitar la cantidad inicial de nodos para evitar saturación visual.
- Implementar controles táctiles adecuados.
- Proporcionar una representación accesible alternativa cuando corresponda.
- Garantizar que el grafo sea utilizable en dispositivos móviles.

## Rendimiento

- Evitar renderizar todas las entidades simultáneamente cuando no sea necesario.
- Evaluar lazy loading de la visualización.
- Evitar recálculos innecesarios del layout.
- Mantener las interacciones fluidas.
- Evaluar el impacto sobre el tamaño del bundle.
- No afectar el rendimiento de la vista de personajes existente.

## Criterios de aceptación

- Seleccionar un personaje muestra sus conexiones reales.
- Expandir un nodo revela relaciones adicionales correctamente.
- Los filtros modifican la visualización sin alterar los datos originales.
- Las relaciones direccionales se representan correctamente.
- Las relaciones desconocidas se distinguen de las confirmadas.
- Los nodos permiten navegar hacia sus fichas.
- Las relaciones no se duplican.
- El grafo funciona correctamente en desktop y mobile.
- La vista de listado existente no sufre regresiones.

## Metodología de trabajo

Antes de implementar:

1. Analizá el modelo de relaciones existente.
2. Identificá inconsistencias o limitaciones.
3. Evaluá las alternativas de visualización y sus trade-offs.
4. Proponé una estructura de datos extensible.
5. Diseñá el comportamiento de los nodos, conexiones y filtros.
6. Elaborá un plan incremental.
7. Definí tests funcionales, de rendimiento y accesibilidad.
8. Documentá el plan en un archivo Markdown.

No comiences la implementación hasta recibir mi aprobación.