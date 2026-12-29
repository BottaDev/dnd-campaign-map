# Retratos de personajes

← [Volver al README](../README.md)

Cómo sumar el retrato de un personaje a la Crónica. **Ninguno es obligatorio**: quien no tiene retrato se ve como siempre, con el marco de su categoría y su símbolo o dos letras de su nombre.

## Paso a paso

1. **Prepará la imagen.** Cuadrada, con la cara centrada: se muestra dentro de un círculo, así que las esquinas no se ven. Que la cara tenga luz: en las listas mide unos 38 px, y una imagen casi negra se pierde sobre el fondo de la página.

   | | |
   |---|---|
   | Formato | WebP |
   | Tamaño | 512 × 512 px (el mínimo es 256 × 256) |
   | Peso | hasta 40 KB |

   Para convertirla sirve cualquier editor que exporte WebP, por ejemplo [Squoosh](https://squoosh.app/), que funciona en el navegador. Con calidad 75 u 80 suele alcanzar.

2. **Ponele de nombre el `id` del personaje** y guardala en `assets/portraits/` (creá la carpeta si todavía no existe). El `id` es el que figura en `data/npcs.json` o `data/characters.json`; también es la última parte de la dirección de su ficha: `#/characters/character/pike` → `assets/portraits/pike.webp`.

3. **Anotala en los datos**, en la entrada de ese personaje:

   ```json
   {
     "id": "pike",
     "name": "Pike Trickfoot",
     "portrait": "assets/portraits/pike.webp",
     "portraitCredit": "Nombre de quien la hizo, CC BY 4.0"
   }
   ```

   La ruta va sin `/` adelante y sin `https://`. El ejemplo muestra solo los campos que importan acá: no borres los demás.

4. **Escribí el crédito y la licencia** en `portraitCredit`: quién la hizo y con qué permiso se usa (*CC BY 4.0*, *CC0*, *con permiso de la autora*, *hecha para esta campaña*). Se lee al pie de la ficha del personaje: «Retrato: …».

5. **Revisala:**

   ```
   node tools/validate-data.js
   ```

   Si el archivo no existe, es un error. Si no es WebP, no es cuadrada, mide menos de 256 px, pesa más de 40 KB o le falta el crédito, es un aviso: la página funciona igual, pero conviene corregirlo.

6. **Miralo en la página** (`npx serve -p 5500 .` y abrí `http://localhost:5500/#/characters`): en la *Galería*, en la *Lista* y en su ficha.

No hace falta tocar nada más: ni `sw.js` ni el código. El Taller del Cronista no edita estos dos campos, pero los conserva cuando cambiás otra cosa del mismo personaje.

## Dónde se ve

- **NPC, deidades, criaturas y facciones:** en todas partes: la sección Personajes, su ficha, las etiquetas con su nombre y el grafo de relaciones. El marco de su categoría sigue a la vista alrededor: el aro con puntas de una deidad, el rombo de una criatura, el estandarte de una facción.
- **Los cuatro del grupo:** su símbolo de clase (`sealImg`) no cambia. Si alguna vez les ponés `portrait`, se usa solo en las figuras grandes (la *Galería*, la vista *Detallada* y su ficha); en el mapa, las listas y las etiquetas sigue su símbolo.

## Si no hay retrato, o no carga

El marco y el símbolo (o las letras) están siempre dibujados debajo. Si la imagen no llega, porque no hay conexión o el nombre está mal escrito, se ve eso mismo, en el mismo lugar y sin que nada se mueva. Las imágenes se piden recién cuando están por aparecer en pantalla.

## Qué no usar

- Imágenes encontradas en internet, capturas de la serie, arte oficial o *fan art* sin permiso escrito de quien lo hizo. Que esté publicado no quiere decir que se pueda usar.
- Fotos de personas reales sin su permiso.
- Enlaces a imágenes de otros sitios: el archivo tiene que estar en `assets/portraits/`.
- Un retrato «parecido» para alguien cuyo aspecto nadie contó en la mesa: mejor su símbolo.
