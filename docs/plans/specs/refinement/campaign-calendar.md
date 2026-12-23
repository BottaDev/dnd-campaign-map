Actuá como Senior Software Engineer especializado en sistemas temporales, integridad de datos y aplicaciones web.

## Objetivo

Refinar el calendario narrativo de Crónica de Exandria, resolviendo inconsistencias temporales y completando la integración de compromisos y plazos con el resto de la aplicación.

## Problema observado

Durante la revisión de la versión publicada, el mismo día narrativo aparece representado como:

- Día 40 de campaña.
- 40 Horisal 867.
- 11 Misuthar 867 en la vista mensual.

La aplicación advierte que el calendario canónico de Exandria todavía requiere confirmación para esta campaña.

Analizá el origen de esta diferencia antes de modificar los datos.

## 1. Auditoría temporal

Revisá:

- Modelo de datos de fechas.
- Representación del día de campaña.
- Fechas narrativas registradas originalmente.
- Configuración del calendario de Exandria.
- Duración de los meses.
- Conversión entre días y fechas.
- Cambios de mes y año.
- Fechas reales de las sesiones.
- Manejo de intervalos temporales.

Identificá si los días de Horisal registrados representan fechas literales o una numeración narrativa acumulativa.

No normalices ni corrijas retroactivamente fechas sin confirmar su significado.

## 2. Fuente de verdad temporal

Proponé una arquitectura que diferencie claramente:

- Día de campaña.
- Fecha narrativa.
- Fecha real de juego.
- Fecha original registrada.
- Precisión temporal.
- Hora narrativa, cuando sea conocida.

Centralizá las conversiones temporales.

Evitá que diferentes componentes calculen independientemente las fechas.

Si no existe suficiente información para determinar qué calendario utiliza el DM, documentá las alternativas y solicitá confirmación antes de aplicar una conversión definitiva.

## 3. Refinamiento de la agenda

- Mejorar la identificación del día actual.
- Mostrar los días con acontecimientos registrados.
- Diferenciar días sin registro de días en los que se confirmó que no ocurrió nada relevante.
- Mostrar acontecimientos agrupados por sesión.
- Facilitar la navegación hacia las sesiones más recientes.
- Gestionar correctamente días con una cantidad elevada de acontecimientos.

Por ejemplo, el Día 40 contiene acontecimientos de múltiples sesiones. Su consulta debe seguir siendo cómoda en dispositivos móviles.

## 4. Refinamiento de la vista mensual

- Garantizar consistencia con la agenda.
- Mostrar claramente el día seleccionado.
- Mejorar la representación de acontecimientos y compromisos.
- Permitir navegar entre meses y años.
- Implementar una acción para regresar a la fecha actual.
- Diferenciar fechas pasadas, actuales y futuras.
- Gestionar correctamente días sin acontecimientos.

Si el calendario definitivo no está confirmado, comunicar claramente la incertidumbre sin presentar conversiones provisionales como hechos narrativos.

## 5. Plazos y compromisos

Verificá si el sistema de compromisos narrativos fue implementado.

Si existe, refiná su funcionamiento. Si quedó incompleto, completalo siguiendo la especificación original.

Cada compromiso debería admitir:

- Título.
- Descripción.
- Personaje responsable.
- Entidad que establece el compromiso.
- Acontecimiento de origen.
- Misión relacionada.
- Fecha de inicio.
- Fecha límite o duración.
- Estado.
- Precisión temporal.
- Acontecimiento de resolución, si existe.

Estados posibles:

- Pendiente.
- Cumplido.
- Vencido.
- Cancelado.
- Desconocido.

No calcular cantidades exactas de horas restantes cuando solamente se conoce el día narrativo.

Revisá como caso de referencia las exigencias temporales de Ashardalon a Ereldra, verificando también los acontecimientos posteriores antes de determinar su estado actual.

## 6. Integración

Garantizá que los datos temporales sean consistentes entre:

- Crónica.
- Sesiones.
- Combates.
- Misiones.
- Personajes.
- Campaign Dashboard.

Los plazos activos deben poder consultarse desde Ahora y desde el calendario.

## 7. Testing

Incluí casos para:

- Cambios de mes y año.
- Fechas desconocidas.
- Fechas aproximadas.
- Acontecimientos de varios días.
- Sesiones que comparten un mismo día.
- Días sin registros.
- Plazos cumplidos, pendientes y vencidos.
- Plazos sin hora exacta.
- Navegación mediante enlaces directos.
- Consistencia entre agenda y calendario mensual.

Antes de implementar, presentá las conclusiones y el plan al Technical Lead.