# Rendimiento

> Auditoría del 23-12-2026 sobre `main` @ `699ddc5`. No se modificó código ni datos.
> Índice general: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) · Orden de arreglos: [PRIORITIZED_FIX_PLAN.md](PRIORITIZED_FIX_PLAN.md)

## Resultado

**No hay bugs de rendimiento.** La página responde rápido, no pierde memoria y aguanta diez veces los datos actuales. Hay 4 mejoras posibles; las dos que más se notarían son:

- **PER-01:** abrir el mapa en una computadora baja de inmediato una imagen de 15,4 MB.
- **PER-02:** la primera visita en un celular con red lenta tarda 5,2 s en mostrar contenido.

## Cómo se midió

- Edge sin ventana, Ryzen 7 3700X, 16 GB, Windows 11. Servidor local con compresión gzip, como GitHub Pages.
- «4G lento»: 1,6 Mbps, 150 ms de latencia y procesador 4 veces más lento. «4G rápido»: 9 Mbps, 60 ms y procesador 4 veces más lento. Son perfiles emulados, no un teléfono real.
- React y las tipografías se bajaron de sus servidores reales, con la misma limitación.
- Las cargas son la mediana de 3 o 5 corridas; entre paréntesis, mínimo y máximo. No se corrió ni Lighthouse ni un sitio publicado.

## 1. Carga inicial (Ahora)

| Escenario | Primer dibujo | Contenido principal (LCP) | Página lista | Bloqueo (TBT) | Bajada |
|---|---|---|---|---|---|
| Computadora, red local | 0,37 s | 0,56 s | 0,53 s (0,49–0,54) | 9 ms | 874 KB, 65 pedidos |
| Celular, 4G rápido | 1,33 s | 1,88 s | 2,15 s (2,12–2,25) | 782 ms | 874 KB, 65 pedidos |
| Celular, **4G lento** | 2,96 s | **5,70 s** | **5,23 s** (5,19–5,25) | 760 ms | 874 KB, 65 pedidos |
| Celular, 4G lento, segunda visita | 0,38 s | 0,38 s | 0,75 s (0,74–0,76) | 214 ms | 0 KB (caché) |

La estabilidad visual es buena: desplazamiento acumulado entre 0,003 y 0,018; en el mapa, 0,067 (el límite recomendado es 0,1).

**Con service worker** (150 ms de latencia por pedido, sin límite de velocidad): primera visita 2,1 s; recarga 0,7 s, con 15 pedidos que responden «sin cambios». Guarda 2,3 MB para uso sin conexión.

### Qué se baja

| Tipo | Comprimido | Detalle |
|---|---|---|
| Imágenes | 242 KB | Texturas de papel y cuero, retratos |
| Scripts propios | 206 KB (30 archivos) | 652 KB sin comprimir; el Taller no entra acá |
| Tipografías | 137 KB | 5 archivos de Google Fonts |
| Datos | 135 KB (13 archivos) | La traducción al español es lo más pesado: 62 KB |
| `index.html` | 95 KB | 389 KB sin comprimir |
| React | 47 KB | Desde unpkg |
| Estilos de las funciones nuevas | 11 KB | |

### Carga diferida

| Recurso | Cuándo se baja | Correcto |
|---|---|---|
| Taller (299 KB sin comprimir) | Al abrir `#/taller` | ✅ |
| Mapa de vista previa (818 KB) | Al abrir el mapa o una ficha con minimapa | ✅ |
| Mapa completo (15,4 MB) | Al acercar en el celular; **al abrir** en la computadora | ⚠️ PER-01 |

## 2. Uso

Tiempo hasta que se ve el resultado. Mediana / peor caso, en ms.

| Acción | Computadora | Procesador 4× más lento |
|---|---|---|
| Una tecla en Crónica | 18 / 108 | 54 / 123 |
| Una tecla en Sesiones | 17 / 17 | 24 / 33 |
| Una tecla en Misiones | 12 / 16 | 47 / 79 |
| Una tecla en Personajes | 17 / 17 | 16 / 41 |
| Una tecla en el buscador global | 16 / 70 | 30 / 76 |
| Abrir la Crónica entera | 36 / 37 | 161 / 177 |
| Abrir la ficha de Ereldra | 27 / 77 | 127 / 149 |
| Abrir el calendario | 21 / 74 | 91 / 154 |
| Cambiar el centro del grafo | 17 / 21 | 45 / 115 |

El peor caso es la primera letra, que rearma toda la lista. Abrir cada una de las 311 pantallas tomó 31–37 ms de mediana y 96 ms como máximo, sin bloqueos ni errores.

**Renderizados innecesarios:**

| Situación | Veces que se redibuja la página | Lectura |
|---|---|---|
| Sin tocar nada, 2,5 s | 0 | ✅ |
| 7 teclas en cualquier buscador | 7 | ✅ Uno por tecla |
| Arrastrar y acercar el grafo (46 movimientos) | 0 | ✅ Mueve el dibujo sin recalcular |
| Arrastrar y acercar el mapa (46 movimientos) | 46, y 6 veces los marcadores | Ver PER-04; se mantiene fluido |

En los dos arrastres la imagen se mantuvo en 16,7 ms por cuadro (60 por segundo), sin ningún cuadro de más de 50 ms, también con el procesador limitado.

**Memoria:** después de recorrer 52 pantallas cinco veces, 10,1 → 10,4 → 10,7 → 10,7 → 10,8 MB, con la misma cantidad de elementos y de escuchas. No se observan fugas.

## 3. Crecimiento de los datos

Se generaron campañas de prueba copiando la real, con sus vínculos.

**Cálculo del modelo** (Node 24, mediana en ms):

| Tamaño | Acontecimientos | Personas | Armar todo | Buscador global | Buscar en Sesiones | Grafo: centro y ubicación | Grafo: todo expandido | Ahora |
|---|---|---|---|---|---|---|---|---|
| ×1 | 97 | 55 | 28 | 0,6 | 0,2 | 0,06 | 0,8 | 0,5 |
| ×5 | 485 | 259 | 133 | 2,7 | 1,1 | 0,16 | 3,9 | 3,8 |
| ×10 | 970 | 514 | 268 | 7,0 | 2,2 | 0,36 | 11 | 12 |
| ×20 | 1.940 | 1.024 | 563 | 10,7 | 5,3 | 0,70 | 31 | 48 |

El armado crece en proporción a los datos y se hace una vez por idioma. **El grafo no es un problema:** ni con mil personas llega a 1 ms por centro.

**Página completa** (computadora, 1366×768):

| Tamaño | Lista en | Elementos en la Crónica | Tecla en Crónica | Tecla en Misiones | Abrir la Crónica |
|---|---|---|---|---|---|
| ×1 | 0,63 s | 1.978 | 18 | 12 | 36 |
| ×5 | 1,04 s | 8.778 | 34 | 45 | 63 |
| ×10 | 1,39 s | 17.278 | 50 | 79 | 113 |

Al ritmo actual (unos 9 acontecimientos por sesión registrada), ×5 equivale a unas 55 sesiones escritas.

## 4. Hallazgos

### PER-01 · Abrir el mapa en una computadora baja 15,4 MB
**P2 · Mejora · Carga de imágenes · Mapa**

- **Descripción:** la imagen completa se pide cuando el mapa se vería a más de 2.600 px. En una computadora eso pasa ya en la vista inicial (2.882 px a 1366×768), así que la «carga solo al acercar» casi nunca aplica. En el celular se pide con el primer toque de `+`.
- **Evidencia:** a 1366×768, `exandria-map.jpeg` se pide sin haber tocado nada. A 1,6 Mbps, 15,4 MB son unos 77 segundos (cálculo, no medición). En el celular con 4G lento, la vista previa de 818 KB terminó de bajar a los 9,3 s.
- **Pasos:** herramientas de desarrollo → Red → abrir `#/map` a 1366×768.
- **Esperado:** bajar una imagen acorde a lo que se ve. **Observado:** el original de 8100×5400.
- **Archivos:** [index.html:2889](../../index.html), `assets/exandria-map.jpeg`
- **Solución:** recomprimir en WebP o AVIF y agregar un tamaño intermedio (unos 4.800 px). Dejar el completo para el zoom máximo. Hay que comparar la calidad a simple vista antes de decidir.

### PER-02 · La primera visita es lenta en un celular con mala red
**P2 · Mejora · Carga inicial · Todas las secciones**

- **Descripción:** la carga va por etapas que se esperan entre sí: página → scripts → React → recién ahí se piden los datos.
- **Evidencia:** en 4G lento, el primer dibujo sale a 2,96 s y el contenido a 5,23 s. El LCP de 5,70 s supera los 4 s que Google considera «malo». La segunda visita tarda 0,75 s.
- **Pasos:** herramientas de desarrollo → Rendimiento, con 1,6 Mbps, 150 ms y procesador 4×, `#/now`.
- **Esperado:** contenido en menos de 4 s. **Observado:** 5,2–5,7 s.
- **Archivos:** [index.html](../../index.html) (`<head>` y `componentDidMount`)
- **Solución:** adelantar los pedidos de datos y de React con `<link rel="preload">`, para que se bajen a la vez que los scripts. No requiere cambiar la arquitectura. Hay que volver a medir para confirmar la ganancia.

### PER-03 · La Crónica dibuja todos los acontecimientos a la vez
**P3 · Mejora · Crecimiento · Crónica**

- **Evidencia:** 1.978 elementos hoy, 17.278 con diez veces los datos; abrirla pasa de 36 a 113 ms.
- **Pasos:** abrir `#/chronicle` con una campaña ×10. **Esperado:** costo estable. **Observado:** crece en proporción.
- **Archivos:** [index.html](../../index.html) (`_buildChronicle`)
- **Solución:** nada por ahora. Si la campaña supera unas 50 sesiones registradas, empezar con los días viejos plegados o usar `content-visibility: auto`.

### PER-04 · Mover el mapa redibuja toda la página
**P3 · Mejora · Renderizado · Mapa**

- **Evidencia:** 46 redibujos en 46 movimientos. El grafo hace lo mismo con cero. Hoy no se nota: 60 cuadros por segundo incluso con el procesador limitado.
- **Pasos:** contar las llamadas a `renderVals` al arrastrar. **Esperado:** mover solo la imagen. **Observado:** un cálculo completo por movimiento.
- **Archivos:** [index.html](../../index.html) (`MapViewport`, `_buildMap`)
- **Solución:** aplicar el desplazamiento directo al elemento, como hace el grafo, y actualizar el estado al soltar. Solo si se toca esa parte por otro motivo.

## 5. Límites

- No se midió el sitio publicado ni un teléfono real.
- Las mediciones ×5 y ×10 en navegador se corrieron junto con la de memoria; sirven para ver la tendencia.
- No se midió la memoria que ocupa la imagen de 15,4 MB una vez abierta. Sin comprimir son 8100×5400 píxeles, unos 175 MB por cálculo: conviene probarlo en un celular de gama baja.
