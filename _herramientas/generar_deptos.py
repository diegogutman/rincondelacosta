#!/usr/bin/env python3
"""Genera las páginas de cada departamento (/departamento-N-personas/).

Fuente única de datos:
  - index.html: título, descripción, distribución y comodidades de cada tarjeta;
    encabezado, contacto, pie, botón de WhatsApp y visor de fotos.
  - script.js: GALERIAS (fotos y descripción de cada una).
  - TEXTOS (abajo): texto propio de cada página, para ampliar más adelante.

Uso: python3 _herramientas/generar_deptos.py   (desde la raíz del repo)
Como el sitio usa .nojekyll, esta carpeta se publica igual; robots.txt la excluye de Google.
"""
import html
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITIO = "https://rincondelacosta.com"
DEPTOS = ["2", "4", "6"]

# Texto propio de cada página. Ampliar con datos reales de cada departamento.
TEXTOS = {
    "2": "Un departamento cómodo para dos, pensado para descansar después de la playa: cama matrimonial, cocina con heladera y horno, mesa de comedor y baño con ducha. Tiene acceso al patio con parrilla, ideal para un asado al aire libre.",
    "4": "Un departamento para familias o grupos chicos, con dormitorio con cama matrimonial y cucheta, cocina comedor equipada, TV en el dormitorio y baño con ducha. Tiene acceso al patio con parrilla.",
    "6": "El más amplio, en dos niveles: en el entrepiso hay una cama matrimonial y una cama de una plaza, y en planta baja una cucheta y otra cama. Tiene cocina comedor con mesa para todos y baño con ducha, y acceso al patio con parrilla.",
}

index = (RAIZ / "index.html").read_text(encoding="utf-8")
script = (RAIZ / "script.js").read_text(encoding="utf-8")


def tomar(patron, texto=index):
    m = re.search(patron, texto, re.S)
    if not m:
        raise SystemExit(f"No encontré en index.html: {patron[:60]}")
    return m.group(0)


def limpio(fragmento):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", fragmento)).strip()


# ---- Galerías desde script.js ----
bloque = tomar(r"const GALERIAS = \{.*?\n\};", script)
GALERIAS = {
    n: re.findall(r'\["([^"]+)",\s*"([^"]+)"\]', cuerpo)
    for n, cuerpo in re.findall(r"(\d+): \[(.*?)\n  \]", bloque, re.S)
}

# ---- Datos de cada tarjeta desde index.html ----
DATOS = {}
for n in DEPTOS:
    card = tomar(rf'<article class="card[^"]*" data-depto="{n}">.*?</article>')
    DATOS[n] = {
        "desc": limpio(tomar(r'<p class="card-desc">.*?</p>', card)),
        "dist": tomar(r'<ul class="dist".*?</ul>', card),
        "chips": re.findall(r"<li>([^<]+)</li>", tomar(r'<ul class="chips".*?</ul>', card)),
    }

# ---- Bloques compartidos ----
encabezado = tomar(r'<header class="nav">.*?</header>')
encabezado = re.sub(r'href="#(departamentos|comodidades|ubicacion)"', r'href="/#\1"', encabezado)
contacto = tomar(r'<section id="contacto".*?</section>')
pie = tomar(r'<footer class="footer">.*?</footer>')
flotante = tomar(r'<a class="wa-float".*?</a>')
visor = tomar(r'<div class="lightbox".*?</figure>.*?</div>')
version = re.search(r'script\.js\?v=([\w-]+)', index).group(1)
css_version = re.search(r'styles\.css\?v=([\w-]+)', index).group(1)


def url(n):
    return f"/departamento-{n}-personas/"


def pagina(n):
    d, fotos = DATOS[n], GALERIAS[n]
    nombre = f"Departamento para {n} personas"
    titulo = f"{nombre} en Santa Clara del Mar | Rincón de la Costa"
    descripcion = f"{nombre} en alquiler temporario en Santa Clara del Mar, a 10 cuadras del mar. {d['desc']} Wifi, cable y patio con parrilla."
    canonica = SITIO + url(n)
    portada = f"{SITIO}/img/{fotos[0][0]}"

    datos_ld = [
        {
            "@context": "https://schema.org",
            "@type": "Apartment",
            "@id": canonica + "#departamento",
            "name": f"{nombre} · Rincón de la Costa",
            "description": f"{nombre} en alquiler temporario en Santa Clara del Mar. {TEXTOS[n]}",
            "url": canonica,
            "image": [f"{SITIO}/img/{a}" for a, _ in fotos],
            "occupancy": {"@type": "QuantitativeValue", "maxValue": int(n)},
            "petsAllowed": True,
            "amenityFeature": [
                {"@type": "LocationFeatureSpecification", "name": c, "value": True} for c in d["chips"]
            ],
            "address": {
                "@type": "PostalAddress",
                "addressLocality": "Santa Clara del Mar",
                "addressRegion": "Buenos Aires",
                "postalCode": "7609",
                "addressCountry": "AR",
            },
            "geo": {"@type": "GeoCoordinates", "latitude": -37.825866, "longitude": -57.51199},
            "containedInPlace": {"@id": SITIO + "/#alojamiento"},
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITIO + "/"},
                {"@type": "ListItem", "position": 2, "name": nombre, "item": canonica},
            ],
        },
    ]
    ld = "\n".join(
        f'  <script type="application/ld+json">\n{json.dumps(x, ensure_ascii=False, indent=2)}\n  </script>'
        for x in datos_ld
    )

    galeria = "\n".join(
        f'        <li><button type="button" data-foto="{i}" aria-label="Ampliar foto {i + 1} de {len(fotos)}: {html.escape(t)}">'
        f'<img src="/img/{a}" alt="{html.escape(t)} del departamento para {n} personas en Santa Clara del Mar" '
        f'width="960" height="1280" loading="{"eager" if i < 2 else "lazy"}"></button></li>'
        for i, (a, t) in enumerate(fotos)
    )
    chips = "".join(f"<li>{html.escape(c)}</li>" for c in d["chips"])
    otros = "\n".join(
        f'''        <li><a class="otro" href="{url(m)}">
          <img src="/img/{GALERIAS[m][0][0]}" alt="" width="960" height="1280" loading="lazy">
          <span><strong>Departamento para {m} personas</strong>{html.escape(DATOS[m]["desc"])}</span>
        </a></li>'''
        for m in DEPTOS if m != n
    )
    form = contacto.replace(f'<option value="{n}">', f'<option value="{n}" selected>')

    return f"""<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{titulo}</title>
  <meta name="description" content="{html.escape(descripcion)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#0e6e8c">
  <link rel="canonical" href="{canonica}">

  <meta property="og:type" content="website">
  <meta property="og:locale" content="es_AR">
  <meta property="og:site_name" content="Rincón de la Costa">
  <meta property="og:title" content="{titulo}">
  <meta property="og:description" content="{html.escape(descripcion)}">
  <meta property="og:url" content="{canonica}">
  <meta property="og:image" content="{portada}">
  <meta property="og:image:alt" content="{html.escape(fotos[0][1])} del departamento para {n} personas">
  <meta name="twitter:card" content="summary_large_image">

  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
{ld}
  <link rel="stylesheet" href="/styles.css?v={css_version}">
</head>
<body>
  <!-- Página generada por _herramientas/generar_deptos.py: no editar a mano -->
  <a class="skip-link" href="#contenido">Saltar al contenido</a>

  {encabezado}

  <main id="contenido" tabindex="-1">

  <section class="section depto-head">
    <div class="wrap">
      <nav class="migas" aria-label="Ruta de navegación">
        <ol>
          <li><a href="/">Inicio</a></li>
          <li><a href="/#departamentos">Departamentos</a></li>
          <li aria-current="page">Para {n} personas</li>
        </ol>
      </nav>
      <h1>{nombre} en Santa Clara del Mar</h1>
      <p class="section-lead">{html.escape(d["desc"])} Alquiler temporario a 10 cuadras del mar.</p>
      <ul class="chips" aria-label="Comodidades">{chips}</ul>
      <a href="#contacto" class="btn">Consultar disponibilidad<span class="sr-only"> del departamento para {n} personas</span></a>
    </div>
  </section>

  <section class="section depto-fotos" aria-labelledby="h-fotos">
    <div class="wrap">
      <h2 id="h-fotos">Fotos</h2>
      <p class="section-lead">{len(fotos)} fotos del departamento. Tocá una para verla en grande.</p>
      <ul class="galeria" data-depto="{n}">
{galeria}
      </ul>
    </div>
  </section>

  <section class="section alt" aria-labelledby="h-detalle">
    <div class="wrap depto-detalle">
      <div>
        <h2 id="h-detalle">Cómo es el departamento</h2>
        <p>{html.escape(TEXTOS[n])}</p>
        <h3 class="card-label" id="dist-{n}">Distribución</h3>
        {d["dist"]}
      </div>
      <div>
        <h2>Ubicación y horarios</h2>
        <ul class="distances">
          <li><span>Playa</span><strong>10 cuadras</strong></li>
          <li><span>Colectivo 221</span><strong>2 cuadras</strong></li>
          <li><span>Av. Montevideo (comercios)</span><strong>2 cuadras</strong></li>
          <li><span>Acapulco</span><strong>8 cuadras</strong></li>
          <li><span>Ingreso</span><strong>desde las 14 hs</strong></li>
          <li><span>Egreso</span><strong>hasta las 10 hs</strong></li>
        </ul>
        <p class="depto-mapa"><a class="xlink" href="https://www.google.com/maps/dir/?api=1&amp;destination=-37.825866,-57.511990" target="_blank" rel="noopener">Cómo llegar<span class="sr-only"> (se abre en una pestaña nueva)</span></a></p>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="h-otros">
    <div class="wrap">
      <h2 id="h-otros">Otros departamentos</h2>
      <ul class="otros">
{otros}
      </ul>
    </div>
  </section>

  {form}

  </main>

  {pie}

  {flotante}

  {visor}

  <script src="/script.js?v={version}"></script>
</body>
</html>
"""


for n in DEPTOS:
    destino = RAIZ / url(n).strip("/") / "index.html"
    destino.parent.mkdir(exist_ok=True)
    destino.write_text(pagina(n), encoding="utf-8")
    print("generado", destino.relative_to(RAIZ))


# ===================== Guía: pesca y alojamiento =====================
MARISCAL = "https://pescaelmariscal.com/"
GUIA = "/pesca-y-alojamiento/"
FAQ_GUIA = [
    ("¿Dónde me alojo si voy a pescar a Santa Clara del Mar?",
     "En Rincón de la Costa hay departamentos temporarios para 2, 4 y 6 personas en Santa Clara del Mar, a 10 cuadras del mar, con patio con parrilla. Las excursiones de pesca embarcada de El Mariscal salen desde la playa de la misma localidad."),
    ("¿Cómo es la excursión de pesca embarcada?",
     "El Mariscal hace salidas en semirrígido de 4 a 6 horas mar adentro, con equipo de pesca, carnada, patrón, guía y chalecos salvavidas incluidos, para hasta 8 pescadores por bote. Salen desde la playa de Santa Clara del Mar, junto a las escolleras."),
    ("¿Conviene llegar el día anterior a la excursión?",
     "Sí: las salidas son a primera hora, así que alojarte en Santa Clara del Mar desde el día anterior te permite salir descansado. El ingreso a los departamentos es desde las 14 hs."),
    ("¿Qué pasa si el mar no está para salir?",
     "Cada salida depende del viento y del estado del mar; si no se puede salir, la excursión se reprograma. Por eso conviene dejar algún día de margen en la estadía."),
    ("¿Puedo cocinar lo que pesco?",
     "Lo que se pesca en la excursión vuelve con vos, y los departamentos de Rincón de la Costa tienen patio con parrilla y cocina equipada."),
    ("¿Cómo reservo la pesca y el alojamiento?",
     "Son servicios independientes: el alojamiento es de Rincón de la Costa y la excursión, de El Mariscal. Podés consultar las dos cosas en un mismo mensaje con el formulario de esta página, pero cada una se reserva y se confirma por separado. También podés consultar la excursión directamente en pescaelmariscal.com."),
]


def form_guia(contacto):
    """Adapta el formulario compartido: permite pedir alojamiento, pesca o ambos en un mismo mensaje."""
    f = contacto
    f = f.replace("<h2>Consultá disponibilidad</h2>", "<h2>Consultá alojamiento y pesca</h2>")
    f = f.replace("Completá tus datos y te respondemos por WhatsApp.",
                  "Elegí qué querés consultar y te respondemos por WhatsApp con todo junto.")
    m = re.search(r'(\n\s*<div class="row">\s*<label>(?:<span class="lbl">)?Llegada.*?<select name="personas"></select>\s*</label>\s*</div>)', f, re.S)
    if not m:
        raise SystemExit("No encontré los campos de alojamiento en el formulario")
    aloja = m.group(1)
    nuevo = f'''
        <fieldset class="form-que">
          <legend>¿Qué querés consultar? <span class="req" aria-hidden="true">*</span></legend>
          <label class="check"><input type="checkbox" name="quiere_aloja" checked aria-controls="bloque-aloja"> Alojamiento</label>
          <label class="check"><input type="checkbox" name="quiere_pesca" checked aria-controls="bloque-pesca"> Excursión de pesca embarcada</label>
          <p class="form-help">Son servicios independientes: los consultás en un mismo mensaje y cada uno se confirma por separado.</p>
          <p id="err-que" class="form-error" aria-live="polite"></p>
        </fieldset>
        <fieldset class="form-bloque" id="bloque-aloja">
          <legend>Alojamiento</legend>{aloja}
        </fieldset>
        <fieldset class="form-bloque" id="bloque-pesca">
          <legend>Excursión de pesca</legend>
          <div class="row">
            <label><span class="lbl">Día preferido <small>(opcional)</small></span>
              <input type="date" name="dia_pesca" aria-describedby="ayuda-dia-pesca">
            </label>
            <label>Pescadores
              <select name="pescadores">{"".join(f'<option value="{i}">{i}</option>' for i in range(1, 9))}</select>
            </label>
          </div>
          <p id="ayuda-dia-pesca" class="form-help">Las salidas son a primera hora y dependen del mar. Si no sabés el día, lo coordinamos.</p>
          <label>Duración
            <select name="duracion">
              <option>A definir</option>
              <option>4 horas</option>
              <option>6 horas</option>
            </select>
          </label>
        </fieldset>'''
    return f.replace(aloja, nuevo)


def pagina_guia():
    canonica = SITIO + GUIA
    titulo = "Pesca embarcada y alojamiento en Santa Clara del Mar | Rincón de la Costa"
    descripcion = "Cómo combinar una excursión de pesca embarcada con El Mariscal y alojarte en Santa Clara del Mar: departamentos para 2, 4 y 6 personas con parrilla, a 10 cuadras del mar."
    ld = [
        {
            "@context": "https://schema.org",
            "@type": "WebPage",
            "@id": canonica + "#pagina",
            "url": canonica,
            "name": "Pesca embarcada y alojamiento en Santa Clara del Mar",
            "description": descripcion,
            "inLanguage": "es-AR",
            "primaryImageOfPage": SITIO + "/img/pesca-el-mariscal.jpg",
            "about": [
                {"@id": SITIO + "/#alojamiento"},
                {"@type": ["LocalBusiness", "TouristAttraction"], "@id": MARISCAL + "#negocio",
                 "name": "Excursiones de pesca El Mariscal", "url": MARISCAL},
            ],
            "mentions": [{"@id": SITIO + url(n) + "#departamento"} for n in DEPTOS],
            "breadcrumb": {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITIO + "/"},
                {"@type": "ListItem", "position": 2, "name": "Pesca y alojamiento", "item": canonica},
            ]},
        },
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
                for q, a in FAQ_GUIA
            ],
        },
    ]
    ld_html = "\n".join(
        f'  <script type="application/ld+json">\n{json.dumps(x, ensure_ascii=False, indent=2)}\n  </script>' for x in ld
    )
    deptos = "\n".join(
        f'''        <li><a class="otro" href="{url(m)}">
          <img src="/img/{GALERIAS[m][0][0]}" alt="" width="960" height="1280" loading="lazy">
          <span><strong>Departamento para {m} personas</strong>{html.escape(DATOS[m]["desc"])}</span>
        </a></li>'''
        for m in DEPTOS
    )
    faq = "\n".join(
        f"        <details>\n          <summary>{html.escape(q)}</summary>\n          <p>{html.escape(a)}</p>\n        </details>"
        for q, a in FAQ_GUIA
    )
    nueva = '<span class="sr-only"> (se abre en una pestaña nueva)</span>'
    return f"""<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{titulo}</title>
  <meta name="description" content="{html.escape(descripcion)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#0e6e8c">
  <link rel="canonical" href="{canonica}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="es_AR">
  <meta property="og:site_name" content="Rincón de la Costa">
  <meta property="og:title" content="{titulo}">
  <meta property="og:description" content="{html.escape(descripcion)}">
  <meta property="og:url" content="{canonica}">
  <meta property="og:image" content="{SITIO}/img/pesca-el-mariscal.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
{ld_html}
  <link rel="stylesheet" href="/styles.css?v={css_version}">
</head>
<body>
  <!-- Página generada por _herramientas/generar_deptos.py: no editar a mano -->
  <a class="skip-link" href="#contenido">Saltar al contenido</a>

  {encabezado.replace('href="/pesca-y-alojamiento/"', 'href="/pesca-y-alojamiento/" aria-current="page"')}

  <main id="contenido" tabindex="-1">

  <section class="section depto-head">
    <div class="wrap">
      <nav class="migas" aria-label="Ruta de navegación">
        <ol>
          <li><a href="/">Inicio</a></li>
          <li aria-current="page">Pesca y alojamiento</li>
        </ol>
      </nav>
      <h1>Pesca embarcada y alojamiento en Santa Clara del Mar</h1>
      <p class="section-lead">Si venís a Santa Clara del Mar a pescar, podés combinar una excursión de pesca embarcada con <a class="xlink" href="{MARISCAL}" target="_blank" rel="noopener">El Mariscal{nueva}</a> y alojarte en los departamentos de Rincón de la Costa, en la misma localidad.</p>
    </div>
  </section>

  <section class="section alt" aria-labelledby="h-excursion">
    <div class="wrap ubicacion">
      <div>
        <h2 id="h-excursion">La excursión de pesca</h2>
        <ul class="distances">
          <li><span>Embarcación</span><strong>Semirrígido</strong></li>
          <li><span>Duración</span><strong>4 a 6 horas</strong></li>
          <li><span>Pescadores por bote</span><strong>Hasta 8</strong></li>
          <li><span>Incluye</span><strong>Equipo, carnada y guía</strong></li>
          <li><span>Salida</span><strong>Playa de Santa Clara del Mar</strong></li>
        </ul>
        <p class="depto-mapa">Las salidas son a primera hora y dependen del viento y del estado del mar: si no se puede salir, se reprograma.</p>
        <p class="depto-mapa"><a class="btn btn-go" href="{MARISCAL}" target="_blank" rel="noopener">Ver las excursiones de El Mariscal{nueva}</a></p>
      </div>
      <figure class="zona-foto">
        <img src="/img/pesca-el-mariscal.jpg" alt="Tres pescadores con chalecos salvavidas sosteniendo un tiburón a bordo del semirrígido El Mariscal" width="731" height="548" loading="lazy">
      </figure>
    </div>
  </section>

  <section class="section" aria-labelledby="h-alojamiento">
    <div class="wrap">
      <h2 id="h-alojamiento">Dónde alojarte</h2>
      <p class="section-lead">Departamentos temporarios a 10 cuadras del mar, con wifi, agua caliente y patio con parrilla. Ingreso desde las 14 hs y egreso hasta las 10 hs.</p>
      <ul class="otros">
{deptos}
      </ul>
    </div>
  </section>

  <section class="section alt" aria-labelledby="h-organizar">
    <div class="wrap">
      <h2 id="h-organizar">Cómo organizar el viaje</h2>
      <ul class="features consejos">
        <li class="feature"><h3>Llegá el día anterior</h3><p>Las salidas son a primera hora: dormir en Santa Clara del Mar te permite salir descansado.</p></li>
        <li class="feature"><h3>Elegí según el grupo</h3><p>El bote lleva hasta 8 pescadores y los departamentos son para 2, 4 y 6 personas.</p></li>
        <li class="feature"><h3>Dejá un día de margen</h3><p>Si el mar no está para salir, la excursión se reprograma.</p></li>
        <li class="feature"><h3>Cociná lo que pescás</h3><p>Lo que sacás vuelve con vos, y los departamentos tienen parrilla y cocina equipada.</p></li>
      </ul>
    </div>
  </section>

  <section class="section" aria-labelledby="h-faq-guia">
    <div class="wrap">
      <h2 id="h-faq-guia">Preguntas frecuentes</h2>
      <div class="faq">
{faq}
      </div>
    </div>
  </section>

  {form_guia(contacto)}

  </main>

  {pie}

  {flotante}

  {visor}

  <script src="/script.js?v={version}"></script>
</body>
</html>
"""


destino = RAIZ / GUIA.strip("/") / "index.html"
destino.parent.mkdir(exist_ok=True)
destino.write_text(pagina_guia(), encoding="utf-8")
print("generado", destino.relative_to(RAIZ))
