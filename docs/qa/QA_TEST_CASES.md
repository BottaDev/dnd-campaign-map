# Casos de prueba de la interfaz

> Etapa 5 · QA independiente. Lista reutilizable para esta entrega y las siguientes. Resultados de la primera ronda: 27-12-2026, `c0c00b1`. Los hallazgos (QA-nn) están en [QA_UX_REPORT.md](QA_UX_REPORT.md).

**Cómo leerla.** Resultado: PASA, FALLA (con su hallazgo) o SIN PROBAR (con el motivo). «Teléfono» es 390 × 844 y «escritorio», 1440 × 900, salvo que se diga otra cosa. «Ambos» son español e inglés. Los datos de prueba se inyectan al servir la página; nunca se edita `data/`.

## Pruebas del proyecto

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| P-01 | Datos válidos | `node tools/validate-data.js` | PASA, 0 avisos |
| P-02 | Unidad | `npm test` | PASA, 386 de 386 |
| P-03 | Navegador, general | `npm run test:browser` en 3 partes (`SMOKE_PART`) | PASA, 138 |
| P-04 | Navegador, Taller | `npm run test:taller` | PASA, 22 |
| P-05 | Navegador, secciones | `npm run test:features` | PASA, 112 |

## Datos

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| D-01 | Los datos no cambiaron | `git diff e039161 -- data`: solo las seis líneas `icon` | PASA |
| D-02 | Enlaces de las fichas | Las 243 fichas, antes y ahora, con todo desplegado; ambos, compacta y detallada, 1440 y 390 px | PASA, 0 perdidos |
| D-03 | Textos de las fichas | Lo mismo que D-02, frase por frase | FALLA: QA-06 |
| D-04 | Nada que el registro no diga | Contrastar los rótulos nuevos con el texto del acontecimiento | FALLA: QA-01 |
| D-05 | Las dudas siguen a la vista | Buscar «(?)», «≈», «a más tardar», «por separado», «No consta quién responde» | PASA |
| D-06 | Los contadores dicen lo que cuentan | Recontar desde `data/` y abrir cada destino | FALLA: QA-02, QA-03, QA-04 |

## Navegación

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| N-01 | Direcciones válidas | 32 formas abiertas en frío, teléfono | PASA |
| N-02 | Direcciones inválidas | 24 con id o sección inexistente | PASA, «Página no encontrada» o la sección |
| N-03 | Volver y adelante | Buscar, abrir una ficha, volver, adelante, recargar; teléfono y escritorio | PASA, conserva búsqueda y posición |
| N-04 | Hojas y «Atrás» | Abrir los filtros en 6 pantallas y tocar «Atrás» | PASA, cierra la hoja y deja la página |
| N-05 | Contadores de Ahora con filtros previos | Filtrar Misiones por «Completada», volver a Ahora, tocar «14 Misiones». Igual con Arcos y una búsqueda | FALLA: QA-02 |

## Listas, búsquedas y filtros

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| L-01 | Compacta y detallada | Cambiar en una lista; mirar las otras, el otro idioma y tras recargar | PASA |
| L-02 | Filtros de la Crónica | 140 combinaciones al azar contra un cálculo propio; ambos | PASA, 0 diferencias |
| L-03 | Filtros de Personajes | Cada valor y 30 combinaciones contra un cálculo propio | PASA |
| L-04 | Filtros de Misiones | 7 valores «de quién» × 3 estados, contra la versión original | PASA |
| L-05 | Búsqueda de cada sección | 13 textos en 6 secciones, contra la versión original | PASA, mismos resultados |
| L-06 | Búsqueda general | 10 textos, atajo de teclado, flechas, Enter, Esc y «Atrás»; ambos | PASA |
| L-07 | Sin resultados | Filtros y búsquedas que no encuentran nada | PASA, lo dice y ofrece salida |
| L-08 | Orden | Cambiarlo en Sesiones y Arcos | PASA |
| L-09 | Guardados y recientes | Marcar una ficha, abrir Guardados, recargar | PASA |

## Mapa, calendario, grafo y recorridos

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| M-01 | Marcadores | Sumar los acontecimientos de los marcadores con 4 filtros de grupo | PASA (97, 63, 59 y 78, como los datos) |
| M-02 | Tarjeta de un marcador | Abrirla, ver que entra en pantalla, cerrarla con Esc | PASA |
| M-03 | Panel del grupo en el teléfono | Abrirlo y apagar a un miembro | PASA |
| M-04 | Calendario y grafo | Suites `calendar` y `graph`, más revisión visual | PASA |
| M-05 | Recorrido principal | De la bienvenida al final; teléfono en español, escritorio en inglés | PASA, 8 pasos |
| M-06 | Recorridos del mapa y de la búsqueda | Desde la ayuda hasta el final, teléfono | PASA, 7 y 5 pasos |

## Tamaños y aspecto

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| T-01 | Sin desborde | 32 páginas a 320, 375, 390, 430, 768, 1024, 1440, 1920 y 844 × 390 | PASA |
| T-02 | Todas las fichas en lo más angosto | Todas las páginas a 320 px, en inglés | PASA |
| T-03 | Sin cortes en compacta | Buscar texto recortado en las mismas páginas | PASA, 0 |
| T-04 | Título y botones separados | Medir el espacio en 7 listas, de 320 a 430 px; ambos | FALLA: QA-10 |
| T-05 | Tableta | Mirar las listas a 768 px y las fichas a 1024 px | FALLA: QA-05, QA-09 |
| T-06 | Un ícono, un concepto | Anotar cada ícono con el texto que tiene al lado, en 26 páginas | FALLA: QA-08 |
| T-07 | Motor de Safari | 15 pantallas en WebKit, 390 px | PASA, sin errores ni desborde |

## Accesibilidad

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| A-01 | Teclado | Recorrer 16 páginas con Tab; ambos | PASA, siempre con foco a la vista |
| A-02 | Nombres | Todo control con nombre accesible; sin ids repetidos | PASA |
| A-03 | Estructura | Títulos sin saltos y zonas de la página | PASA |
| A-04 | Contraste del texto | 1.921 textos sobre el fondo realmente dibujado; mínimo 4,5 : 1 | PASA (solo queda abajo un botón desactivado, que está exento) |
| A-05 | Zoom y espaciado | 200 % y 400 % sobre 1280 px; espaciado de texto ampliado | PASA |
| A-06 | Movimiento reducido | Buscar animaciones con la preferencia activa | PASA, ninguna |
| A-07 | Tamaño táctil | Medir la zona que responde en Ahora a 320, 375 y 390 px; resto por tamaño | PASA; a 320 px la fecha de Ahora mide 43 px |
| A-08 | Íconos con palabra | Buscar controles con solo un ícono en pantallas táctiles | FALLA: QA-05 |

## Fallas y casos límite

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| F-01 | Sin conexión | Visitar, cortar el servidor, recargar y abrir 17 pantallas y una dirección nueva | PASA |
| F-02 | Actualización | Abrir la versión original, cambiar a la nueva y recargar | PASA, conserva las preferencias |
| F-03 | Preferencias dañadas o bloqueadas | 7 variantes rotas; almacenamiento bloqueado | PASA |
| F-04 | Falta un archivo | 404, 500 o JSON roto en cada archivo opcional | PASA; sin un archivo base no abre, igual que antes |
| F-05 | Dos pestañas | Cambiar la vista en una y mirar la otra | FALLA: QA-13 |
| F-06 | Datos exigentes | 20 compromisos más, vencidos, para hoy, sin responsable; misión con objetivos; palabra de 36 letras | FALLA solo a 320 px: QA-14 |

## Rendimiento

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| R-01 | Peso de arranque | `gzip` de lo que se precarga, antes y ahora | PASA, 771 → 803 KB (+4,2 %) |
| R-02 | Primer contenido | 4G lenta simulada y procesador 4 veces más lento, 3 cargas | PASA, 12,1 → 12,8 s |
| R-03 | Escribir y desplazar | Tareas largas al escribir 10 letras en 3 secciones y al desplazar la Crónica | PASA; la Crónica pasa de 56 a 121 ms en total |

## Sin probar

| Id | Qué | Motivo |
|---|---|---|
| S-01 | Tacto real en un iPhone | El simulador pide un permiso que solo se da desde la conversación principal |
| S-02 | Lector de pantalla real | No se usó VoiceOver; se revisaron nombres, títulos y estructura |
| S-03 | Contraste de íconos y bordes | Solo se midió el del texto |
