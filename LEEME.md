# Exposición: Dell (2010), *The Persistent Effects of Peru's Mining Mita*

Presentación HTML5 para el curso Diseño y Evaluación de Políticas Públicas (grupo B).
El código fuente está repartido en varios archivos. Un script de compilación los une en **un solo archivo HTML** que funciona sin internet.

## Qué necesitas

- **Node.js 18 o más reciente** (https://nodejs.org). Es lo único obligatorio.
- Python 3, solo si quieres regenerar las tablas largas (opcional).
- Google Chrome o Edge, solo para las herramientas de prueba y miniaturas (opcional).

## Compilar

Abre una terminal en esta carpeta y escribe:

```
npm install
npm run build
```

`npm install` descarga las dependencias en `node_modules/`; se hace una sola vez y necesita internet.
`npm run build` tarda unos segundos y produce:

- `offline/Exposicion_mita_Dell_2010.html`: el archivo para exponer. Ábrelo con doble clic en Chrome; no necesita internet.
- `dist/`: la misma presentación en carpeta (index.html, app.js, data.js, img/), para subirla a un servidor.

Cada vez que cambies algo, vuelve a correr `npm run build`.

## Cómo está organizado

```
build.mjs                 compila todo (lee los pasos comentados dentro)
src/
  orden.json              orden de las diapositivas (por su id)
  diapositivas/<id>.html  una diapositiva por archivo, con sus notas del orador
  diapositivas/_ficha_*   tablas de los canales (las inserta <!--INCLUDE _ficha_hac-->)
  shell.html              estructura de la página: barra de herramientas, paneles, iconos
  style.css               todo el diseño, incluido el tema oscuro
  main.js                 navegación, pasos, animaciones, barra, presentador, láser, capas del mapa
  map3d.js                mapa 3D con Three.js (relieve, líneas, franjas, capitales, brújula)
  charts.js               gráficos SVG (balance, Tabla II, plano lon–lat, minimapas, etc.)
  pops.html               ventanas emergentes (las tarjetas con +)
data/                     datos y texturas del mapa, preparados con los archivos SIG de la réplica de Dell
assets/                   fotos y fondo de la carátula
miniaturas/               imágenes pequeñas de cada diapositiva para la vista general
herramientas/             scripts opcionales (ver abajo)
```

## Editar diapositivas

- **Cambiar un texto:** abre `src/diapositivas/<id>.html`, edita y compila. El id está en el nombre del archivo; por ejemplo, la de los dos recorridos de datos es `medidas.html` y la de fórmulas es `formulas.html`.
- **Notas del orador:** están al final de cada diapositiva, dentro de `<aside class="notes">`.
- **Agregar una diapositiva:** crea `src/diapositivas/mi-id.html` con `<section class="slide page" id="mi-id" data-title="Título">…</section>` y agrega `"mi-id"` en `src/orden.json` donde quieras que aparezca. Luego corre `npm run miniaturas` y `npm run build`.
- **Quitar o mover una diapositiva:** edita `src/orden.json`.

Atributos que controlan los pasos y animaciones dentro de una diapositiva:

| Atributo | Qué hace |
|---|---|
| `data-step="2"` | el elemento aparece en el paso 2 y se queda |
| `data-at="0,1"` | el elemento se ve solo en esos pasos (sirve para reemplazar textos) |
| `data-a="rise"` y `style="--d:300ms"` | animación de entrada y su retraso: rise, pop, left, right, fade, blur, wipe, draw, spin… |
| `data-count="185"` | el número cuenta desde 0 al aparecer |
| `data-hl='["","t-g"]'` | en cada paso resalta las partes de la ecuación (o celdas de tabla) con ese id |
| `data-map='[{…},{…}]'` | estado del mapa 3D en cada paso (vista, capas, franjas); ver ejemplos en `tratamiento.html` |
| `<div class="eq" data-tex="…"></div>` | ecuación en LaTeX; se dibuja al compilar |

Las diapositivas con mapa usan `class="slide plate"`; las de página completa, `class="slide page"`.

## Herramientas opcionales

```
npm run probar       recorre todas las diapositivas y pasos del archivo compilado y avisa si hay errores
npm run miniaturas   vuelve a sacar las miniaturas (después, npm run build)
npm run tablas       regenera tabla2, robustez y las tablas de canales desde herramientas/gen_tablas.py
```

`probar` y `miniaturas` buscan Chrome o Edge en su ubicación habitual. Si no lo encuentran, indica la ruta en la variable `CHROME`.
En Windows, si `npm run tablas` no encuentra `python3`, usa `python herramientas/gen_tablas.py`.
`herramientas/mita_poly.py` rehace el polígono de la zona mita; solo hace falta si tienes la carpeta de réplica de Dell y geopandas.

## Fuentes de los datos

Todas las cifras de las tablas vienen de Dell (2010), *Econometrica* 78(6), y de su suplemento (Tabla A1).
Los mapas se dibujaron con los archivos SIG de la réplica publicada por la autora.
