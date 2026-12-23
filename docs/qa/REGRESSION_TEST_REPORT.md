# Pruebas de regresión

> Auditoría del 23-12-2026 sobre `main` @ `699ddc5`. No se modificó código ni datos.
> Índice general: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md)

## Resultado

**Todo lo que existía pasa: 318 pruebas unitarias y 177 de navegador, sin fallas.** El problema aparece al simular el uso normal: con una sesión 18 válida, la propia suite se pone en rojo (REG-01).

## 1. Suites existentes

| Suite | Comando | Resultado | Tiempo |
|---|---|---|---|
| Validador de datos | `node tools/validate-data.js` | OK, 0 advertencias | < 1 s |
| Unitarias | `node --test tests/*.test.js` | **318 / 318** | 3,5 s |
| Navegador: general | `tests/browser/smoke.mjs` | **85 / 85** | |
| Navegador: Taller y editor de mapa | `tests/browser/taller.mjs` | **18 / 18** | |
| Navegador: Calendario | `tests/browser/calendar.mjs` | **18 / 18** | |
| Navegador: Arcos | `tests/browser/arcs.mjs` | **13 / 13** | |
| Navegador: Combates | `tests/browser/battles.mjs` | **17 / 17** | |
| Navegador: Grafo | `tests/browser/graph.mjs` | **17 / 17** | |
| Navegador: Ahora | `tests/browser/now.mjs` | **9 / 9** | |
| **Total navegador** | | **177 / 177** | 5 min 39 s, en paralelo |

El validador informa además: 97 acontecimientos, 11 sesiones, 21 misiones, 4 personajes del grupo, 51 PNJ, 33 lugares y 26 fichas de lore, con traducción completa al español. Sesiones 3–7 y 9 sin registro.

## 2. Funciones anteriores a las nuevas

Mapa, recorridos por personaje, filtros de grupo, Crónica, Sesiones, Misiones, Lugares, favoritos, historial, idioma, ayuda, versión sin conexión y Taller siguen funcionando: los cubren las suites `smoke` y `taller`, y el recorrido propio de 311 pantallas no encontró errores ni enlaces muertos.

## 3. Simulación: se agrega la sesión 18

Se hizo en una copia completa del proyecto, con una sesión nueva en el día 42 y su traducción.

| Qué | Resultado |
|---|---|
| Página | ✅ La fecha pasa al día 42, Ahora se actualiza, los cuatro compromisos de Ashardalon figuran «Vencido según la fecha de la campaña (registrado como pendiente)»; resumen, buscador y calendario correctos; sin errores de consola |
| Validador | ✅ OK, 6 advertencias (4 por los compromisos vencidos, 2 por el formato de fecha de mi sesión de prueba) |
| Unitarias | ❌ 5 fallan |
| Navegador: Ahora | ❌ pasan 2 de 9 |
| Navegador: Calendario | ❌ pasan 10 de 18 |

De las suites de navegador, sobre la copia se corrieron solo esas dos.

**La página está lista para una sesión nueva; la suite no.**

### REG-01 · Agregar una sesión válida pone la suite en rojo
**P2 · Bug confirmado (de las pruebas, no de la página) · Regresión · Incorporación de sesiones**

- **Descripción:** varias pruebas afirman el estado de la campaña en la sesión 17: día actual 40, los cuatro compromisos «pendientes», el grupo en tres lugares, el validador sin advertencias.
- **Evidencia:** las 5 unitarias son 3 de `calendar.test.js` (1, 4 y 5), 1 de `now.test.js` (8) y la integración del editor que espera «0 warning(s)». Una segunda simulación independiente, con otros días, dio también 5: `calendar.test.js` 1, 4, 5 y 9, y `now.test.js` 8. Con los datos actuales: 318 de 318.
- **Pasos:** en una copia, agregar una sesión 18 con un acontecimiento en el día 42 y su texto en español; correr `npm test` y `npm run test:features`.
- **Esperado:** agregar contenido válido no rompe pruebas de código.
- **Observado:** fallan 5 unitarias y 15 de navegador.
- **Impacto:** una suite que siempre falla al cargar contenido deja de servir como señal, y [docs/development.md](../development.md) termina el procedimiento en «correr `npm test`» sin avisarlo.
- **Archivos:** [calendar.test.js:47](../../tests/calendar.test.js), `:117`, `:136`, `:232`; [now.test.js:162](../../tests/now.test.js); `tests/browser/now.mjs`; `tests/browser/calendar.mjs`; `docs/development.md:202`
- **Solución:** congelar una copia de los datos hasta la sesión 17 como material de prueba y dejar, sobre los datos reales, solo reglas que valgan siempre (referencias existentes, orden, cobertura).

## 4. Casos de prueba propuestos

No se agregaron al repositorio: quedan para cuando apruebes los arreglos. Los que tienen hallazgo hoy fallarían.

| # | Caso | Tipo | Hallazgo |
|---|---|---|---|
| T-01 | Un favorito de arco, combate, compromiso, PNJ y lugar sobrevive a una carga con 500, a un JSON roto y a un corte de red | Navegador | FUN-01 |
| T-02 | Con un 404 real, sí se limpia la referencia | Navegador | FUN-01 |
| T-03 | Con service worker activo, una respuesta 5xx usa la copia guardada | Navegador | FUN-01 |
| T-04 | Un compromiso vencido se muestra igual esté calculado o registrado, en Ahora y en el calendario | Unitaria + navegador | FUN-02 |
| T-05 | La suite completa pasa con una sesión 18 sintética agregada a los datos reales | Unitaria | REG-01 |
| T-06 | Enlace directo a A → B → enlace a A → «Volver» muestra B | Navegador | FUN-03 |
| T-07 | La altura de lectura se conserva entre lista y calendario, y entre lista y grafo | Navegador | FUN-04 |
| T-08 | Un arco con huecos enumera sus sesiones | Unitaria | FUN-05 |
| T-09 | Borrar en el Taller un acontecimiento usado por un arco, combate o compromiso los nombra | Unitaria + navegador | FUN-06 |
| T-10 | Abrir todas las secciones y búsquedas no deja avisos `missing key` en consola | Navegador | FUN-07 |
| T-11 | En la ficha de un combate, cada bloque ocupa todo el ancho a 768, 1366 y 1920 px | Navegador | RES-01 |
| T-12 | En pantalla ancha, abrir una ficha con Enter lleva el foco a su título | Navegador | A11Y-01 |
| T-13 | Recorrer cada pantalla con Tab: ningún control enfocado queda tapado por una barra fija | Navegador | A11Y-02 |
| T-14 | Cerrar la Ayuda abierta desde «Más» en el teléfono devuelve el foco | Navegador | A11Y-03 |
| T-15 | El nombre accesible de cada botón y enlace contiene su texto visible | Navegador | A11Y-06 |
| T-16 | Un id suelto donde va una lista da un aviso en todos los archivos | Unitaria | ARQ-03 |
| T-17 | `campaignDayEnd` fuera de rango es un error del validador y no congela la carga | Unitaria | ARQ-10 |
| T-18 | «Registrado como» usa el nombre en el idioma de la página | Unitaria | I18N-05 |
| T-19 | Las cantidades del grafo usan singular y plural | Unitaria | I18N-14 |
| T-20 | Aviso (no error) cuando un acontecimiento nombra a alguien con ficha y no lo enlaza | Validador | DAT-09 |

### Ejemplo: T-04

```js
test("un compromiso vencido sigue abierto, calculado o registrado", () => {
  const abiertos = status => {
    const raw = loadRealData();
    raw.events.push(ev("s18_01", ["ereldra"], { session: 18, campaignDay: 45 }));
    raw.sessions[18] = { title: "Prueba", playedOn: "2027-01-07" };
    raw.commitments.filter(c => c.status === "pending").forEach(c => { c.status = status; });
    return Model.peer("calendar").openCommitments(Model.build(raw)).map(c => c.id).sort();
  };
  assert.deepEqual(abiertos("overdue"), abiertos("pending"));
});
```

Se ejecutó su cálculo fuera del repositorio, con los datos reales: hoy devuelve los 4 compromisos con `pending` y ninguno con `overdue`, así que la prueba fallaría hasta corregir FUN-02.

## 5. Límites

- Todo corrió en Edge sobre Windows. El repositorio no tiene integración continua (no hay carpeta `.github`): las suites dependen de que alguien las corra.
- Las suites de navegador sobrescribieron las capturas de `test-results/`, que git ignora.
