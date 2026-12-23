Actuá como Senior Software Engineer y Product Designer especializado en dashboards informativos y experiencias mobile-first.

## Objetivo

Refinar la sección Ahora de Crónica de Exandria para que funcione como punto de entrada y centro de consulta del estado vigente de la campaña.

El dashboard debe permitir comprender rápidamente la situación actual de Bund Der Vier.

## 1. Corrección de inconsistencias

Durante la revisión de la aplicación publicada se observó que el dashboard indica que cada integrante del grupo fue visto por última vez en un lugar distinto.

Sin embargo, Mortis y Ereldra tienen registrada la misma ubicación.

Verificá el comportamiento actual y corregí la lógica que determina si el grupo está:

- Reunido.
- Separado parcialmente.
- Separado en múltiples grupos.
- En ubicaciones desconocidas.

Diferenciar ubicación actual confirmada de última ubicación conocida.

No asumir que dos personajes siguen juntos únicamente porque su última ubicación registrada coincide.

## 2. Estado individual

Refinar la representación de los integrantes de Bund Der Vier.

Cada ficha compacta debería mostrar:

- Nombre.
- Última ubicación conocida.
- Situación narrativa.
- Objetivos personales.
- Acontecimientos recientes relevantes.
- Arcos narrativos relacionados.
- Compromisos personales activos.

Evitar mostrar información irrelevante o redundante.

## 3. Objetivos personales y grupales

Actualmente los protagonistas aparecen asociados a una cantidad elevada de misiones activas.

Diferenciar:

- Misiones personales.
- Misiones grupales.
- Participación directa.
- Participación secundaria.
- Apariciones incidentales.

Un personaje que participa en un acontecimiento relacionado con una misión no necesariamente tiene esa misión como objetivo personal.

Revisá el modelo existente y proponé una clasificación basada en evidencia, sin inventar responsabilidades.

## 4. Información prioritaria

Reorganizá los bloques del dashboard según su relevancia para continuar la partida.

Orden conceptual sugerido:

1. Situación actual.
2. Compromisos o situaciones urgentes.
3. Estado de los protagonistas.
4. Próximos pasos confirmados.
5. Misiones activas.
6. Arcos narrativos vigentes.
7. Consecuencias recientes de enfrentamientos.
8. Accesos rápidos.

Adaptá este orden si el análisis de UX/UI demuestra que existe una alternativa más adecuada.

No inventar prioridades o próximos pasos.

## 5. Integración de plazos

Integrá el módulo de compromisos narrativos con el dashboard.

Mostrar únicamente compromisos relevantes y vigentes.

Diferenciar:

- Plazo conocido.
- Tiempo restante aproximado.
- Plazo vencido.
- Información temporal insuficiente.
- Compromiso resuelto.

No utilizar el reloj real del dispositivo para determinar el tiempo narrativo restante.

## 6. Integración del Battle Log

Mostrar exclusivamente enfrentamientos que tengan consecuencias relevantes en el presente.

No confundir el resultado histórico de un combate con la situación actual de sus participantes.

Añadir referencias hacia los acontecimientos que fundamentan las consecuencias vigentes.

## 7. Navegación principal

Evaluá la conversión de Ahora en la página inicial del proyecto.

Revisá la organización actual del menú, que fue ampliado después de incorporar las nuevas funcionalidades.

Proponé una estructura de navegación que:

- Priorice las secciones más utilizadas.
- Mantenga las funcionalidades fácilmente localizables.
- Evite saturación visual.
- Funcione correctamente en dispositivos móviles.
- Mantenga compatibilidad con los enlaces directos existentes.
- Permita regresar al dashboard rápidamente.

No eliminar ni renombrar rutas existentes sin preservar su compatibilidad.

## 8. Refinamiento visual

- Reducir la cantidad de texto inicial.
- Mejorar la jerarquía visual.
- Destacar situaciones importantes sin abusar de colores.
- Mantener la estética actual.
- Evitar estadísticas decorativas.
- Utilizar componentes compactos y consistentes.
- Proporcionar enlaces claros hacia la información completa.

El dashboard no debe convertirse en una segunda Crónica ni duplicar el recap.

## 9. Actualización de datos

Verificá qué información se calcula a partir de las entidades existentes y qué información requiere mantenimiento manual.

Evitar que la incorporación de nuevas sesiones produzca estados obsoletos o contradictorios.

Mostrar información desconocida de forma explícita.

## Criterios de aceptación

- El usuario comprende la situación actual de la campaña rápidamente.
- El estado del grupo es consistente con las ubicaciones registradas.
- Las misiones personales se distinguen de la participación general.
- Los plazos activos aparecen correctamente.
- Las consecuencias de combates representan situaciones vigentes.
- La navegación es clara en desktop y mobile.
- El dashboard no duplica el recap.
- La incorporación de una nueva sesión mantiene actualizada la información derivada.

Presentá el análisis y el plan al Technical Lead antes de implementar.