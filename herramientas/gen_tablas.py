# Regenera las diapositivas con tablas largas (Tablas II, III, IV y las tablas de canales VI a IX).
# Uso opcional: python3 herramientas/gen_tablas.py   (solo si cambias alguna cifra aquí). Todas las cifras son de Dell (2010).
import os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'diapositivas')

def stars(s):
    return {'***': 3, '**': 2, '*': 1, '': 0}[s]

def num(v, d=3):
    s = f'{abs(v):.{d}f}'
    return ('−' if v < 0 else '+' if v > 0 else '') + s

def cell(c, cls=''):
    """c = (coef, stars) or None"""
    if c is None:
        return f'<td class="na {cls}">·</td>'
    v, st = c
    return f'<td class="s{stars(st)} {cls}">{num(v)}<sup>{st}</sup></td>'

# ------------------------------------------------------------------ Table II (coef, se, stars)
T2 = {
    'A': [(-0.284, 0.198, ''), (-0.216, 0.207, ''), (-0.331, 0.219, ''), (0.070, 0.043, ''), (0.084, 0.046, '*'), (0.087, 0.048, '*'), (0.114, 0.049, '**')],
    'B': [(-0.337, 0.087, '***'), (-0.307, 0.101, '***'), (-0.329, 0.096, '***'), (0.080, 0.021, '***'), (0.078, 0.022, '***'), (0.078, 0.024, '***'), (0.063, 0.032, '*')],
    'C': [(-0.277, 0.078, '***'), (-0.230, 0.089, '**'), (-0.224, 0.092, '**'), (0.073, 0.023, '***'), (0.061, 0.022, '***'), (0.064, 0.023, '***'), (0.055, 0.030, '*')],
}
PANEL = {'A': 'A · cúbico en longitud y latitud', 'B': 'B · cúbico en distancia a Potosí', 'C': 'C · cúbico en distancia a la frontera'}
rows = ''
for p in 'ABC':
    co = ''.join(f'<td class="cf s{stars(s)}" data-term="{p}{j + 1}"><b>{num(v)}<sup>{s}</sup></b><small>({se:.3f})</small></td>' for j, (v, se, s) in enumerate(T2[p]))
    rows += f'<tr><th class="pn2">{PANEL[p]}</th>{co}</tr>'
t2table = f'''<table class="t2r">
      <thead>
        <tr class="g"><th></th><th colspan="3" class="gc">Log del consumo equivalente del hogar, 2001</th><th colspan="4" class="gs">Retraso en talla, escolares de 6 a 9 años, 2005</th></tr>
        <tr class="b"><th>Muestra</th><th>&lt; 100 km</th><th>&lt; 75 km</th><th>&lt; 50 km</th><th>&lt; 100 km</th><th>&lt; 75 km</th><th>&lt; 50 km</th><th>Distritos limítrofes</th></tr>
        <tr class="n"><th></th><th>(1)</th><th>(2)</th><th>(3)</th><th>(4)</th><th>(5)</th><th>(6)</th><th>(7)</th></tr>
      </thead>
      <tbody>{rows}
        <tr class="ft"><th>Distritos (grupos)</th><td>71</td><td>60</td><td>52</td><td>289</td><td>239</td><td>185</td><td>63</td></tr>
        <tr class="ft"><th>Observaciones</th><td>1,478</td><td>1,161</td><td>1,013</td><td>158,848</td><td>115,761</td><td>100,446</td><td>37,421</td></tr>
      </tbody>
    </table>'''

tabla2 = '''<section class="slide page" id="tabla2" data-title="Tabla II, celda por celda" data-hl='["","B3","B6","A3 B3","A4 A5 A6 A7 B4 B5 B6 B7 C4 C5 C6 C7"]'>
  <h1>Tabla II, celda por celda: el resultado principal</h1>
  <div class="t2wrap" style="margin-top:24px">
    <div class="t2left">
      @@T2@@
      <p class="tiny" style="margin-top:10px">Errores estándar agrupados por distrito entre paréntesis. *** significativo al 1%, ** al 5%, * al 10%. Todas las regresiones incluyen altitud, pendiente y efectos fijos de tramo; las de consumo, además, la composición del hogar.</p>
    </div>
    <div class="t2side">
      <div data-at="0">
        <h3>Cómo se lee</h3>
        <p>Cada celda es un <b>γ</b> estimado en una regresión distinta.</p>
        <p><b>Filas:</b> cómo se ajusta la geografía, los tres f(·) de Dell.</p>
        <p><b>Columnas:</b> qué resultado y qué franja de distancia a la línea.</p>
        <p class="small">La columna (7) usa solo distritos que tocan la frontera, sin polinomio de distancia.</p>
      </div>
      <div data-at="1">
        <p class="kick2">Panel B, columna (3)</p>
        <p class="bignum mita">−0.329<sup>***</sup></p>
        <p>Es un cambio en el <b>logaritmo</b> del consumo. Para leerlo en porcentaje:</p>
        <div class="eq" data-tex="100\\,(e^{-0.329}-1)=100\\,(0.720-1)=-28.0\\%"></div>
        <p class="answer2">Los hogares de distritos mita consumen <b>28.0% menos</b> que sus vecinos exentos.</p>
      </div>
      <div data-at="2">
        <p class="kick2">Panel B, columna (6)</p>
        <p class="bignum mita">+0.078<sup>***</sup></p>
        <p>El resultado vale 0 o 1, así que γ es un cambio en la probabilidad:</p>
        <div class="eq" data-tex="100\\times 0.078=7.8\\ \\text{puntos porcentuales}"></div>
        <p class="answer2"><b>7.8 puntos porcentuales más</b> de retraso en talla. Con una media regional de 40%, es casi una quinta parte más.</p>
      </div>
      <div data-at="3">
        <p class="kick2">Columna (3): panel A frente a panel B</p>
        <div class="ab">
          <div><span>A(3)</span><b>−0.331</b><i>error 0.219</i><em>t = −1.51</em><u class="ns">no significativo</u></div>
          <div><span>B(3)</span><b>−0.329</b><i>error 0.096</i><em>t = −3.43</em><u>significativo al 1%</u></div>
        </div>
        <p>Los coeficientes son casi iguales; los errores estándar, no. <b>No cambia el efecto, cambia la precisión.</b> La propia tabla explica por qué cambia la significancia.</p>
      </div>
      <div data-at="4">
        <h3>La tabla completa</h3>
        <p><b>Consumo:</b> B y C son significativos en las tres franjas; A no lo es en ninguna, con coeficientes parecidos.</p>
        <p><b>Talla:</b> 11 de los 12 coeficientes son significativos, de +5.5 a +11.4 puntos.</p>
        <p class="small">Todos los signos apuntan al mismo lado: menos consumo y más retraso en talla en la ex mita.</p>
      </div>
    </div>
  </div>
  <aside class="notes">
    <p>Le doy tiempo a esta tabla. Paso 1: cómo se lee. Cada celda es un γ de una regresión distinta; las filas son los tres ajustes geográficos y las columnas, el resultado y la franja.</p>
    <p>Paso 2: B(3) = −0.329. Como el consumo está en logaritmos: e elevado a −0.329 da 0.720; menos 1, por 100: −28.0%. Los hogares mita consumen 28% menos.</p>
    <p>Paso 3: B(6) = +0.078. El retraso en talla es 0 o 1, así que son 7.8 puntos porcentuales más; con media de 40%, casi una quinta parte más.</p>
    <p>Paso 4: A(3) y B(3) son casi iguales, −0.331 y −0.329, pero sus errores son 0.219 y 0.096. t = −1.51 frente a −3.43. Por eso A no es significativo y B sí.</p>
    <p>Paso 5: la tabla completa. Errata del artículo: el texto dice «0.055 a 0.114 puntos porcentuales»; son 5.5 a 11.4 puntos.</p>
  </aside>
</section>
'''
open(os.path.join(P, 'tabla2.html'), 'w').write(tabla2.replace('@@T2@@', t2table))

# ------------------------------------------------------------------ Table III (cols 1-7), coefficient and stars
T3 = [
    ('A', 'Lineal', [(-0.294, '***'), (-0.199, ''), (-0.143, ''), (0.064, '***'), (0.054, '**'), (0.062, '**'), (0.068, '**')]),
    ('A', 'Cuadrático', [(-0.151, ''), (-0.247, ''), (-0.361, ''), (0.073, '*'), (0.091, '**'), (0.106, '**'), (0.087, '**')]),
    ('A', 'Cuártico', [(-0.392, '*'), (-0.324, ''), (-0.342, ''), (0.073, ''), (0.072, ''), (0.057, ''), (0.104, '**')]),
    ('B', 'Lineal', [(-0.297, '***'), (-0.273, '***'), (-0.220, '**'), (0.050, '**'), (0.048, '**'), (0.049, '**'), (0.071, '**')]),
    ('B', 'Cuadrático', [(-0.345, '***'), (-0.262, '***'), (-0.309, '***'), (0.072, '***'), (0.064, '***'), (0.072, '***'), (0.060, '*')]),
    ('B', 'Cuártico', [(-0.331, '***'), (-0.310, '***'), (-0.330, '***'), (0.078, '***'), (0.075, '***'), (0.071, '***'), (0.053, '*')]),
    ('B', 'Lineal, distinto por lado', [(-0.307, '***'), (-0.280, '***'), (-0.227, '**'), (0.051, '**'), (0.048, '**'), (0.043, '*'), (0.076, '***')]),
    ('B', 'Cuadrático, distinto por lado', [(-0.264, '***'), (-0.177, '*'), (-0.285, '**'), (0.033, ''), (0.027, ''), (0.039, '*'), (0.036, '')]),
    ('C', 'Lineal', [(-0.299, '***'), (-0.227, '**'), (-0.223, '**'), (0.072, '***'), (0.060, '***'), (0.058, '**'), (0.056, '*')]),
    ('C', 'Cuadrático', [(-0.277, '***'), (-0.227, '**'), (-0.224, '**'), (0.072, '***'), (0.060, '***'), (0.061, '***'), (0.056, '*')]),
    ('C', 'Cuártico', [(-0.251, '***'), (-0.229, '**'), (-0.246, '***'), (0.073, '***'), (0.064, '***'), (0.063, '***'), (0.055, '*')]),
    ('C', 'Lineal, distinto por lado', [(-0.301, '*'), (-0.277, ''), (-0.385, '*'), (0.082, ''), (0.087, ''), (0.095, ''), (0.132, '**')]),
    ('C', 'Cuadrático, distinto por lado', [(-0.351, ''), (-0.505, ''), (-0.295, ''), (0.140, '*'), (0.132, ''), (0.136, ''), (0.121, '*')]),
    ('M', 'Sin polinomio', [(-0.294, '***'), (-0.288, '***'), (-0.227, '**'), (0.057, '**'), (0.048, '*'), (0.049, '*'), (0.055, '*')]),
]
GNAME = {'A': 'Longitud y latitud', 'B': 'Distancia a Potosí', 'C': 'Distancia a la frontera', 'M': 'MCO'}
cons_sig = sum(1 for _, _, cs in T3 for v, s in cs[:3] if s)
st_sig = sum(1 for _, _, cs in T3 for v, s in cs[3:] if s)
assert all(v < 0 for _, _, cs in T3 for v, s in cs[:3]) and all(v > 0 for _, _, cs in T3 for v, s in cs[3:])
body3 = ''
seen = {}
for g, name, cs in T3:
    n = sum(1 for x in T3 if x[0] == g)
    lead = f'<th class="grp g{g}" rowspan="{n}"><span>{GNAME[g]}</span></th>' if g not in seen else ''
    seen[g] = 1
    body3 += f'<tr>{lead}<th class="spec">{name}</th>' + ''.join(cell(c, 'cs' if j < 3 else 'ss') for j, c in enumerate(cs)) + '</tr>'
grid3 = f'''<table class="grid">
          <thead><tr class="g"><th colspan="2"></th><th colspan="3">Consumo, 2001</th><th colspan="4">Retraso en talla, 2005</th></tr>
          <tr><th colspan="2">Forma de f(·)</th><th>&lt;100</th><th>&lt;75</th><th>&lt;50</th><th>&lt;100</th><th>&lt;75</th><th>&lt;50</th><th>Limítr.</th></tr></thead>
          <tbody>{body3}</tbody></table>'''

# ------------------------------------------------------------------ Table IV (50 km): rows = checks, cols = consumption A B C | stunting A B C
T4c = {  # consumption cols 1-7
    'A': [(-0.331, ''), (-0.202, ''), (-0.465, '**'), (-0.281, ''), (-0.322, ''), (-0.326, ''), (-0.223, '')],
    'B': [(-0.329, '***'), (-0.282, '***'), (-0.450, '***'), (-0.354, '***'), (-0.376, '***'), (-0.328, '***'), (-0.263, '***')],
    'C': [(-0.224, '**'), (-0.195, '***'), (-0.333, '***'), (-0.255, '**'), (-0.217, '**'), (-0.224, '**'), (-0.161, '*')],
}
T4s = {  # stunting cols 8-12: baseline, Cusco, estates, rivers, migration
    'A': [(0.087, '*'), (0.147, '***'), (0.093, '*'), (0.090, '*'), (0.069, '')],
    'B': [(0.078, '***'), (0.146, '***'), (0.077, '***'), (0.081, '***'), (0.060, '**')],
    'C': [(0.064, '***'), (0.132, '***'), (0.066, '***'), (0.065, '***'), (0.046, '*')],
}
CHECKS = [('Base (Tabla II)', 0, 0, 'la misma muestra de 50 km'), ('Controla por etnia', 1, None, 'hogar que habla lengua indígena'), ('Incluye Cusco', 2, 1, 'agrega Cusco metropolitano'),
          ('Sin haciendas reales incas', 3, 2, 'quita distritos con haciendas del Inca'), ('Sin tramos de río', 4, 3, 'quita la frontera formada por ríos'),
          ('Equivalencia flexible', 5, None, 'otra forma de contar adultos'), ('Migración', 6, 4, 'quita el 4.8% mejor de los exentos')]
body4 = ''
for name, ci, si, desc in CHECKS:
    cs = [T4c[p][ci] for p in 'ABC']
    ss = [T4s[p][si] if si is not None else None for p in 'ABC']
    body4 += f'<tr><th class="spec">{name}<small>{desc}</small></th>' + ''.join(cell(c, 'cs') for c in cs) + ''.join(cell(c, 'ss') for c in ss) + '</tr>'
c4 = sum(1 for p in 'ABC' for v, s in T4c[p] if s)
s4 = sum(1 for p in 'ABC' for v, s in T4s[p] if s)
grid4 = f'''<table class="grid g4">
          <thead><tr class="g"><th></th><th colspan="3">Consumo, 2001</th><th colspan="3">Retraso en talla, 2005</th></tr>
          <tr><th>Qué cambia</th><th>A</th><th>B</th><th>C</th><th>A</th><th>B</th><th>C</th></tr></thead>
          <tbody>{body4}</tbody></table>'''

key = '''<div class="sigkey"><span><i class="s3"></i>al 1%</span><span><i class="s2"></i>al 5%</span><span><i class="s1"></i>al 10%</span><span><i class="s0"></i>no significativo</span></div>'''
robustez = f'''<section class="slide page" id="robustez" data-title="Qué resultados resisten los cambios de muestra y ajuste">
  <h1>Qué resultados resisten los cambios de muestra y ajuste</h1>
  <div class="tabset" data-steptabs="t3,t4" style="margin-top:18px">
    <div class="tabs" role="group" aria-label="Tabla">
      <button data-tab="t3" aria-pressed="true"><b>Tabla III</b> cambia la forma de ajustar la geografía</button>
      <button data-tab="t4" aria-pressed="false"><b>Tabla IV</b> cambia la muestra, los controles o la medición</button>
    </div>
    <div class="pane on" data-pane="t3">
      <div class="gridwrap">
        {grid3}
        <div class="stack" style="gap:14px">
          {key}
          <p class="small">Cada celda es el γ de una regresión. Las tres formas base están en la Tabla II; aquí se cambia el grado del polinomio, se deja que cambie a cada lado o se quita.</p>
          <div class="tally"><b class="num">{st_sig}</b><span>de 56 coeficientes de talla son significativos</span></div>
          <div class="tally"><b class="num">{cons_sig}</b><span>de 42 coeficientes de consumo son significativos</span></div>
          <p>Ningún coeficiente cambia de signo. <b>La talla resiste casi todo;</b> el consumo pierde precisión cuando el polinomio en longitud y latitud se vuelve más flexible.</p>
        </div>
      </div>
    </div>
    <div class="pane" data-pane="t4">
      <div class="gridwrap">
        {grid4}
        <div class="stack" style="gap:14px">
          {key}
          <p class="small">Franja de 50 km. Cada fila cambia una cosa de la base; A, B y C son los tres ajustes geográficos.</p>
          <div class="tally"><b class="num">{c4 + s4}</b><span>de {3 * 7 + 3 * 5} coeficientes son significativos; todos los de los paneles B y C</span></div>
          <p><b>Incluir Cusco agranda el efecto</b> (−0.450 en B): excluirlo era conservador.</p>
          <p><b>Migración:</b> la inmigración es 4.8% mayor en los exentos; aun quitando el 4.8% de hogares exentos con más consumo, el efecto sigue: −0.263 en B.</p>
        </div>
      </div>
    </div>
  </div>
  <aside class="notes">
    <p>Dos botones. Tabla III: cambia la forma de ajustar la geografía: lineal, cuadrático, cuártico, distinto a cada lado de la frontera, o sin polinomio. Las celdas más oscuras son las más significativas. En talla, {st_sig} de 56 son significativas; en consumo, {cons_sig} de 42. Ninguna cambia de signo.</p>
    <p>Paso 2, Tabla IV: cambia la muestra, los controles o la medición: controlar por etnia, incluir Cusco, quitar haciendas reales incas o tramos de río, medir la equivalencia de otra forma, y la prueba de migración. Los paneles B y C son significativos en todas; el panel A pierde precisión en consumo, como en la Tabla II.</p>
  </aside>
</section>
'''''
open(os.path.join(P, 'robustez.html'), 'w').write(robustez)

# ------------------------------------------------------------------ channel tables: measure, year, unit, A, B, C, mean, n
def ficha(rows, hl=None, cap=''):
    out = '<table class="ficha"><thead><tr><th>Qué midió</th><th>Año</th><th>Unidad</th><th>A<small>lon–lat</small></th><th>B<small>Potosí</small></th><th>C<small>frontera</small></th><th>Media</th></tr></thead><tbody>'
    for i, r in enumerate(rows):
        name, year, unit, est, mean, n = r[:6]
        key = r[6] if len(r) > 6 else ''
        attrs = f' data-row="{key}"' if key else ''
        cells = ''
        for j, (v, se, s, d) in enumerate(est):
            tag = f' data-term="{key}{"ABC"[j]}"' if key else ''
            cells += f'<td class="s{stars(s)}"{tag}><b>{num(v, d)}<sup>{s}</sup></b><small>({se:.{d}f})</small></td>'
        out += f'<tr style="--i:{i}"{attrs}><th>{name}<small>{n}</small></th><td>{year}</td><td class="u">{unit}</td>{cells}<td class="mean">{mean}</td></tr>'
    out += '</tbody></table>'
    if cap:
        out += f'<p class="tiny" style="margin-top:6px">{cap}</p>'
    return out

hac = ficha([
    ('Haciendas por distrito', '1689', 'número', [(-12.683, 3.221, '***', 1), (-10.316, 2.057, '***', 1), (-11.336, 2.074, '***', 1)], '6.5', '74 distritos', 'h1689'),
    ('Haciendas por cada 1,000 habitantes', '1689', 'número', [(-6.453, 2.490, '**', 1), (-7.570, 1.478, '***', 1), (-8.516, 1.665, '***', 1)], '5.3', '74 distritos', 'h1689b'),
    ('Tributarios rurales que viven en haciendas', 'ca. 1845', 'proporción', [(-0.127, 0.067, '*', 3), (-0.204, 0.082, '**', 3), (-0.212, 0.060, '***', 3)], '0.135', '81 distritos', 'h1845'),
    ('Población rural que vive en haciendas', '1940', 'proporción', [(-0.066, 0.086, '', 3), (-0.143, 0.051, '***', 3), (-0.120, 0.045, '***', 3)], '0.263', '119 distritos', 'h1940'),
    ('Gini de la tierra', '1994', 'índice de 0 a 1', [(0.078, 0.053, '', 3), (0.107, 0.036, '***', 3), (0.124, 0.033, '***', 3)], '0.783', '181 distritos', 'h1994'),
], cap='Tabla VI, franja de 50 km; errores estándar entre paréntesis. Fuentes: Villanueva Urteaga (1982), Peralta Ruiz (1991), Dirección de Estadística (1944) e INEI (1994).')
edu = ficha([
    ('Alfabetismo', '1876', 'proporción de la población', [(-0.015, 0.012, '', 3), (-0.020, 0.007, '***', 3), (-0.022, 0.006, '***', 3)], '0.036', '95 distritos', 'e1876'),
    ('Años promedio de escuela', '1940', 'años', [(-0.265, 0.177, '', 3), (-0.181, 0.078, '**', 3), (-0.209, 0.076, '***', 3)], '0.470', '118 distritos', 'e1940'),
    ('Años de escuela de cada persona', '2001', 'años', [(-1.479, 0.872, '*', 3), (-0.341, 0.451, '', 3), (-0.111, 0.429, '', 3)], '4.457', '4,038 personas, 52 distritos', 'e2001'),
], cap='Tabla VII, franja de 50 km. Censos de 1876 y 1940; ENAHO 2001.')
roads = ficha([
    ('Red vial local', '2006', 'metros por km²', [(0.464, 18.575, '', 1), (-1.522, 12.101, '', 1), (0.535, 12.227, '', 1)], '85.3', '185 distritos', 'r1'),
    ('Red vial regional', '2006', 'metros por km²', [(-29.276, 16.038, '*', 1), (-32.644, 8.988, '***', 1), (-35.831, 9.386, '***', 1)], '33.6', '185 distritos', 'r2'),
    ('Red regional asfaltada o afirmada', '2006', 'metros por km²', [(-22.426, 12.178, '*', 1), (-30.698, 8.155, '***', 1), (-32.458, 8.638, '***', 1)], '22.5', '185 distritos', 'r3'),
], cap='Tabla VIII, franja de 50 km. Red vial del Ministerio de Transportes (2006); longitud de cada tipo de camino dentro del distrito, dividida entre su superficie.')
mkt = ficha([
    ('Fuerza laboral en la agricultura', '1993', 'proporción', [(0.211, 0.140, '', 3), (0.101, 0.061, '', 3), (0.092, 0.054, '*', 3)], '0.697', '179 distritos', 'm1'),
    ('Hogar agrícola que vende parte de su cosecha', '1994', 'probabilidad', [(-0.074, 0.036, '**', 3), (-0.208, 0.030, '***', 3), (-0.225, 0.032, '***', 3)], '0.173', '160,990 hogares, 178 distritos', 'm2'),
    ('Algún miembro trabaja fuera de la finca', '1994', 'probabilidad', [(-0.013, 0.032, '', 3), (-0.033, 0.020, '', 3), (-0.038, 0.018, '**', 3)], '0.245', '183,596 hogares', 'm3'),
], cap='Tabla IX, franja de 50 km. Censo de Población de 1993 y Censo Agropecuario de 1994.')
for name, html in [('ficha_hac', hac), ('ficha_edu', edu), ('ficha_roads', roads), ('ficha_mkt', mkt)]:
    open(os.path.join(P, '_' + name + '.html'), 'w').write(html)
print('tabla2, robustez and fichas written; T3 sig cons', cons_sig, 'stunt', st_sig, '; T4 sig', c4, s4)
