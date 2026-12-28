# Casos de prueba de la interfaz

> Etapa 5 · QA independiente. Lista reutilizable para esta entrega y las siguientes. Resultados de la segunda ronda: 28-12-2026, `c6ae9da`. Los marcados «(R1)» son de la primera (27-12-2026, `c0c00b1`) y no se repitieron. Los hallazgos (QA-nn) están en [QA_UX_REPORT.md](QA_UX_REPORT.md).

**Cómo leerla.** Resultado: PASA, FALLA (con su hallazgo) o SIN PROBAR (con el motivo). «Teléfono» es 390 × 844 y «escritorio», 1440 × 900, salvo que se diga otra cosa. «Ambos» son español e inglés. Los datos de prueba se inyectan al servir la página; nunca se edita `data/`.

## Pruebas del proyecto

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| P-01 | Datos válidos | `node tools/validate-data.js` | PASA (dentro de P-02) |
| P-02 | Unidad | `npm test` | PASA, 389 de 389; lo corrió el Team Lead |
| P-03 | Navegador, general | `npm run test:browser` en 3 partes (`SMOKE_PART`) | PASA, 141; lo corrió el Team Lead |
| P-04 | Navegador, Taller | `npm run test:taller` | PASA, 22; lo corrió el Team Lead |
| P-05 | Navegador, secciones | `npm run test:features` | PASA, 115; lo corrió el Team Lead |

## Datos

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| D-01 | Los datos no cambiaron | `git diff e039161 -- data`: solo las seis líneas `icon` | PASA |
| D-02 | Enlaces de las fichas | Las 243 fichas, antes y ahora, con todo desplegado; ambos, compacta y detallada, 1440 y 390 px | PASA, 0 perdidos |
| D-03 | Textos de las fichas | Lo mismo que D-02, frase por frase | PASA, 0 perdidos; solo cambiaron rótulos |
| D-04 | Nada que el registro no diga | Contrastar los rótulos nuevos con el texto del acontecimiento | FALLA: QA-15, QA-16 |
| D-05 | Las dudas siguen a la vista | Buscar «(?)», «≈», «a más tardar», «por separado», «No consta quién responde» | PASA |
| D-06 | Los contadores dicen lo que cuentan | Recontar desde `data/` y abrir cada destino | PASA; ver también D-07 |
| D-07 | Lo «suyo» es suyo | Para cada miembro, comparar «Sus misiones en curso» con Misiones filtrada por esa persona y con Ahora | FALLA: QA-15 (Mortis 3 y 2; Ayante 2 y 1) |
| D-08 | La última mención es la última | Para cada personaje, comparar «Última mención» con la lista de sesiones de «Menciones» | FALLA: QA-16 (Allura) |

## Navegación

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| N-01 | Direcciones válidas | Abrir las 243 fichas y las secciones | PASA |
| N-02 | Direcciones inválidas | 6 con id, día o sección inexistente | PASA, «Página no encontrada» o la sección |
| N-03 | Volver y adelante | Buscar, abrir una ficha, volver, adelante, recargar; teléfono y escritorio | PASA, conserva búsqueda y posición (R1) |
| N-04 | Hojas y «Atrás» | Abrir los filtros en 6 pantallas y tocar «Atrás» | PASA, cierra la hoja y deja la página (R1) |
| N-05 | Contadores de Ahora con filtros previos | Dejar búsqueda, estado y persona puestos en Misiones, Arcos y la Crónica; volver a Ahora y tocar cada contador. A 390, 844 × 390 y 1440; ambos; compacta y detallada | PASA |

## Listas, búsquedas y filtros

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| L-01 | Compacta y detallada | Cambiar en una lista; mirar las otras, el otro idioma y tras recargar | PASA (R1) |
| L-02 | Filtros de la Crónica | 140 combinaciones al azar contra un cálculo propio; ambos | PASA, 0 diferencias (R1) |
| L-03 | Filtros de Personajes | Leer cada opción y su cantidad, en teléfono; ambos. El cruce con un cálculo propio es (R1) | PASA |
| L-04 | Filtros de Misiones | 7 valores «de quién» × 3 estados, contra la versión original | PASA (R1) |
| L-05 | Búsqueda de cada sección | 13 textos en 6 secciones, contra la versión original | PASA, mismos resultados (R1) |
| L-06 | Búsqueda general | 10 textos, atajo de teclado, flechas, Enter, Esc y «Atrás»; ambos | PASA (R1) |
| L-07 | Sin resultados | Filtros y búsquedas que no encuentran nada | PASA, lo dice y ofrece salida (R1) |
| L-08 | Orden | Cambiarlo en Sesiones y Arcos | PASA (R1) |
| L-09 | Guardados y recientes | Marcar una ficha, abrir Guardados, recargar | PASA (R1) |
| L-10 | Misiones de una persona, en el teléfono | Contar toques desde Ahora hasta las misiones de Mortis | PASA, 3 |

## Mapa, calendario, grafo y recorridos

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| M-01 | Marcadores | Sumar los acontecimientos de los marcadores con 4 filtros de grupo | PASA, 97 acontecimientos en 16 puntos (sin filtro); los otros filtros, (R1) |
| M-02 | Tarjeta de un marcador | Abrirla, ver que entra en pantalla, cerrarla con Esc | PASA (R1) |
| M-03 | Panel del grupo en el teléfono | Abrirlo y apagar a un miembro | PASA (R1) |
| M-04 | Calendario y grafo | Suites `calendar` y `graph`, más revisión visual | PASA (suites, corridas por el Team Lead) |
| M-05 | Recorrido principal | De la bienvenida al final; teléfono en español, escritorio en inglés | PASA, 8 pasos (R1) |
| M-06 | Recorridos del mapa y de la búsqueda | Desde la ayuda hasta el final, teléfono | PASA, 7 y 5 pasos (R1) |

## Tamaños y aspecto

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| T-01 | Sin desborde | 35 páginas a 320, 375, 390, 430, 768, 1024, 1440, 1920 y 844 × 390; ambos; compacta y detallada | PASA |
| T-02 | Todas las fichas en lo más angosto | Las fichas a 320 px; español compacta e inglés detallada | PASA |
| T-03 | Sin cortes en compacta | Buscar texto recortado en las mismas páginas | PASA, 0 |
| T-04 | Título y botones separados | Medir el espacio en 10 secciones, de 320 a 1440 px; ambos | PASA; 12 px o más |
| T-05 | Tableta | Mirar las listas a 768 px y las fichas a 1024 px | PASA |
| T-06 | Un ícono, un concepto | Anotar cada ícono con el texto que tiene al lado, en 26 páginas | FALLA: QA-17 |
| T-07 | Motor de Safari | 15 pantallas en WebKit, 390 px | PASA, sin errores ni desborde (R1) |

## Accesibilidad

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| A-01 | Teclado | Recorrer 16 páginas con Tab; ambos | PASA, siempre con foco a la vista (R1) |
| A-02 | Nombres | Todo control con nombre accesible; sin ids repetidos | PASA (R1) |
| A-03 | Estructura | Títulos sin saltos y zonas de la página | PASA (R1) |
| A-04 | Contraste del texto | 1.921 textos sobre el fondo realmente dibujado; mínimo 4,5 : 1 | PASA (solo queda abajo un botón desactivado, que está exento) (R1) |
| A-05 | Zoom y espaciado | 200 % y 400 % sobre 1280 px; espaciado de texto ampliado | PASA (R1) |
| A-06 | Movimiento reducido | Buscar animaciones con la preferencia activa | PASA, ninguna (R1) |
| A-07 | Tamaño táctil | Medir la zona que responde en 35 páginas, de 320 a 1024 px y a 844 × 390 | PASA; a 320 px la fecha de Ahora mide 43 px |
| A-08 | Íconos con palabra | Buscar controles con solo un ícono en pantallas táctiles | PASA; en el teléfono la ayuda los explica |
| A-09 | Contraste de íconos y bordes | 247 íconos y 78 bordes contra el fondo dibujado; se pide 3 : 1 | PASA: íconos 5,2 y campos 3,7 como mínimo. El borde de los botones da 2,3 o menos, pero su ícono o palabra alcanza. No incluye los dibujos sobre el mapa ni el grafo |
| A-10 | Íconos con número | En listas, comprobar que el mismo ícono no cuente cosas distintas sin decirlo | FALLA: QA-18 |

> **Después de esta ronda:** QA-15 a QA-18 se corrigieron ([informe](QA_UX_REPORT.md)). Los resultados de estas tablas son los de la versión que se probó.

## Fallas y casos límite

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| F-01 | Sin conexión | Visitar, cortar el servidor, recargar y abrir 17 pantallas y una dirección nueva | PASA (R1) |
| F-02 | Actualización | Abrir la versión original, cambiar a la nueva y recargar | PASA, conserva las preferencias (R1) |
| F-03 | Preferencias dañadas o bloqueadas | 7 variantes rotas; almacenamiento bloqueado | PASA (R1) |
| F-04 | Falta un archivo | 404, 500 o JSON roto en cada archivo opcional | PASA; sin un archivo base no abre, igual que antes (R1) |
| F-05 | Dos pestañas | Cambiar la vista en una y mirar la otra | PASA |
| F-06 | Datos exigentes | 20 compromisos más, vencidos, para hoy, sin responsable; misión con objetivos; palabra de 36 letras | PASA en Ahora (solo se repitió la palabra larga) |

## Rendimiento

| Id | Qué | Cómo | Resultado |
|---|---|---|---|
| R-01 | Peso de arranque | `gzip` de lo que se precarga, antes y ahora | PASA, 771 → 806 KB (+4,5 %) |
| R-02 | Primer contenido | 4G lenta simulada y procesador 4 veces más lento, 3 cargas | PASA, 12,1 → 12,8 s (R1) |
| R-03 | Escribir y desplazar | Tareas largas al escribir 10 letras en 3 secciones y al desplazar la Crónica | PASA; la Crónica pasa de 56 a 121 ms en total (R1) |

## Sin probar

| Id | Qué | Motivo |
|---|---|---|
| S-01 | Tacto real en un iPhone | Falta que el DM diga si quiere usar el simulador |
| S-02 | Lector de pantalla real | No se usó VoiceOver; se revisaron nombres, títulos y estructura |
| S-03 | Safari con las correcciones | Su motor no está instalado; lo de T-07 es de la primera ronda |
