Actuá como Senior Software Engineer y especialista en UX/UI para aplicaciones de registro narrativo.

## Objetivo

Refinar el Battle Log existente, mejorando la consulta rápida de enfrentamientos, su estructura visual y la consistencia de la información registrada.

Preservá las funcionalidades actuales.

No transformar el Battle Log en un simulador de combate ni en una herramienta de gestión de iniciativa, HP o turnos.

## 1. Resumen visual del enfrentamiento

Incorporá un resumen compacto al inicio de la ficha.

Cuando existan datos suficientes, mostrar:

- Nombre del enfrentamiento.
- Resultado.
- Fecha narrativa.
- Sesiones involucradas.
- Ubicaciones.
- Bandos.
- Cantidad de participantes conocidos.
- Resultados individuales relevantes.

Diferenciar claramente participantes, supervivientes, fallecidos, capturados, retirados y participantes de destino desconocido.

No inferir bajas o supervivientes cuando no exista evidencia.

Admitir múltiples bandos y evitar reducir todos los enfrentamientos a dos equipos.

## 2. Participantes y bandos

Refinar la representación de:

- Protagonistas.
- Aliados temporales.
- Adversarios.
- Terceros.
- Entidades neutrales.
- Participantes que se incorporan durante el combate.
- Participantes que cambian de bando o se retiran.

Utilizar referencias a las entidades existentes.

Verificar que el resultado individual de un participante no se confunda con su estado actual en la campaña.

## 3. Desarrollo del combate

Mantener la agrupación cronológica por sesiones.

Mejorar visualmente la distinción entre:

- Inicio.
- Acciones destacadas.
- Incorporaciones.
- Puntos de inflexión.
- Desenlace.
- Acontecimientos previos y posteriores.

Evaluar secciones colapsables y un índice de navegación interna para enfrentamientos extensos.

Preservar los enlaces a todos los acontecimientos originales.

## 4. Resultados y consecuencias

Diferenciar:

- Resultado inmediato del enfrentamiento.
- Consecuencias narrativas.
- Recompensas.
- Situaciones que siguen pendientes actualmente.

Evitar interpretar que una captura registrada en un combate continúa vigente indefinidamente.

Verificar las consecuencias posteriores mediante los acontecimientos existentes.

## 5. Listado y filtros

Revisá:

- Buscador.
- Filtrado por personaje.
- Filtrado por ubicación.
- Filtrado por sesión.
- Filtrado por resultado.
- Orden cronológico.
- Estados vacíos.

Verificar el orden de enfrentamientos con fecha desconocida.

No tratarlos como si tuvieran una fecha exacta. Proponé una representación explícita y consistente.

## 6. Auditoría narrativa

Revisá especialmente:

- La persecución de Elías.
- El dragón de Kraghammer.
- Nuevos enfrentamientos registrados posteriormente.

Comprobá que los límites de cada enfrentamiento sean coherentes con la narrativa.

Identificá posibles combates faltantes únicamente cuando exista evidencia suficiente.

No inventar reconstrucciones de sesiones sin registros.

## 7. Integración

Verificá la navegación bidireccional con:

- Acontecimientos.
- Sesiones.
- Personajes.
- Lugares.
- Misiones.
- Calendario.
- Arcos narrativos, cuando estén disponibles.
- Dashboard.
- Buscador global.
- Favoritos e historial reciente.

## 8. UX/UI y localización

- Priorizar la consulta durante partidas.
- Reducir desplazamientos verticales innecesarios.
- Mantener la estética existente.
- Verificar el comportamiento responsive del panel de detalle.
- Evitar inconsistencias entre terminología en español e inglés.
- Mantener accesibilidad mediante teclado y controles táctiles.

## Criterios de aceptación

- El usuario comprende el resultado general del enfrentamiento rápidamente.
- Los bandos y resultados individuales son fáciles de interpretar.
- No se pierde información narrativa existente.
- Los filtros y el orden funcionan correctamente.
- Los combates incompletos se representan adecuadamente.
- Las consecuencias vigentes no se confunden con resultados históricos.
- Todas las referencias entre entidades son válidas.

Presentá el análisis y el plan de refinamiento al Technical Lead antes de modificar código.