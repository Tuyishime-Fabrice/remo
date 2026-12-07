"""Build every REMO page from the data in assets/data/. Run from the repository root: npm run build
(python3 build/pages.py). /team/<id> pages come from tools/build-team.mjs, which this runs at the end."""
import json
import re
from pathlib import Path
import subprocess
import sys
from collections import OrderedDict
from common import (ROOT, SITE, ADDRESS_LINES, MAPS_LINK, featured_projects, paragraphs, num_word, leaders_phrase, slugify, DOMAIN, ORG_ID, EMAIL, PHONE, PHONE_HREF, PARTNERS, TEAM, P_BY_ID, PRACTICES, PR_BY_SLUG,
                    PROJECTS, PJ_BY_SLUG, CASE_FACTS, CASE_SECTIONS, e, arrow, page_hero, Bands, contact_band,
                    logo_tile, person_tile, case_tile, mosaic, map_img, partner_live, breadcrumb_ld, build, check_meta)

HERE = Path(__file__).parent
HOME = ('Home', '/')
ORG = {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': ORG_ID,
    'name': 'Research Moguls (REMO)', 'alternateName': ['REMO', 'Research Moguls'], 'url': DOMAIN + '/',
    'logo': DOMAIN + '/assets/img/brand/icon-192.png', 'image': DOMAIN + '/assets/img/photos/office-01.jpg',
    'description': 'Research and consultancy firm in Kigali running baseline studies, evaluations, surveys and market research for governments, UN agencies, donors and NGOs in East Africa.',
    'foundingDate': '2007', 'email': EMAIL, 'telephone': PHONE_HREF[4:],
    'address': {'@type': 'PostalAddress', 'streetAddress': SITE['addressLines'][0], 'addressLocality': 'Kigali', 'addressCountry': 'RW'},
    'areaServed': [{'@type': 'Country', 'name': c} for c in ('Rwanda', 'Uganda', 'Kenya', 'Burundi')],
}
WEBSITE = {'@context': 'https://schema.org', '@type': 'WebSite', '@id': DOMAIN + '/#website', 'url': DOMAIN + '/',
           'name': 'Research Moguls (REMO)', 'inLanguage': 'en-GB', 'publisher': {'@id': ORG_ID}}
HOME_LOGOS = [p['id'] for p in PARTNERS if p.get('showOnHome')]
LEADERS = [p for p in TEAM if p['group'] == 'Leadership']
LEAD_PHRASE = leaders_phrase(LEADERS)
STEPS = [
    ('Design', 'We agree with you the questions the study must answer, then set the sample, the data collection tools and the analysis plan before fieldwork starts.'),
    ('Data collection', 'We collect primary data with digital tools such as KoboToolbox and ODK, and review the existing data and documents the study needs.'),
    ('Analysis', 'We clean and analyse the data, usually in Stata or SPSS, and check each finding against the questions agreed at the design stage.'),
    ('Reporting', 'We report findings and recommendations in plain language and, where you want it, help your team put them into practice.'),
]
PAGES = []


def page(**kw):
    PAGES.append(kw)


def register(rows):
    out = []
    for href, title, desc, typical, attrs in rows:
        t = f'<p class="typical">{typical}</p>' if typical else ''
        out.append(f'<li class="reg-row"{attrs}><a href="{href}"><div class="reg-title">{title}</div>'
                   f'<div class="reg-desc"><p>{desc}</p>{t}</div><span class="go">{arrow()}</span></a></li>')
    return '<ul class="register">' + ''.join(out) + '</ul>'


def sym(name):
    return f'<svg width="28" height="28" aria-hidden="true"><use href="#{name}"/></svg>'


def eyebrow(text):
    return f'<p class="eyebrow">{text}</p>' if text else ''


def split(band, sid, title, lead, right, extra_left='', kicker=''):
    ld = f'<p class="sec-lead">{lead}</p>' if lead else ''
    return f'''<section class="section {band}" id="{sid}" aria-labelledby="{sid}-title">
  <div class="wrap split">
    <div class="split-head">{eyebrow(kicker)}<h2 class="sec-title" id="{sid}-title">{title}</h2>{ld}{extra_left}</div>
    <div class="split-body">{right}</div>
  </div>
</section>'''


def hero_map_svg():
    svg = (ROOT / 'assets/img/maps/east-africa.svg').read_text().strip()
    svg = svg.replace('aria-labelledby="map-t"', 'aria-labelledby="hero-map-t"').replace('id="map-t"', 'id="hero-map-t"')
    return svg


# ---------------------------------------------------------------- Home
def home():
    b = Bands()
    live = any(partner_live(P_BY_ID[i]) for i in HOME_LOGOS)
    lead = ('UN agencies, donors, Rwandan public bodies and research firms that REMO has worked for or with.'
            + f'<span data-live-note{"" if live else " hidden"}> Select an organisation marked with a green dot to see the work we did together.</span>')
    clients = split(b(), 'clients', 'Clients and partners', lead,
                    '<ul class="logo-grid logo-grid--home">' + ''.join(logo_tile(P_BY_ID[i]) for i in HOME_LOGOS) + '</ul>',
                    f'<a class="link" href="/partners">All {len(PARTNERS)} organisations</a>', kicker='Who we work with')
    cards = ''.join(f'<li><a class="svc-card" href="/services/{p["slug"]}"><span class="svc-badge">{sym(p["icon"])}</span>'
                    f'<h3>{p["title"]}</h3><p>{p["home"]}</p><span class="svc-more">Read more {arrow()}</span></a></li>' for p in PRACTICES)
    practices = f'''<section class="section {b()}" id="practices" aria-labelledby="practices-title">
  <div class="wrap">
    <div class="sec-head"><div>{eyebrow('Our services')}<h2 class="sec-title" id="practices-title">What we do</h2><p class="sec-lead">Four practices, from the needs assessment before a programme starts to the evaluation after it ends.</p></div></div>
    <ul class="svc-cards">{cards}</ul>
  </div>
</section>'''
    feat = featured_projects()
    work = f'''<section class="section {b('forest')}" id="work" aria-labelledby="work-title">
  <div class="wrap">
    <div class="sec-head">
      <div>{eyebrow('Our work')}<h2 class="sec-title" id="work-title">Selected work</h2><p class="sec-lead">A selection of REMO’s assignments. Each one has its own case page.</p></div>
      <a class="btn btn--ghost-light" href="/projects">All projects</a>
    </div>
    {mosaic(feat)}
  </div>
</section>'''
    steps = ''.join(f'<li><h3>{t}</h3><p>{d}</p></li>' for t, d in STEPS)
    how = f'''<section class="section {b()}" id="how" aria-labelledby="how-title">
  <div class="wrap">
    <div class="sec-head"><div>{eyebrow('How we work')}<h2 class="sec-title" id="how-title">How an assignment runs</h2><p class="sec-lead">The same four stages apply to a baseline survey, an evaluation or a market study.</p></div></div>
    <ol class="steps">{steps}</ol>
  </div>
</section>'''
    people = f'''<section class="section {b()}" id="people" aria-labelledby="people-title">
  <div class="wrap">
    <div class="sec-head">
      <div>{eyebrow('Our team')}<h2 class="sec-title" id="people-title">The people who lead the work</h2><p class="sec-lead">{LEAD_PHRASE[0].upper() + LEAD_PHRASE[1:]}. Select a person to see their profile.</p></div>
      <a class="link" href="/team">Meet all {len(TEAM)} people</a>
    </div>
    <ul class="people">{''.join(person_tile(p) for p in LEADERS)}</ul>
  </div>
</section>'''
    hero = f'''<section class="hero on-dark" aria-labelledby="hero-title">
  <div class="hero-copy">
    <h1 id="hero-title"><span>Evaluation, research and advice for development programmes in East&nbsp;Africa</span></h1>
    <p class="hero-lead">REMO designs and runs baseline studies, evaluations, surveys and market research for governments, UN agencies, donors and NGOs. Based in Kigali, working across Rwanda, Uganda, Kenya and Burundi since 2007.</p>
    <div class="hero-actions">
      <a class="btn btn--lime" href="/contact">Discuss an assignment {arrow()}</a>
      <a class="btn btn--sky" href="/projects">See our work</a>
    </div>
  </div>
  <figure class="hero-photo">
    <picture><source type="image/webp" srcset="/assets/img/photos/office-01-800.webp 800w, /assets/img/photos/office-01.webp 1600w" sizes="(max-width: 1080px) 100vw, 42vw"><img src="/assets/img/photos/office-01.jpg" srcset="/assets/img/photos/office-01-800.jpg 800w, /assets/img/photos/office-01.jpg 1600w" sizes="(max-width: 1080px) 100vw, 42vw" width="1600" height="900" alt="REMO consultants working at a shared table in the office" fetchpriority="high" decoding="async"></picture>
    <figcaption>REMO office, Kigali</figcaption>
  </figure>
  <figure class="hero-map">
    {hero_map_svg()}
    <figcaption>Rwanda, Burundi, Uganda and Kenya</figcaption>
  </figure>
</section>'''
    main = '\n\n'.join([hero, clients, practices, work, how, people,
                        contact_band(b(), 'Have terms of reference? Send them to us and we will reply with questions or a proposal.')])
    page(file='index.html', path='/', nav='home', main=main, preload=True,
         title='Evaluation and Research Consultancy, East Africa | REMO',
         desc='REMO runs baseline studies, evaluations, surveys and market research for governments, UN agencies, donors and NGOs in Rwanda, Uganda, Kenya and Burundi.',
         ld=[ORG, WEBSITE])


# ---------------------------------------------------------------- About
def about():
    b = Bands()
    hero = page_hero([HOME, ('About', '/about')], 'About REMO', 'Who we are, where we work and the people who lead our assignments.')
    who = split(b(), 'who', 'Who we are', None, kicker='About us', right='''<p class="statement">Research Moguls (REMO) is a research, evaluation and advisory firm based in Kigali, working in Rwanda, Uganda, Kenya and Burundi since 2007.</p>
      <dl class="fact-col fact-col--wide">
        <div><dt>Vision</dt><dd>Governments, development partners and businesses in East Africa make decisions on evidence they can trust.</dd></div>
        <div><dt>Mission</dt><dd>To design and carry out research, evaluation and advisory work that answers the questions our clients need answered, on time and in plain language.</dd></div>
      </dl>''')
    labels = [('Uganda', 38.4, 37.6, ' map-label--in'), ('Kenya', 54.5, 46.9, ' map-label--in'),
              ('Rwanda<small>Head office, Kigali</small>', 25.3, 55.2, ' map-label--left map-label--up'), ('Burundi', 25.8, 60.4, ' map-label--left map-label--down'),
              ('Tanzania', 45.2, 70.2, ' map-label--ctx'), ('DR Congo', 16.2, 66.5, ' map-label--ctx'), ('South Sudan', 31.6, 25.1, ' map-label--ctx'),
              ('Ethiopia', 59.7, 22.2, ' map-label--ctx'), ('Somalia', 77.4, 34.8, ' map-label--ctx')]
    lab = ''.join(f'<span class="map-label{c}" style="left:{x}%;top:{y}%" aria-hidden="true">{n}</span>' for n, x, y, c in labels)
    where = f'''<section class="section {b('forest')}" id="where" aria-labelledby="where-title">
  <div class="wrap split">
    <div class="split-head">
      {eyebrow('Our presence')}<h2 class="sec-title" id="where-title">Where we work</h2>
      <p class="sec-lead">The head office is in Kimihurura, Kigali. REMO has carried out assignments in Rwanda, Uganda, Kenya and Burundi.</p>
      <dl class="fact-col fact-col--dark">
        <div><dt>Rwanda</dt><dd>Head office in Kigali, and assignments</dd></div>
        <div><dt>Uganda</dt><dd>Assignments</dd></div>
        <div><dt>Kenya</dt><dd>Assignments</dd></div>
        <div><dt>Burundi</dt><dd>Assignments</dd></div>
      </dl>
    </div>
    <figure class="where-map">
      <img src="/assets/img/maps/east-africa.svg" width="640" height="560" alt="Map of East Africa with Rwanda, Uganda, Kenya and Burundi highlighted" loading="lazy" decoding="async">
      {lab}
    </figure>
  </div>
</section>'''
    team = f'''<section class="section {b()}" id="team" aria-labelledby="team-title">
  <div class="wrap">
    <div class="sec-head">
      <div>{eyebrow('Our people')}<h2 class="sec-title" id="team-title">Leadership</h2><p class="sec-lead">REMO is led by {LEAD_PHRASE}{", supported by " + num_word(len(TEAM) - len(LEADERS)) + " associate consultant" + ("s" if len(TEAM) - len(LEADERS) != 1 else "") if len(TEAM) > len(LEADERS) else ""}.</p></div>
      <a class="link" href="/team">Meet the full team</a>
    </div>
    <ul class="people">{''.join(person_tile(p) for p in LEADERS)}</ul>
  </div>
</section>'''
    main = '\n\n'.join([hero, who, where, team, contact_band(b(), 'Discuss an assignment with the people who would lead it.', 'Discuss an assignment')])
    page(file='about.html', path='/about', nav='about', main=main, og='/assets/img/photos/office-02.jpg',
         title='About REMO | Research Consultancy in Kigali, Rwanda',
         desc='Research Moguls (REMO) is a research and evaluation consultancy based in Kigali since 2007, working in Rwanda, Uganda, Kenya and Burundi. Team and offices.',
         ld=[breadcrumb_ld([HOME, ('About', '/about')])])


# ---------------------------------------------------------------- Team
def team():
    b = Bands()
    hero = page_hero([HOME, ('Team', '/team')], 'Our team',
                     'The partners, directors and associate consultants who lead and carry out REMO’s assignments. Select a person to see their profile.')
    groups = OrderedDict()
    for p in TEAM:
        groups.setdefault(p['group'], []).append(p)
    secs = []
    for i, (g, ps) in enumerate(groups.items()):
        sid = 'leadership' if g == 'Leadership' else 'associates'
        kick = 'Our people' if i == 0 else 'Our consultants'
        small = '' if g == 'Leadership' else ' people--small'
        secs.append(f'''<section class="section {b()}" id="{sid}" aria-labelledby="{sid}-title">
  <div class="wrap">
    <div class="sec-head"><div>{eyebrow(kick)}<h2 class="sec-title" id="{sid}-title">{g}</h2></div></div>
    <ul class="people{small}">{''.join(person_tile(p) for p in ps)}</ul>
  </div>
</section>''')
    main = '\n\n'.join([hero] + secs + [contact_band(b(), 'Discuss an assignment with the people who would lead it.', 'Discuss an assignment')])
    page(file='team.html', path='/team', nav='team', main=main, og='/assets/img/photos/office-02.jpg',
         title='Our team | Research Moguls (REMO), Kigali',
         desc='Meet the managing partners, director, senior associate and associate consultants who lead and carry out research and evaluation assignments at REMO.',
         ld=[breadcrumb_ld([HOME, ('Team', '/team')])])


# ---------------------------------------------------------------- Services
DETAIL = {
    'monitoring-evaluation': dict(
        intro='We design and run studies that show whether a programme is reaching the people it targets and achieving what it set out to do, from the needs assessment before it starts to the evaluation after it closes.',
        questions=['What is the situation before the programme starts, and how will we measure change?', 'Is the programme on track, and where is delivery falling short?',
                   'Did the programme achieve its intended results, and for whom?', 'What should the next phase do differently?'],
        methods_title='Methods',
        methods=['Needs assessments', 'Monitoring and evaluation frameworks and indicators', 'Baseline, midline and endline studies', 'Routine programme monitoring',
                 'Performance assessments', 'Endline and impact evaluations'],
        tools='Data collection and analysis in KoboToolbox, ODK, Stata and SPSS.',
        feature=('Baselines, midlines and endlines', 'A baseline records where a programme’s indicators stand before it starts. A midline checks progress part of the way through, and an endline measures the change by the end. We design the three as one series, with the same indicators, comparable samples and the same questions, so that the rounds can be compared with each other.'),
        cases=['volcanoes-national-park-baseline'],
        cta=('Planning a baseline, a midline or an evaluation?', 'Discuss an evaluation'),
        meta=('Monitoring and Evaluation Services | REMO', 'Baseline, midline and endline studies, evaluations and monitoring frameworks by REMO for programmes in Rwanda, Uganda, Kenya and Burundi.')),
    'market-research': dict(
        intro='We study customers and markets with qualitative and quantitative research, and turn the results into recommendations a business or programme can act on.',
        questions=['Who are our customers, and what do they need from us?', 'How large is the market, and who else serves it?', 'Why are people not taking up a product or service?'],
        methods_title='Methods',
        methods=['Qualitative research', 'Quantitative research and surveys', 'Customer and market analysis', 'Recommendations for strategy'],
        cases=[], cta=('Planning a market study?', 'Discuss a market study'),
        meta=('Market Research Services | REMO', 'Qualitative and quantitative market research by REMO: customer surveys, market sizing and analysis for businesses and programmes in East Africa.')),
    'project-planning-management': dict(
        intro='We help organisations design programmes that can be delivered and measured, and set up the plans they need to manage them.',
        questions=['How will our activities lead to the change we want, and what has to hold true along the way?', 'Which indicators and targets should we report against?',
                   'How do we turn the design into a workplan and budget the team can follow?'],
        methods_title='Methods',
        methods=['Theory of change', 'Results frameworks and logframes', 'Indicators, baselines and targets', 'Workplans and implementation plans', 'Programme and portfolio management support'],
        cases=[], cta=('Designing a new programme or a new phase?', 'Discuss a programme design'),
        meta=('Programme Design and Management Services | REMO', 'Theories of change, results frameworks, indicators and workplans by REMO for new and redesigned development programmes in East Africa.')),
    'consultancy-advisory': dict(
        intro='We advise institutions and programmes on procurement, financial management, strategy, human resources and capacity building.',
        questions=['Are our procurement and financial procedures fit for the funds we manage?', 'What should our strategy for the next five years contain, and how will we track it?',
                   'Which skills does the team need, and how do we build them?'],
        methods_title='Areas of advice',
        methods=['Procurement', 'Financial management', 'Strategy', 'Human resources', 'Capacity building'],
        cases=['financial-sector-development-strategy', 'rwanda-ace-economic-analysis'],
        cta=('Reviewing your systems or preparing a strategy?', 'Discuss an advisory assignment'),
        meta=('Consultancy and Advisory Services | REMO', 'Advice from REMO on procurement, financial management, strategy, human resources and capacity building for institutions and programmes.')),
}


def services():
    b = Bands()
    hero = page_hero([HOME, ('Services', '/services')], 'Services',
                     'Four practices: monitoring and evaluation, market research, programme design and management, and consultancy and advisory.')
    cards = ''.join(f'<li><a class="svc-card" href="/services/{p["slug"]}"><span class="svc-badge">{sym(p["icon"])}</span>'
                    f'<h3>{p["title"]}</h3><p>{p["index"]}</p><p class="svc-typical">{p["typical"]}</p><span class="svc-more">Read more {arrow()}</span></a></li>' for p in PRACTICES)
    reg = f'''<section class="section {b()}" id="practices" aria-labelledby="practices-title">
  <div class="wrap">
    <div class="sec-head"><div>{eyebrow('Our services')}<h2 class="sec-title" id="practices-title">Our practices</h2><p class="sec-lead">Each practice page sets out the questions clients bring, the methods we use and assignments you can read.</p></div></div>
    <ul class="svc-cards">{cards}</ul>
  </div>
</section>'''
    main = '\n\n'.join([hero, reg, contact_band(b(), 'If the brief does not fit one practice neatly, send it anyway and we will reply with how we would approach it.', 'Discuss an assignment', '/contact?service=not-sure')])
    page(file='services.html', path='/services', nav='services', main=main, og='/assets/img/photos/office-03.jpg',
         title='Evaluation, Research and Advisory Services | REMO',
         desc='Monitoring and evaluation, market research, programme design and advisory work by REMO: the questions clients bring, the methods we use and assignments.',
         ld=[breadcrumb_ld([HOME, ('Services', '/services')])])
    for pr in PRACTICES:
        d = DETAIL[pr['slug']]
        b = Bands()
        crumbs = [HOME, ('Services', '/services'), (pr['title'], f'/services/{pr["slug"]}')]
        parts = [page_hero(crumbs, pr['title'], d['intro'])]
        parts.append(split(b(), 'questions', 'Questions clients bring', None, kicker=pr['title'], right=
                           '<ul class="q-list">' + ''.join(f'<li>{q}</li>' for q in d['questions']) + '</ul>'))
        tools = f'<p class="tools-line">{d["tools"]}</p>' if d.get('tools') else ''
        parts.append(split(b(), 'methods', d['methods_title'], None, kicker='Our approach', right=
                           '<ul class="plain-list">' + ''.join(f'<li>{m}</li>' for m in d['methods']) + '</ul>' + tools))
        if d.get('feature'):
            parts.append(split(b(), 'baselines', d['feature'][0], None, kicker='In focus', right=f'<p class="statement statement--sm">{d["feature"][1]}</p>'))
        cases = [q for q in PROJECTS if q['practice'] == pr['slug']][:2]
        if cases:
            tiles = ''.join(case_tile(q) for q in cases)
            n = len(cases)
            parts.append(f'''<section class="section {b('forest')}" id="work" aria-labelledby="work-title">
  <div class="wrap">
    <div class="sec-head"><div>{eyebrow('Our work')}<h2 class="sec-title" id="work-title">{'Assignment' if n == 1 else 'Assignments'}</h2></div><a class="btn btn--ghost-light" href="/projects">All projects</a></div>
    <div class="case-row{' case-row--one' if n == 1 else ''}">{tiles}</div>
  </div>
</section>''')
        parts.append(contact_band(b(), d['cta'][0], d['cta'][1], f'/contact?service={pr["slug"]}'))
        t, desc = d['meta']
        page(file=f'services/{pr["slug"]}.html', path=f'/services/{pr["slug"]}', nav='services', main='\n\n'.join(parts),
             og='/assets/img/photos/office-03.jpg', title=t, desc=desc, ld=[breadcrumb_ld(crumbs),
             {'@context': 'https://schema.org', '@type': 'Service', 'name': pr['title'], 'description': d['intro'],
              'provider': {'@id': ORG_ID}, 'areaServed': ['Rwanda', 'Uganda', 'Kenya', 'Burundi'], 'url': DOMAIN + f'/services/{pr["slug"]}'}])


# ---------------------------------------------------------------- Projects

def case_meta(p):
    """The case page's title and description: the admin portal's values, or a default from the project."""
    t = (p.get('seoTitle') or '').strip()
    if not t:
        t = p['short'][0].upper() + p['short'][1:] + ' | REMO'
        if len(t) >= 60:
            t = p['short'][:50].rsplit(' ', 1)[0] + ' | REMO'
    d = (p.get('seoDescription') or '').strip()
    if not d:
        where = f' in {p["country"]}' if p.get('country') else ''
        who = f' for {p["client"]}' if p.get('client') else ''
        d = f'{p["type"]} by REMO{who}{where}: {p["title"]}. Case page with the type of assignment, the client and related work.'
        if len(d) > 160:
            d = d[:157].rsplit(' ', 1)[0] + '...'
    return t, d


def projects():
    b = Bands()
    hero = page_hero([HOME, ('Projects', '/projects')], 'Projects',
                     'Assignments REMO has carried out for its clients, each with a case page that sets out the work.')
    feat = featured_projects()
    featured = f'''<section class="section {b()}" id="featured" aria-labelledby="featured-title">
  <div class="wrap">
    {eyebrow('Featured assignments')}<h2 class="vh" id="featured-title">Featured assignments</h2>
    {mosaic(feat)}
  </div>
</section>'''
    # filters: only dimensions with values
    dims = [('service', 'Service', lambda p: PR_BY_SLUG[p['practice']]['title']),
            ('country', 'Country', lambda p: p.get('country')),
            ('year', 'Year', lambda p: p.get('year'))]
    groups = []
    for key, label, fn in dims:
        vals = OrderedDict()
        for p in PROJECTS:
            v = fn(p)
            if v:
                vals[v] = vals.get(v, 0) + 1
        if len(vals) < 2:
            continue
        btns = f'<button type="button" data-value="" aria-pressed="true">All</button>' + ''.join(
            f'<button type="button" data-value="{slugify(v)}" aria-pressed="false">{e(v)} <span class="n">{n}</span></button>' for v, n in sorted(vals.items()))
        groups.append(f'<div class="filter-group" role="group" aria-labelledby="f-{key}" data-filter="{key}"><span class="filter-label" id="f-{key}">{label}</span>{btns}</div>')
    rows = []
    for p in PROJECTS:
        attrs = f' data-service="{slugify(PR_BY_SLUG[p["practice"]]["title"])}" data-country="{slugify(p.get("country") or "")}" data-year="{slugify(p.get("year") or "")}"'
        meta = ', '.join(x for x in (p.get('country'), PR_BY_SLUG[p['practice']]['title']) if x)
        rows.append((f'/projects/{p["slug"]}', f'<span class="kind">{e(p["type"])}</span><h3>{e(p["title"])}</h3>', e(meta), None, attrs))
    reg = f'''<section class="section {b()}" id="all" aria-labelledby="all-title">
  <div class="wrap">
    <div class="sec-head"><div>{eyebrow('Our work')}<h2 class="sec-title" id="all-title">All assignments</h2></div></div>
    <div class="filters" data-filters="#assignments" hidden>{''.join(groups)}<p class="filter-status" role="status" aria-live="polite"></p></div>
    <div id="assignments">{register(rows)}</div>
  </div>
</section>'''
    main = '\n\n'.join([hero, featured, reg, contact_band(b(), 'Planning a similar study? Send us your terms of reference and the deadline.', 'Send terms of reference')])
    page(file='projects.html', path='/projects', nav='projects', main=main,
         title='Projects: Baselines, Strategies and Analysis | REMO',
         desc='Assignments carried out by REMO, the research and evaluation firm in Kigali, with a case page for each that sets out the client, the type of work and the place.',
         ld=[breadcrumb_ld([HOME, ('Projects', '/projects')])])
    CTA = {'Baseline study': 'Planning a baseline study? Send us the terms of reference and the deadline.',
           'Strategy development': 'Developing a sector strategy? Tell us what it must cover and when it is due.',
           'Development planning': 'Preparing a long-term development plan? Tell us about the process and the timeline.',
           'Financial and economic analysis': 'Commissioning an economic analysis of a project? Send us the scope and the deadline.'}
    for p in PROJECTS:
        b = Bands()
        pr = PR_BY_SLUG[p['practice']]
        crumbs = [HOME, ('Projects', '/projects'), (p['short'][0].upper() + p['short'][1:], f'/projects/{p["slug"]}')]
        lead = e(', '.join(x for x in (p['type'], p.get('country')) if x))
        hero = page_hero([(e(n), u) for n, u in crumbs], e(p['title']), lead)
        facts = [('Type of work', e(p['type'])), ('Service', f'<a href="/services/{pr["slug"]}">{pr["title"]}</a>')]
        facts += [(label, e(p.get(k))) for k, label in CASE_FACTS if p.get(k)]
        dl = ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in facts)
        mp = (f'<figure class="map-card">{map_img(p["map"], "Map of " + e(p["country"]) + " highlighted")}<figcaption>{e(p["country"])}</figcaption></figure>'
              if p.get('map') else '')
        secs = ''.join(f'<section class="case-section" aria-labelledby="c-{k}"><h2 id="c-{k}">{label}</h2>{paragraphs(p[k])}</section>'
                       for k, label in CASE_SECTIONS if p.get(k))
        others = [q for q in PROJECTS if q is not p]
        others = ([q for q in others if q['practice'] == p['practice']] + [q for q in others if q['practice'] != p['practice']])[:6]
        rel = register([(f'/projects/{q["slug"]}', f'<span class="kind">{e(q["type"])}</span><h3>{e(q["title"])}</h3>',
                         ', '.join(x for x in (q.get('country'), PR_BY_SLUG[q['practice']]['title']) if x), None, '') for q in others])
        body = f'''<section class="section {b()}" aria-label="Assignment details">
  <div class="wrap split">
    <aside class="split-head case-aside" aria-label="Facts">
      <dl class="fact-col">{dl}</dl>
      {mp}
    </aside>
    <div class="split-body">
      {secs}
      <section class="case-related" aria-labelledby="rel-title"><h2 id="rel-title" class="h3">Related assignments</h2>{rel}<p class="case-all"><a class="link" href="/projects">All projects</a></p></section>
    </div>
  </div>
</section>'''
        t, desc = case_meta(p)
        page(file=f'projects/{p["slug"]}.html', path=f'/projects/{p["slug"]}', nav='projects', title=t, desc=desc,
             main='\n\n'.join([hero, body, contact_band(b(), e(CTA.get(p['type'], 'Planning similar work? Send us the terms of reference and the deadline.')), 'Send terms of reference', f'/contact?service={pr["slug"]}')]),
             ld=[breadcrumb_ld(crumbs)])


# ---------------------------------------------------------------- Partners
def partners():
    b = Bands()
    hero = page_hero([HOME, ('Clients and partners', '/partners')], 'Clients and partners',
                     'Organisations REMO has carried out work for, and the firms we have worked with in consortia or as a subcontractor.')
    cats = OrderedDict()
    for p in PARTNERS:
        cats.setdefault(p['category'], []).append(p)
    live = any(partner_live(p) for p in PARTNERS)
    tabs = f'<button type="button" data-value="" aria-pressed="true">All <span class="n">{len(PARTNERS)}</span></button>' + ''.join(
        f'<button type="button" data-value="{slugify(c)}" aria-pressed="false">{c} <span class="n">{len(ps)}</span></button>' for c, ps in cats.items())
    blocks = []
    for c, ps in cats.items():
        grp = ps[0]['group']
        note = f'<p class="cat-note">{grp}</p>' if grp != 'Clients' else ''
        blocks.append(f'''<section class="partner-cat" data-category="{slugify(c)}" aria-labelledby="cat-{slugify(c)}">
      <div class="cat-head"><h2 class="h3" id="cat-{slugify(c)}">{c}</h2>{note}</div>
      <ul class="logo-grid">{''.join(logo_tile(p) for p in ps)}</ul>
    </section>''')
    lead = 'Select an organisation marked with a green dot to see the work we did together.'
    sec = f'''<section class="section {b()}" id="organisations" aria-labelledby="org-title">
  <div class="wrap">
    {eyebrow('Who we work with')}<h2 class="vh" id="org-title">Organisations</h2>
    <p class="sec-lead sec-lead--gap" data-live-note{'' if live else ' hidden'}>{lead}</p>
    <div class="filters filters--tabs" data-filters="#partner-cats" hidden><div class="filter-group" role="group" aria-label="Filter by category" data-filter="category">{tabs}</div><p class="filter-status" role="status" aria-live="polite"></p></div>
    <div id="partner-cats" class="partner-cats">
    {''.join(blocks)}
    </div>
  </div>
</section>'''
    main = '\n\n'.join([hero, sec, contact_band(b(), 'Bidding for work in East Africa? REMO joins consortia as a research and evaluation partner.', 'Discuss a partnership', '/contact?service=not-sure')])
    page(file='partners.html', path='/partners', nav='partners', main=main,
         title='Clients and Partners | REMO',
         desc='Organisations REMO has worked with: UN agencies, bilateral donors, government institutions in Rwanda, research firms, foundations and civil society groups.',
         ld=[breadcrumb_ld([HOME, ('Clients and partners', '/partners')])])


# ---------------------------------------------------------------- Contact, privacy, 404

def site_details(src):
    """The contact and privacy sources were written with the original email and phone: swap in site.json's."""
    return (src.replace('mailto:info@researchmogulsea.com', 'mailto:' + EMAIL).replace('info@researchmogulsea.com', EMAIL)
            .replace('tel:+250781199611', PHONE_HREF).replace('+250&nbsp;781&nbsp;199&nbsp;611', PHONE))


def contact():
    old = site_details((HERE / 'src/contact-src.html').read_text())
    form = re.search(r'<form class="form".*?</form>\s*<div class="form-result form-result--ok".*?</div>\s*<div class="form-result form-result--fail".*?</div>', old, re.S).group(0)
    form = form.replace('class="btn btn--primary"', 'class="btn btn--lime"').replace('class="btn btn--outline"', 'class="btn btn--line"')
    form = form.replace('<span class="btn-icon"><svg aria-hidden="true"><use href="#i-arrow"/></svg></span>', arrow())
    form = re.sub(r'<h4>(.*?)</h4>', r'<h3>\1</h3>', form)
    b = Bands()
    hero = page_hero([HOME, ('Contact', '/contact')], 'Contact', 'Send us the terms of reference or a short description of the assignment, and we will reply by email.')
    body = f'''<section class="section {b()}" id="consultation" aria-label="Enquiry form and office details">
  <div class="wrap contact-grid">
    <div class="form-card" data-consult>
      {eyebrow('Get in touch')}<h2 class="h3" id="form-title">Tell us about the assignment</h2>
      <p class="form-intro">Include the objectives, the location, the timeline and, if you have them, the terms of reference. Fields are required unless marked optional.</p>
      <noscript><p class="no-js-note">With JavaScript off, sending opens your email app with your answers. Attach the terms of reference there, or email <a href="mailto:{EMAIL}">{EMAIL}</a>.</p></noscript>
      {form}
    </div>
    <aside class="office" id="office" aria-labelledby="office-title">
      {eyebrow('Visit us')}<h2 class="h3" id="office-title">Office</h2>
      <dl class="fact-col">
        <div><dt>Email</dt><dd><a href="mailto:{EMAIL}">{EMAIL}</a></dd></div>
        <div><dt>Phone</dt><dd><a href="{PHONE_HREF}">{PHONE}</a></dd></div>
        <div><dt>Address</dt><dd>{'<br>'.join(ADDRESS_LINES)}</dd></div>
      </dl>
      <a class="link" href="{MAPS_LINK}" target="_blank" rel="noopener">Get directions <span class="vh">(opens Google Maps in a new tab)</span></a>
      <figure class="map-card">{map_img('rwanda-kigali', 'Map of Rwanda with Kigali marked')}<figcaption>Head office, Kigali</figcaption></figure>
    </aside>
  </div>
</section>'''
    page(file='contact.html', path='/contact', nav=None, main=hero + '\n\n' + body,
         title='Contact REMO | Discuss a Research Assignment',
         desc='Send REMO your terms of reference or a short brief for an evaluation, survey or market study. Office in Kimihurura, Kigali. Email and phone details here.',
         ld=[breadcrumb_ld([HOME, ('Contact', '/contact')])])


def privacy():
    old = site_details((HERE / 'src/privacy-src.html').read_text())
    prose = re.search(r'<div class="prose[^"]*">(.*?)</div>', old, re.S).group(1).strip()
    b = Bands()
    hero = page_hero([HOME, ('Privacy notice', '/privacy')], 'Privacy notice', 'How we handle the details you send us through this website.')
    body = f'<div class="section {b()}"><div class="wrap"><div class="prose">\n{prose}\n</div></div></div>'
    page(file='privacy.html', path='/privacy', nav=None, main=hero + '\n\n' + body,
         title='Privacy Notice | REMO',
         desc='How REMO uses the details you send through the consultation form on this website, who can see them, how long we keep them and how to ask us to delete them.',
         ld=[breadcrumb_ld([HOME, ('Privacy notice', '/privacy')])])


def not_found():
    main = f'''<section class="section section--forest on-dark nf" aria-labelledby="page-title">
  <div class="wrap split">
    <div class="split-head">
      <h1 class="sec-title" id="page-title">Page not found</h1>
      <p class="sec-lead">The page you asked for is not on this site. It may have moved when the site was rebuilt.</p>
      <ul class="nf-links">
        <li><a class="btn btn--lime" href="/">Home {arrow()}</a></li>
        <li><a class="btn btn--ghost-light" href="/projects">Projects</a></li>
        <li><a class="btn btn--ghost-light" href="/contact">Contact</a></li>
      </ul>
    </div>
    <figure class="where-map"><img src="/assets/img/maps/east-africa.svg" width="640" height="560" alt="" decoding="async"></figure>
  </div>
</section>'''
    page(file='404.html', path='/404', nav=None, main=main, canonical=False,
         title='Page not found | REMO',
         desc='The page you asked for is not on the REMO website. Go to the home page, the list of projects or the contact page to find what you were looking for.')


def sitemap(team_ids):
    urls = ['/', '/about', '/team', '/services'] + [f'/services/{p["slug"]}' for p in PRACTICES] + ['/projects'] + \
           [f'/projects/{p["slug"]}' for p in sorted(PROJECTS, key=lambda p: p['slug'])] + ['/partners', '/contact', '/privacy'] + \
           [f'/team/{i}' for i in team_ids]
    body = ''.join(f'  <url><loc>{DOMAIN}{u}</loc></url>\n' for u in urls)
    (ROOT / 'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}</urlset>\n')


if __name__ == '__main__':
    only = set(sys.argv[1:])
    for fn in (home, about, team, services, projects, partners, contact, privacy, not_found):
        fn()
    # Search titles and descriptions outside the usual lengths are reported, not fatal:
    # the admin portal can produce them, and the page is still fine to publish.
    for x in [p['file'] + ': ' + x for p in PAGES for x in check_meta(p)]:
        print('note: length', x)
    # Remove case pages for projects that are no longer in projects.json.
    keep = {f"{q['slug']}.html" for q in PROJECTS}
    for f in (ROOT / 'projects').glob('*.html'):
        if f.name not in keep:
            f.unlink()
            print('removed', f.relative_to(ROOT))
    for p in PAGES:
        if not only or p['file'] in only:
            build(p)
    sitemap([p['id'] for p in TEAM])
    print('built', len(PAGES))
    # build.json tells the admin portal which content the live pages were built from.
    import hashlib
    blob = b'\n'.join((ROOT / f'assets/data/{n}.json').read_bytes() for n in ('team', 'partners', 'projects', 'site'))
    (ROOT / 'assets/data/build.json').write_text(json.dumps({'content': hashlib.sha256(blob).hexdigest()}) + '\n')
    for tool in ('tools/build-team.mjs', 'tools/stamp-assets.mjs'):
        r = subprocess.run(['node', tool], cwd=ROOT, capture_output=True, text=True)
        print(r.stdout.strip(), r.stderr.strip())
        if r.returncode:
            sys.exit(r.returncode)
