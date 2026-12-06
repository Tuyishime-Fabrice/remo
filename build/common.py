"""Shared page parts for the REMO site: head, header, menu, footer, sprite, heroes, bands."""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOMAIN = 'https://remo.rw'
SITE = json.loads((ROOT / 'assets/data/site.json').read_text())
EMAIL = html.escape(SITE['email'].strip())
PHONE = html.escape(SITE['phone'].strip()).replace(' ', '&nbsp;')
PHONE_HREF = 'tel:' + re.sub(r'[^0-9+]', '', SITE['phone'])
ADDRESS_LINES = [html.escape(x.strip()) for x in SITE['addressLines'] if x.strip()]
ADDRESS = ', '.join(ADDRESS_LINES)
MAPS_LINK = html.escape(SITE.get('mapsLink') or ('https://www.google.com/maps/search/?api=1&query=' + '+'.join(ADDRESS.replace(',', '').split())))
ORG_ID = DOMAIN + '/#organization'
DEFAULT_OG = '/assets/img/photos/office-01.jpg'

PARTNERS = json.loads((ROOT / 'assets/data/partners.json').read_text())['partners']
TEAM = json.loads((ROOT / 'assets/data/team.json').read_text())['team']
P_BY_ID = {p['id']: p for p in PARTNERS}


def e(s):
    return html.escape(s or '', quote=True)


SPRITE = {
    **{k: v for k, v in json.loads((Path(__file__).parent / 'src/icons.json').read_text()).items()},
    'arrow': '<symbol id="arrow" viewBox="0 0 16 16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
    'arrow-ne': '<symbol id="arrow-ne" viewBox="0 0 16 16"><path d="M4.5 11.5l7-7M6 4.5h5.5V10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
    'close': '<symbol id="close" viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>',
    'menu': '<symbol id="menu" viewBox="0 0 18 18"><path d="M2 5h14M2 9h14M2 13h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>',
}

NAV = [('home', '/', 'Home'), ('about', '/about', 'About'), ('services', '/services', 'Services'), ('projects', '/projects', 'Projects'),
       ('team', '/team', 'Team'), ('partners', '/partners', 'Clients and partners')]

PRACTICES = [
    dict(slug='monitoring-evaluation', icon='i-me', title='Monitoring and evaluation',
         home='Baselines, midlines, endlines and evaluations, and the frameworks and indicators that connect them.',
         index='Studies before, during and after a programme, designed so that each round can be compared with the one before.',
         typical='Needs assessments, baseline and endline studies, evaluations, indicator frameworks'),
    dict(slug='market-research', icon='i-mr', title='Market research',
         home='Surveys and qualitative research on customers and markets, with recommendations a business or programme can use.',
         index='Evidence on who your customers are, how large the market is and why people take up a service or do not.',
         typical='Qualitative research, surveys, customer and market analysis'),
    dict(slug='project-planning-management', icon='i-pm', title='Programme design and management',
         home='Theories of change, results frameworks and workplans for new and redesigned programmes.',
         index='Help turning a programme idea into a design that a team can deliver, measure and manage.',
         typical='Theory of change, logframes, indicators and targets, workplans'),
    dict(slug='consultancy-advisory', icon='i-ca', title='Consultancy and advisory',
         home='Procurement, financial management, strategy, human resources and capacity building for institutions and programmes.',
         index='Advice for institutions on their systems, their plans and the skills of their staff.',
         typical='Procurement, financial management, strategy, human resources, capacity building'),
]
PR_BY_SLUG = {p['slug']: p for p in PRACTICES}

PROJECTS = json.loads((ROOT / 'assets/data/projects.json').read_text())['projects']
for _p in PROJECTS:
    _p['practice'] = _p['service']
    _p['short'] = _p.get('shortTitle') or _p['title']
PJ_BY_SLUG = {p['slug']: p for p in PROJECTS}
# Fields a case page shows when filled. Keys match the project dicts above.
CASE_FACTS = [('client', 'Client'), ('funder', 'Funder'), ('country', 'Country'), ('period', 'Period'),
              ('role', 'REMO’s role'), ('method', 'Method')]
CASE_SECTIONS = [('context', 'Context'), ('approach', 'Our approach'), ('findings', 'What we found'), ('use', 'How it was used')]
MAP_SIZE = {}
for _f in (ROOT / 'assets/img/maps').glob('map-*.svg'):
    _m = re.search(r'<svg[^>]*\bviewBox="0 0 (\d+) (\d+)"', _f.read_text()[:400])
    if _m:
        MAP_SIZE[_f.stem[4:]] = (int(_m.group(1)), int(_m.group(2)))


def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', (s or '').lower()).strip('-')


for _p in PROJECTS:
    _p['map'] = slugify(_p.get('country')) if slugify(_p.get('country')) in MAP_SIZE else None


def initials(name):
    w = name.split()
    return (w[0][0] + w[-1][0]).upper()


def sprite(body):
    used = sorted(set(re.findall(r'href="#([a-z-]+)"', body)) & set(SPRITE))
    return ('<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>'
            + ''.join(SPRITE[u] for u in used) + '</defs></svg>')


def jsonld(obj):
    return '<script type="application/ld+json">\n' + json.dumps(obj, indent=1, ensure_ascii=False) + '\n</script>'


def breadcrumb_ld(trail):
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': DOMAIN + u} for i, (n, u) in enumerate(trail)]}


def head(p):
    url = DOMAIN + p['path']
    og = DOMAIN + p.get('og', DEFAULT_OG)
    t, d = e(p['title']), e(p['desc'])
    pre = ''
    if p.get('preload'):
        pre = ('<link rel="preload" as="image" href="/assets/img/photos/office-01.webp" '
               'imagesrcset="/assets/img/photos/office-01-800.webp 800w, /assets/img/photos/office-01.webp 1600w" '
               'imagesizes="(max-width: 1080px) 100vw, 42vw" type="image/webp" fetchpriority="high">\n')
    blocks = '\n'.join(jsonld(b) for b in p.get('ld', []))
    robots = '<meta name="robots" content="noindex">\n'
    canon = f'<link rel="canonical" href="{url}">\n' if p.get('canonical', True) else ''
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
{robots}{canon}<meta name="theme-color" content="#073716">
<meta property="og:type" content="{p.get('og_type', 'website')}">
<meta property="og:site_name" content="Research Moguls (REMO)">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="{og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/img/brand/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/img/brand/apple-touch-icon.png">
{pre}<link rel="preload" href="/assets/fonts/manrope-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add("js")</script>
<link rel="stylesheet" href="/assets/css/tokens.css">
<link rel="stylesheet" href="/assets/css/styles.css">
{blocks}
</head>'''


BRAND_IMG = ('<picture><source type="image/webp" srcset="/assets/img/brand/remo-mark-96.webp">'
             '<img src="/assets/img/brand/remo-mark-96.png" width="40" height="40" alt=""></picture>')


def brand(cls='brand'):
    return (f'<a class="{cls}" href="/">{BRAND_IMG}'
            '<span class="brand-text"><b>REMO</b><small>Research Moguls</small></span></a>')


def header(cur):
    links = []
    for key, href, label in NAV:
        cur_attr = ' aria-current="page"' if key == cur else ''
        links.append(f'<li><a href="{href}"{cur_attr}>{label}</a></li>')
    menu_links = links + ['<li><a href="/contact">Contact</a></li>']
    return f'''<header class="site-header" id="top">
  <div class="wrap">
    {brand()}
    <nav class="nav" aria-label="Main">
      <ul>{''.join(links)}</ul>
    </nav>
    <a class="btn btn--lime header-cta" href="/contact">Discuss an assignment</a>
    <button class="menu-btn" type="button" aria-haspopup="dialog" aria-controls="site-menu"><svg width="18" height="18" aria-hidden="true"><use href="#menu"/></svg><span class="vh">Open menu</span></button>
  </div>
</header>
<dialog class="menu-dialog" id="site-menu" aria-label="Menu">
  <div class="wrap menu-top">
    {brand()}
    <button class="dlg-close" type="button" data-close><svg width="16" height="16" aria-hidden="true"><use href="#close"/></svg><span class="vh">Close menu</span></button>
  </div>
  <nav class="wrap menu-nav" aria-label="Menu">
    <ul>{''.join(menu_links)}</ul>
    <a class="btn btn--lime" href="/contact">Discuss an assignment <svg width="16" height="16" aria-hidden="true"><use href="#arrow"/></svg></a>
  </nav>
</dialog>'''


def footer():
    svc = ''.join(f'<li><a href="/services/{p["slug"]}">{p["title"]}</a></li>' for p in PRACTICES)
    return f'''<footer class="site-footer on-dark">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        {brand('brand brand--light')}
        <p>Research, evaluation and advisory work for East Africa, from Kigali since 2007.</p>
      </div>
      <nav aria-labelledby="ft-services">
        <h2 id="ft-services">Services</h2>
        <ul>{svc}</ul>
      </nav>
      <nav aria-labelledby="ft-company">
        <h2 id="ft-company">Company</h2>
        <ul><li><a href="/about">About</a></li><li><a href="/team">Team</a></li><li><a href="/partners">Clients and partners</a></li><li><a href="/projects">Projects</a></li><li><a href="/privacy">Privacy notice</a></li></ul>
      </nav>
      <div>
        <h2>Contact</h2>
        <ul><li><a href="mailto:{EMAIL}">{EMAIL}</a></li><li><a href="{PHONE_HREF}">{PHONE}</a></li><li>{'<br>'.join(ADDRESS_LINES)}</li></ul>
      </div>
      <figure class="foot-map">
        <img src="/assets/img/maps/east-africa.svg" width="640" height="560" alt="" loading="lazy" decoding="async">
        <figcaption>Rwanda, Uganda, Kenya and Burundi</figcaption>
      </figure>
    </div>
    <div class="legal">
      <p>© <span data-this-year>2026</span> Research Moguls (REMO)</p>
      <a href="#top">Back to top</a>
    </div>
  </div>
</footer>'''


def page_hero(crumbs, title, lead=None, extra=''):
    trail = ''.join(f'<li><a href="{u}">{n}</a></li>' for n, u in crumbs[:-1])
    trail += f'<li><span aria-current="page">{crumbs[-1][0]}</span></li>'
    ld = f'\n    <p class="page-lead">{lead}</p>' if lead else ''
    return f'''<section class="page-hero on-dark" aria-labelledby="page-title">
  <div class="wrap">
    <nav class="breadcrumb" aria-label="Breadcrumb"><ol>{trail}</ol></nav>
    <h1 id="page-title">{title}</h1>{ld}{extra}
  </div>
</section>'''


def arrow():
    return '<svg width="16" height="16" aria-hidden="true"><use href="#arrow"/></svg>'


class Bands:
    """Gives each section its background so that white and sage (mist) alternate and
    no two neighbouring sections share a colour. Forest sections are fixed."""

    def __init__(self):
        self.prev = 'forest'

    def __call__(self, kind='auto'):
        if kind == 'forest':
            self.prev = 'forest'
            return 'section--forest on-dark'
        nxt = 'white' if self.prev in ('forest', 'mist') else 'mist'
        self.prev = nxt
        return 'section--mist' if nxt == 'mist' else 'section--white'


def contact_band(band, title, label='Send your terms of reference', href='/contact'):
    return f'''<section class="section contact-band {band}" aria-labelledby="cta-title">
  <div class="wrap">
    <h2 id="cta-title">{title}</h2>
    <div>
      <ul class="contact-lines">
        <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
        <li><a href="{PHONE_HREF}">{PHONE}</a></li>
        <li>{ADDRESS}</li>
      </ul>
      <a class="btn btn--lime" href="{href}">{label} {arrow()}</a>
    </div>
  </div>
</section>'''


def logo_img(p, lazy=True):
    alt = e(p['name'])
    ext = p['logo'].rsplit('.', 1)[1]
    base = p['logo'].rsplit('.', 1)[0]
    ratio = p['logoWidth'] / p['logoHeight']
    load = ' loading="lazy"' if lazy else ''
    img = f'<img src="{p["logo"]}" width="{p["logoWidth"]}" height="{p["logoHeight"]}" alt="{alt}"{load} decoding="async" style="--r:{ratio:.2f}">'
    if ext != 'svg' and (ROOT / (base.lstrip('/') + '.webp')).exists():
        img = f'<picture><source type="image/webp" srcset="{base}.webp">{img}</picture>'
    return img


def partner_live(p):
    return bool(p.get('confirmed') and p.get('assignments'))


def logo_tile(p):
    inner = f'<span class="logo-box">{logo_img(p)}<span class="logo-name" aria-hidden="true">{e(p["name"])}</span></span>'
    if partner_live(p):
        return (f'<li><a class="logo-tile is-live" href="/partners#partner={p["id"]}" data-partner="{p["id"]}" aria-haspopup="dialog" '
                f'aria-label="{e(p["name"])}: see work together">{inner}<span class="hint" aria-hidden="true">See work together</span></a></li>')
    return f'<li><span class="logo-tile" data-partner-id="{p["id"]}">{inner}</span></li>'


def person_tile(p, level=3):
    portrait = (f'<img src="{e(p["portrait"])}" width="400" height="500" alt="" loading="lazy" decoding="async">'
                if p.get('consentToPublish') and p.get('portrait') else
                f'<span class="mono" aria-hidden="true">{initials(p["name"])}</span>')
    return (f'<li><a class="person" href="/team/{p["id"]}" data-person="{p["id"]}" aria-haspopup="dialog">'
            f'<span class="portrait">{portrait}</span><h{level}>{e(p["name"])}</h{level}><p>{e(p["role"])}</p></a></li>')


def map_img(name, alt='', cls='map'):
    w, h = MAP_SIZE[name]
    return f'<img class="{cls}" src="/assets/img/maps/map-{name}.svg" width="{w}" height="{h}" alt="{alt}" loading="lazy" decoding="async">'


def case_tile(p, feature=False, level=3):
    facts = [(label, p.get(key)) for key, label in CASE_FACTS if p.get(key)]
    dl = ''.join(f'<div><dt>{k}</dt><dd>{e(v)}</dd></div>' for k, v in facts)
    dl = f'<dl>{dl}</dl>' if dl else ''
    mp = f'<span class="case-map">{map_img(p["map"])}</span>' if p.get('map') else ''
    cls = 'case case--feature' if feature else 'case'
    return (f'<a class="{cls}" href="/projects/{p["slug"]}"><div class="case-top"><span class="kind">{e(p["type"])}</span>'
            f'<h{level}><span class="title-link">{e(p["title"])}</span></h{level}></div>{dl}{mp}</a>')


def mosaic(projects, level=3):
    if len(projects) < 3:
        n = len(projects)
        return f'<div class="case-row{" case-row--one" if n == 1 else ""}">' + ''.join(case_tile(p, level=level) for p in projects) + '</div>'
    a, b, c = projects[:3]
    return (f'<div class="mosaic">{case_tile(a, True, level)}<div class="stack">{case_tile(b, level=level)}{case_tile(c, level=level)}</div></div>')


PARTNER_DIALOG = '''<dialog class="partner-dialog" id="partner-dialog" aria-labelledby="pd-title">
  <div class="dlg-head">
    <div class="dlg-logo" id="pd-logo"></div>
    <div><p class="dlg-kicker" id="pd-kicker"></p><h2 class="dlg-title" id="pd-title">Work we did together</h2></div>
    <button class="dlg-close" type="button" data-close><svg width="16" height="16" aria-hidden="true"><use href="#close"/></svg><span class="vh">Close</span></button>
  </div>
  <div class="dlg-body" id="pd-body"></div>
  <div class="dlg-foot">
    <span class="dlg-count" id="pd-count"></span>
    <div class="pager"><button type="button" data-step="-1">Previous</button><button type="button" data-step="1">Next</button></div>
  </div>
</dialog>'''

PROFILE_DIALOG = '''<dialog class="profile-dialog" id="profile-dialog" aria-labelledby="pf-name">
  <div class="top"><button class="dlg-close" type="button" data-close><svg width="16" height="16" aria-hidden="true"><use href="#close"/></svg><span class="vh">Close profile</span></button></div>
  <div class="inner">
    <div class="pf-portrait" id="pf-portrait"></div>
    <div class="stagger" id="pf-body"></div>
  </div>
</dialog>'''


def build(p):
    body = header(p.get('nav')) + '\n\n<main id="main">\n' + p['main'].strip('\n') + '\n</main>\n\n' + footer()
    dialogs = ''
    if 'data-partner=' in body or 'data-partner-id=' in body:
        dialogs += '\n' + PARTNER_DIALOG
    if 'data-person=' in body:
        dialogs += '\n' + PROFILE_DIALOG
    body += dialogs
    doc = (head(p) + '\n<body>\n<a class="skip-link" href="#main">Skip to main content</a>\n' + sprite(body) + '\n' + body +
           '\n<script src="/assets/js/main.js" defer></script>\n</body>\n</html>\n')
    out = ROOT / p['file']
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc, encoding='utf-8')
    return out


def check_meta(p):
    probs = []
    if len(p['title']) >= 60:
        probs.append(f"title {len(p['title'])}: {p['title']}")
    if not 120 <= len(p['desc']) <= 160:
        probs.append(f"desc {len(p['desc'])}: {p['desc']}")
    return probs


def featured_projects(n=3):
    """The projects marked featured, in list order, topped up with the others so a full row shows."""
    feat = [p for p in PROJECTS if p.get('featured')]
    rest = [p for p in PROJECTS if not p.get('featured')]
    return (feat + rest)[:n]


def paragraphs(text):
    """Plain text from the admin portal: a blank line starts a new paragraph."""
    parts = [re.sub(r'\s+', ' ', x).strip() for x in re.split(r'\n\s*\n', text or '')]
    return ''.join(f'<p>{e(x)}</p>' for x in parts if x)


NUM_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']


def num_word(n):
    return NUM_WORDS[n] if n < len(NUM_WORDS) else str(n)


def leaders_phrase(people):
    """'two managing partners, a director and a senior associate', from the roles in team.json."""
    counts = {}
    for p in people:
        r = (p.get('role') or '').strip()
        if r:
            counts[r] = counts.get(r, 0) + 1
    bits = []
    for r, n in counts.items():
        low = ' '.join(w if w.isupper() else w.lower() for w in r.split())
        if n == 1:
            bits.append(('an ' if low[0] in 'aeiou' else 'a ') + low)
        else:
            bits.append(f'{num_word(n)} {low}s')
    if not bits:
        return ''
    return bits[0] if len(bits) == 1 else ', '.join(bits[:-1]) + ' and ' + bits[-1]
