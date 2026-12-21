// Builds every REMO page from the data in assets/data/. Run from the repository root: npm run build
// (node build/build.mjs). /team/<id> pages come from tools/build-team.mjs, which this runs at the end.
// Needs Node 18 or later and no packages.
//   node build/build.mjs                 builds everything
//   node build/build.mjs about.html      writes only the pages named (the rest still runs)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, unlinkSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(HERE);
const DOMAIN = 'https://remo.rw';

// ---------------------------------------------------------------- text helpers
// Text files are read with Windows line endings turned into \n, and "whitespace" means what it
// means in Python, so that the pages are the same as those the earlier Python builder made.
const read = (p) => readFileSync(p, 'utf8').replace(/\r\n?/g, '\n');
const readJSON = (rel) => JSON.parse(read(join(ROOT, rel)));
const WS = '\\t\\n\\x0b\\x0c\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
const RE_TRIM = new RegExp(`^[${WS}]+|[${WS}]+$`, 'g');
const RE_RUN = new RegExp(`[${WS}]+`, 'g');
const RE_PARA = new RegExp(`\\n[${WS}]*\\n`);
const strip = (s) => s.replace(RE_TRIM, '');
const words = (s) => s.split(RE_RUN).filter(Boolean);
const chars = (s) => Array.from(s);
const len = (s) => chars(s).length;
const cut = (s, a, b) => chars(s).slice(a, b).join('');
const cap = (s) => (s ? chars(s)[0].toUpperCase() + cut(s, 1) : s);
const beforeLastSpace = (s) => { const i = s.lastIndexOf(' '); return i < 0 ? s : s.slice(0, i); };
// String order by code point, as Python sorts.
const byCodePoint = (a, b) => {
  const x = chars(a), y = chars(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0) - y[i].codePointAt(0);
    if (d) return d;
  }
  return x.length - y.length;
};
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
const e = (s) => esc(s || '');
// Two decimals, with exact halves rounded to even as Python's format() does.
function fixed2(x) {
  const k = x * 1000;
  if (Number.isInteger(k) && Math.abs(k % 10) === 5 && Number.isInteger(x * 8)) {
    const lo = Math.floor(x * 100);
    return ((lo % 2 === 0 ? lo : lo + 1) / 100).toFixed(2);
  }
  return x.toFixed(2);
}

// ---------------------------------------------------------------- data
const SITE = readJSON('assets/data/site.json');
// The one email address every page shows: the footer, the contact bands, the Contact and Privacy pages
// and the structured data all read EMAIL. It comes from "email" in assets/data/site.json (also editable
// in the admin portal at /admin), so changing that one value changes it everywhere.
const EMAIL = esc(strip(SITE.email));
const PHONE = esc(strip(SITE.phone)).replaceAll(' ', '&nbsp;');
const PHONE_HREF = 'tel:' + SITE.phone.replace(/[^0-9+]/g, '');
const ADDRESS_LINES = SITE.addressLines.filter((x) => strip(x)).map((x) => esc(strip(x)));
const ADDRESS = ADDRESS_LINES.join(', ');
// Without a mapsLink, search Google Maps for the address (built from the plain text, then escaped once).
const mapsQuery = words(SITE.addressLines.map(strip).filter(Boolean).join(' ').replaceAll(',', '')).map(encodeURIComponent).join('+');
const MAPS_LINK = esc(SITE.mapsLink || 'https://www.google.com/maps/search/?api=1&query=' + mapsQuery);
const ORG_ID = DOMAIN + '/#organization';
const DEFAULT_OG = '/assets/img/photos/office-01.jpg';

const PARTNERS = readJSON('assets/data/partners.json').partners;
const TEAM = readJSON('assets/data/team.json').team;
const P_BY_ID = Object.fromEntries(PARTNERS.map((p) => [p.id, p]));

const SPRITE = {
  ...JSON.parse(read(join(HERE, 'src/icons.json'))),
  arrow: '<symbol id="arrow" viewBox="0 0 16 16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
  'arrow-ne': '<symbol id="arrow-ne" viewBox="0 0 16 16"><path d="M4.5 11.5l7-7M6 4.5h5.5V10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
  close: '<symbol id="close" viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>',
  menu: '<symbol id="menu" viewBox="0 0 18 18"><path d="M2 5h14M2 9h14M2 13h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>',
};

const NAV = [['home', '/', 'Home'], ['about', '/about', 'About'], ['services', '/services', 'Services'], ['projects', '/projects', 'Projects'],
  ['team', '/team', 'Team'], ['partners', '/partners', 'Clients and partners'], ['contact', '/contact', 'Contact']];

const PRACTICES = [
  { slug: 'monitoring-evaluation', icon: 'i-me', title: 'Monitoring and evaluation',
    home: 'Baselines, midlines, endlines and evaluations, and the frameworks and indicators that connect them.',
    index: 'Studies before, during and after a programme, designed so that each round can be compared with the one before.',
    typical: 'Needs assessments, baseline and endline studies, evaluations, indicator frameworks' },
  { slug: 'market-research', icon: 'i-mr', title: 'Market research',
    home: 'Surveys and qualitative research on customers and markets, with recommendations a business or programme can use.',
    index: 'Evidence on who your customers are, how large the market is and why people take up a service or do not.',
    typical: 'Qualitative research, surveys, customer and market analysis' },
  { slug: 'project-planning-management', icon: 'i-pm', title: 'Programme design and management',
    home: 'Theories of change, results frameworks and workplans for new and redesigned programmes.',
    index: 'Help turning a programme idea into a design that a team can deliver, measure and manage.',
    typical: 'Theory of change, logframes, indicators and targets, workplans' },
  { slug: 'consultancy-advisory', icon: 'i-ca', title: 'Consultancy and advisory',
    home: 'Procurement, financial management, strategy, human resources and capacity building for institutions and programmes.',
    index: 'Advice for institutions on their systems, their plans and the skills of their staff.',
    typical: 'Procurement, financial management, strategy, human resources, capacity building' },
];
const PR_BY_SLUG = Object.fromEntries(PRACTICES.map((p) => [p.slug, p]));

const PROJECTS = readJSON('assets/data/projects.json').projects;
// Header images for case pages: assets/img/projects/<slug>.jpg and .webp at 1600 by 800 px, plus
// <slug>-800 at 800 by 400 px. They are generated illustrations, not photos from the assignment, so
// every one carries a caption saying so. The alt text for each lives in project-images.json; a
// project without an entry there, or without the files, simply has no header image.
const PROJECT_IMAGES = readJSON('assets/data/project-images.json').images;
for (const p of PROJECTS) {
  p.practice = p.service;
  p.short = p.shortTitle || p.title;
}
// Fields a case page shows when filled. Keys match the project records.
const CASE_FACTS = [['client', 'Client'], ['funder', 'Funder'], ['country', 'Country'], ['period', 'Period'],
  ['role', 'REMO’s role'], ['method', 'Method']];
const CASE_SECTIONS = [['context', 'Context'], ['approach', 'Our approach'], ['findings', 'What we found'], ['use', 'How it was used']];
const MAP_SIZE = {};
for (const f of readdirSync(join(ROOT, 'assets/img/maps'))) {
  if (!f.startsWith('map-') || !f.endsWith('.svg')) continue;
  const head = cut(read(join(ROOT, 'assets/img/maps', f)).slice(0, 800), 0, 400);
  const m = head.match(/<svg[^>]*\bviewBox="0 0 (\d+) (\d+)"/);
  if (m) MAP_SIZE[f.slice(4, -4)] = [Number(m[1]), Number(m[2])];
}

const slugify = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
for (const p of PROJECTS) p.map = slugify(p.country) in MAP_SIZE ? slugify(p.country) : null;

function initials(name) {
  const w = words(name);
  return (chars(w[0])[0] + chars(w[w.length - 1])[0]).toUpperCase();
}

function sprite(body) {
  const used = [...new Set([...body.matchAll(/href="#([a-z-]+)"/g)].map((m) => m[1]))].filter((u) => Object.hasOwn(SPRITE, u)).sort(byCodePoint);
  return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + used.map((u) => SPRITE[u]).join('') + '</defs></svg>';
}

const jsonld = (obj) => '<script type="application/ld+json">\n' + JSON.stringify(obj, null, 1) + '\n</script>';

const breadcrumbLd = (trail) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement:
  trail.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: DOMAIN + u })) });

function head(p) {
  const url = DOMAIN + p.path;
  const og = DOMAIN + (p.og ?? DEFAULT_OG);
  const t = e(p.title), d = e(p.desc);
  let pre = '';
  if (p.preload) {
    pre = '<link rel="preload" as="image" href="/assets/img/photos/office-04.webp" ' +
      'imagesrcset="/assets/img/photos/office-04-1000.webp 1000w, /assets/img/photos/office-04.webp 2000w" ' +
      'imagesizes="150vw" type="image/webp" media="(min-width: 1081px)" fetchpriority="high">\n';
  }
  const blocks = (p.ld || []).map(jsonld).join('\n');
  const robots = '<meta name="robots" content="noindex">\n';
  const canon = (p.canonical ?? true) ? `<link rel="canonical" href="${url}">\n` : '';
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${t}</title>
<meta name="description" content="${d}">
${robots}${canon}<meta name="theme-color" content="#073716">
<meta property="og:type" content="${p.og_type ?? 'website'}">
<meta property="og:site_name" content="Research Moguls (REMO)">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/img/brand/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/img/brand/apple-touch-icon.png">
${pre}<link rel="preload" href="/assets/fonts/manrope-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add("js");setTimeout(function(){document.documentElement.classList.add("hero-go")},700)</script>
<link rel="stylesheet" href="/assets/css/tokens.css">
<link rel="stylesheet" href="/assets/css/styles.css">
${blocks}
</head>`;
}

const BRAND_IMG = '<picture><source type="image/webp" srcset="/assets/img/brand/remo-mark-96.webp">' +
  '<img src="/assets/img/brand/remo-mark-96.png" width="40" height="40" alt=""></picture>';

const brand = (cls = 'brand') => `<a class="${cls}" href="/">${BRAND_IMG}` +
  '<span class="brand-text"><b>REMO</b><small>Research Moguls</small></span></a>';

function header(cur) {
  const links = NAV.map(([key, href, label]) => `<li><a href="${href}"${key === cur ? ' aria-current="page"' : ''}>${label}</a></li>`);
  return `<header class="site-header" id="top">
  <div class="wrap">
    ${brand()}
    <nav class="nav" aria-label="Main">
      <ul>${links.join('')}</ul>
    </nav>
    <a class="btn btn--lime header-cta" href="/contact">Discuss an assignment</a>
    <button class="menu-btn" type="button" aria-haspopup="dialog" aria-controls="site-menu"><svg width="18" height="18" aria-hidden="true"><use href="#menu"/></svg><span class="vh">Open menu</span></button>
  </div>
</header>
<dialog class="menu-dialog" id="site-menu" aria-label="Menu">
  <div class="wrap menu-top">
    ${brand()}
    <button class="dlg-close" type="button" data-close><svg width="16" height="16" aria-hidden="true"><use href="#close"/></svg><span class="vh">Close menu</span></button>
  </div>
  <nav class="wrap menu-nav" aria-label="Menu">
    <ul>${links.join('')}</ul>
    <a class="btn btn--lime" href="/contact">Discuss an assignment <svg width="16" height="16" aria-hidden="true"><use href="#arrow"/></svg></a>
  </nav>
</dialog>`;
}

function footer() {
  const svc = PRACTICES.map((p) => `<li><a href="/services/${p.slug}">${p.title}</a></li>`).join('');
  return `<footer class="site-footer on-dark">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        ${brand('brand brand--light')}
        <p>Research, evaluation and advisory work for East Africa, from Kigali since 2007.</p>
      </div>
      <nav aria-labelledby="ft-services">
        <h2 id="ft-services">Services</h2>
        <ul>${svc}</ul>
      </nav>
      <nav aria-labelledby="ft-company">
        <h2 id="ft-company">Company</h2>
        <ul><li><a href="/about">About</a></li><li><a href="/team">Team</a></li><li><a href="/partners">Clients and partners</a></li><li><a href="/projects">Projects</a></li><li><a href="/contact">Contact</a></li><li><a href="/privacy">Privacy notice</a></li></ul>
      </nav>
      <div>
        <h2>Contact</h2>
        <ul><li><a href="mailto:${EMAIL}">${EMAIL}</a></li><li><a href="${PHONE_HREF}">${PHONE}</a></li><li>${ADDRESS_LINES.join('<br>')}</li></ul>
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
</footer>`;
}

function pageHero(crumbs, title, lead = null, extra = '') {
  let trail = crumbs.slice(0, -1).map(([n, u]) => `<li><a href="${u}">${n}</a></li>`).join('');
  trail += `<li><span aria-current="page">${crumbs[crumbs.length - 1][0]}</span></li>`;
  const ld = lead ? `\n    <p class="page-lead">${lead}</p>` : '';
  return `<section class="page-hero on-dark" aria-labelledby="page-title">
  <div class="wrap">
    <nav class="breadcrumb" aria-label="Breadcrumb"><ol>${trail}</ol></nav>
    <h1 id="page-title">${title}</h1>${ld}${extra}
  </div>
</section>`;
}

// A photo from assets/img/photos/: <name>.jpg and .webp at 1600 px, and <name>-800 at 800 px.
function caseImage(slug) {
  const alt = PROJECT_IMAGES[slug];
  const base = `/assets/img/projects/${slug}`;
  if (!alt || !existsSync(join(ROOT, base.slice(1) + '.jpg'))) return '';
  const set = (ext) => `${base}-800.${ext} 800w, ${base}.${ext} 1600w`;
  const sizes = '(max-width: 1280px) 100vw, 1240px';
  return `<figure class="photo photo--case"><picture><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img src="${base}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="1600" height="800" alt="${e(alt)}" decoding="async"></picture>` +
    `<figcaption>Illustration, not a photo from this assignment</figcaption></figure>`;
}

function photo(name, alt, sizes, cls = 'photo') {
  const set = (ext) => `/assets/img/photos/${name}-800.${ext} 800w, /assets/img/photos/${name}.${ext} 1600w`;
  return `<figure class="${cls}"><picture><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img src="/assets/img/photos/${name}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="1600" height="900" alt="${alt}" loading="lazy" decoding="async"></picture></figure>`;
}

const arrow = () => '<svg width="16" height="16" aria-hidden="true"><use href="#arrow"/></svg>';

// Gives each section its background so that white and sage (mist) alternate and
// no two neighbouring sections share a colour. Forest sections are fixed.
function Bands() {
  let prev = 'forest';
  return (kind = 'auto') => {
    if (kind === 'forest') { prev = 'forest'; return 'section--forest on-dark'; }
    const nxt = prev === 'forest' || prev === 'mist' ? 'white' : 'mist';
    prev = nxt;
    return nxt === 'mist' ? 'section--mist' : 'section--white';
  };
}

function contactBand(band, title, label = 'Send your terms of reference', href = '/contact') {
  return `<section class="section contact-band ${band}" aria-labelledby="cta-title">
  <div class="wrap">
    <h2 id="cta-title">${title}</h2>
    <div>
      <ul class="contact-lines">
        <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
        <li><a href="${PHONE_HREF}">${PHONE}</a></li>
        <li>${ADDRESS}</li>
      </ul>
      <a class="btn btn--lime" href="${href}">${label} ${arrow()}</a>
    </div>
  </div>
</section>`;
}

function logoImg(p, lazy = true) {
  const alt = e(p.name);
  const dot = p.logo.lastIndexOf('.');
  const ext = p.logo.slice(dot + 1), base = p.logo.slice(0, dot);
  const ratio = p.logoWidth / p.logoHeight;
  const load = lazy ? ' loading="lazy"' : '';
  let img = `<img src="${p.logo}" width="${p.logoWidth}" height="${p.logoHeight}" alt="${alt}"${load} decoding="async" style="--r:${fixed2(ratio)}">`;
  if (ext !== 'svg' && existsSync(join(ROOT, base.replace(/^\/+/, '') + '.webp'))) img = `<picture><source type="image/webp" srcset="${base}.webp">${img}</picture>`;
  return img;
}

const partnerLive = (p) => Boolean(p.confirmed && p.assignments && p.assignments.length);

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

function logoTile(p) {
  const inner = `<span class="logo-box">${logoImg(p)}<span class="logo-name" aria-hidden="true">${e(p.name)}</span></span>`;
  if (partnerLive(p)) {
    const count = plural(p.assignments.length, 'assignment');
    return `<li><a class="logo-tile is-live" href="/partners#partner=${p.id}" data-partner="${p.id}" aria-haspopup="dialog" ` +
      `aria-label="${e(p.name)}: ${count}, see the work together">${inner}<span class="logo-count" aria-hidden="true">${count}</span></a></li>`;
  }
  return `<li><span class="logo-tile" data-partner-id="${p.id}">${inner}</span></li>`;
}

function personTile(p, level = 3) {
  const portrait = p.consentToPublish && p.portrait
    ? `<img src="${e(p.portrait)}" width="400" height="500" alt="" loading="lazy" decoding="async">`
    : `<span class="mono" aria-hidden="true">${initials(p.name)}</span>`;
  return `<li><a class="person" href="/team/${p.id}" data-person="${p.id}" aria-haspopup="dialog">` +
    `<span class="portrait">${portrait}</span><h${level}>${e(p.name)}</h${level}><p>${e(p.role)}</p></a></li>`;
}

function mapImg(name, alt = '', cls = 'map') {
  const [w, h] = MAP_SIZE[name];
  return `<img class="${cls}" src="/assets/img/maps/map-${name}.svg" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async">`;
}

// Tiles show three short facts; the case page has the rest.
const TILE_FACTS = [['client', 'Client'], ['country', 'Country'], ['year', 'Period']];

// The project's header image as a card background, behind the green overlay and the map. It is
// decorative here (the card's text names the project), so the alt text is empty.
function casePhoto(slug, sizes) {
  const base = `/assets/img/projects/${slug}`;
  if (!PROJECT_IMAGES[slug] || !existsSync(join(ROOT, base.slice(1) + '.jpg'))) return '';
  const set = (ext) => `${base}-800.${ext} 800w, ${base}.${ext} 1600w`;
  return `<span class="case-photo"><picture><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img src="${base}-800.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="800" height="400" alt="" loading="lazy" decoding="async"></picture></span>`;
}

function caseTile(p, feature = false, level = 3) {
  const facts = TILE_FACTS.filter(([key]) => p[key]).map(([key, label]) => [label, p[key]]);
  let dl = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('');
  dl = dl ? `<dl>${dl}</dl>` : '';
  const mp = p.map ? `<span class="case-map">${mapImg(p.map)}</span>` : '';
  const photo = casePhoto(p.slug, feature ? '(max-width: 1080px) 100vw, 720px' : '(max-width: 1080px) 100vw, 620px');
  const cls = (feature ? 'case case--feature' : 'case') + (photo ? ' case--photo' : '');
  // "Baseline, quarterly monitoring, mid-term and end-term evaluations" becomes three short facts.
  const parts = feature && p.method ? p.method.split(/,\s*/).map(strip).filter(Boolean) : [];
  const method = parts.length ? '<ul class="case-method">' + parts.map((m) => `<li>${e(cap(m))}</li>`).join('') + '</ul>' : '';
  return `<a class="${cls}" href="/projects/${p.slug}"><div class="case-top"><span class="kind">${e(p.type)}</span>` +
    `<h${level}><span class="title-link">${e(p.title)}</span></h${level}>${method}</div>${dl}${photo}${mp}</a>`;
}

function mosaic(projects, level = 3) {
  if (projects.length < 3) {
    const n = projects.length;
    return `<div class="case-row${n === 1 ? ' case-row--one' : ''}">` + projects.map((p) => caseTile(p, false, level)).join('') + '</div>';
  }
  const [a, b, c] = projects;
  return `<div class="mosaic">${caseTile(a, true, level)}<div class="stack">${caseTile(b, false, level)}${caseTile(c, false, level)}</div></div>`;
}

const PARTNER_DIALOG = `<dialog class="partner-dialog" id="partner-dialog" aria-labelledby="pd-title">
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
</dialog>`;

const PROFILE_DIALOG = `<dialog class="profile-dialog" id="profile-dialog" aria-labelledby="pf-name">
  <div class="top"><button class="dlg-close" type="button" data-close><svg width="16" height="16" aria-hidden="true"><use href="#close"/></svg><span class="vh">Close profile</span></button></div>
  <div class="inner">
    <div class="pf-portrait" id="pf-portrait"></div>
    <div class="stagger" id="pf-body"></div>
  </div>
</dialog>`;

function build(p) {
  let body = header(p.nav ?? null) + '\n\n<main id="main">\n' + p.main.replace(/^\n+|\n+$/g, '') + '\n</main>\n\n' + footer();
  let dialogs = '';
  if (body.includes('data-partner=') || body.includes('data-partner-id=')) dialogs += '\n' + PARTNER_DIALOG;
  if (body.includes('data-person=')) dialogs += '\n' + PROFILE_DIALOG;
  body += dialogs;
  const doc = head(p) + '\n<body>\n<a class="skip-link" href="#main">Skip to main content</a>\n' + sprite(body) + '\n' + body +
    '\n<script src="/assets/js/main.js" defer></script>\n</body>\n</html>\n';
  const out = join(ROOT, p.file);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, doc);
}

function checkMeta(p) {
  const probs = [];
  if (len(p.title) >= 60) probs.push(`title ${len(p.title)}: ${p.title}`);
  if (!(len(p.desc) >= 120 && len(p.desc) <= 160)) probs.push(`desc ${len(p.desc)}: ${p.desc}`);
  return probs;
}

// The projects marked featured, in list order, topped up with the others so a full row shows.
function featuredProjects(n = 3) {
  return [...PROJECTS.filter((p) => p.featured), ...PROJECTS.filter((p) => !p.featured)].slice(0, n);
}

// Plain text from the admin portal: a blank line starts a new paragraph.
function paragraphs(text) {
  return (text || '').split(RE_PARA).map((x) => strip(x.replace(RE_RUN, ' '))).filter(Boolean).map((x) => `<p>${e(x)}</p>`).join('');
}

const NUM_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const numWord = (n) => (n < NUM_WORDS.length ? NUM_WORDS[n] : String(n));
const isUpper = (w) => w.toUpperCase() === w && w.toLowerCase() !== w;

// "an" before a vowel sound: "an associate", and for an abbreviation read letter by letter, "an M&E lead".
function article(phrase) {
  const w = words(phrase)[0] || '';
  if (isUpper(w)) return 'AEFHILMNORSX'.includes(chars(w)[0]) ? 'an' : 'a';
  return 'aeiou'.includes(chars(w)[0]) ? 'an' : 'a';
}

// 'two managing partners, a director and a senior associate', from the roles in team.json.
function leadersPhrase(people) {
  const counts = new Map();
  for (const p of people) {
    const r = strip(p.role || '');
    if (r) counts.set(r, (counts.get(r) || 0) + 1);
  }
  const bits = [];
  for (const [r, n] of counts) {
    const low = words(r).map((w) => (isUpper(w) ? w : w.toLowerCase())).join(' ');
    bits.push(n === 1 ? article(low) + ' ' + low : `${numWord(n)} ${low}s`);
  }
  if (!bits.length) return '';
  return bits.length === 1 ? bits[0] : bits.slice(0, -1).join(', ') + ' and ' + bits[bits.length - 1];
}

// ================================================================ pages
const HOME = ['Home', '/'];
const ORG = {
  '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': ORG_ID,
  name: 'Research Moguls (REMO)', alternateName: ['REMO', 'Research Moguls'], url: DOMAIN + '/',
  logo: DOMAIN + '/assets/img/brand/icon-192.png', image: DOMAIN + '/assets/img/photos/office-01.jpg',
  description: 'Research and consultancy firm in Kigali running baseline studies, evaluations, surveys and market research for governments, UN agencies, donors and NGOs in East Africa.',
  foundingDate: '2007', email: EMAIL, telephone: PHONE_HREF.slice(4),
  address: { '@type': 'PostalAddress', streetAddress: SITE.addressLines[0], addressLocality: 'Kigali', addressCountry: 'RW' },
  areaServed: ['Rwanda', 'Uganda', 'Kenya', 'Burundi'].map((c) => ({ '@type': 'Country', name: c })),
};
const WEBSITE = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': DOMAIN + '/#website', url: DOMAIN + '/',
  name: 'Research Moguls (REMO)', inLanguage: 'en-GB', publisher: { '@id': ORG_ID } };
const HOME_LOGOS = PARTNERS.filter((p) => p.showOnHome).map((p) => p.id);
const LEADERS = TEAM.filter((p) => p.group === 'Leadership');
const LEAD_PHRASE = leadersPhrase(LEADERS);
const STEPS = [
  ['Design', 'We agree with you the questions the study must answer, then set the sample, the data collection tools and the analysis plan before fieldwork starts.'],
  ['Data collection', 'We collect primary data with digital tools such as KoboToolbox and ODK, and review the existing data and documents the study needs.'],
  ['Analysis', 'We clean and analyse the data, usually in Stata or SPSS, and check each finding against the questions agreed at the design stage.'],
  ['Reporting', 'We report findings and recommendations in plain language and, where you want it, help your team put them into practice.'],
];
const PAGES = [];
const page = (kw) => PAGES.push(kw);

function register(rows, id = '') {
  return `<ul class="register"${id ? ` id="${id}"` : ''}>` + rows.map(([href, title, desc, typical, attrs]) => {
    const t = typical ? `<p class="typical">${typical}</p>` : '';
    return `<li class="reg-row"${attrs}><a href="${href}"><div class="reg-title">${title}</div>` +
      `<div class="reg-desc"><p>${desc}</p>${t}</div><span class="go">${arrow()}</span></a></li>`;
  }).join('') + '</ul>';
}

const sym = (name, size = 24) => `<svg width="${size}" height="${size}" aria-hidden="true"><use href="#${name}"/></svg>`;
const eyebrow = (text) => (text ? `<p class="eyebrow">${text}</p>` : '');

function split(band, sid, title, lead, right, extraLeft = '', kicker = '') {
  const ld = lead ? `<p class="sec-lead">${lead}</p>` : '';
  return `<section class="section ${band}" id="${sid}" aria-labelledby="${sid}-title">
  <div class="wrap split">
    <div class="split-head">${eyebrow(kicker)}<h2 class="sec-title" id="${sid}-title">${title}</h2>${ld}${extraLeft}</div>
    <div class="split-body">${right}</div>
  </div>
</section>`;
}

// The East Africa map inline (not an <img>), so the About page can light its countries one by one.
const regionMapSvg = (id) => strip(read(join(ROOT, 'assets/img/maps/east-africa.svg')))
  .replace('<svg ', '<svg width="640" height="560" ').replaceAll('aria-labelledby="map-t"', `aria-labelledby="${id}"`).replaceAll('id="map-t"', `id="${id}"`);

// Each word of the home headline in its own span, so main.js can bring the lines in one after another.
const heroWords = (html) => html.split(' ').map((w) => `<span class="w">${w}</span>`).join(' ');

// ---------------------------------------------------------------- Home
function home() {
  const b = Bands();
  const live = HOME_LOGOS.some((i) => partnerLive(P_BY_ID[i]));
  const lead = 'UN agencies, donors, Rwandan public bodies and research firms that REMO has worked for or with.' +
    `<span data-live-note${live ? '' : ' hidden'}> Select an organisation to see the work we did together.</span>`;
  const cards = PRACTICES.map((p) => `<li><a class="svc-card" href="/services/${p.slug}"><span class="svc-icon">${sym(p.icon)}</span>` +
    `<h3>${p.title}</h3><p>${p.home}</p><span class="svc-more">Read more ${arrow()}</span></a></li>`).join('');
  const practices = `<section class="section ${b()}" id="practices" aria-labelledby="practices-title">
  <div class="wrap">
    <div class="sec-head"><div>${eyebrow('Our services')}<h2 class="sec-title" id="practices-title">What we do</h2><p class="sec-lead">Four practices, from the needs assessment before a programme starts to the evaluation after it ends.</p></div></div>
    <ul class="svc-cards">${cards}</ul>
  </div>
</section>`;
  const clients = split(b(), 'clients', 'Clients and partners', lead,
    '<ul class="logo-grid logo-grid--home">' + HOME_LOGOS.map((i) => logoTile(P_BY_ID[i])).join('') + '</ul>',
    `<a class="link" href="/partners">All ${PARTNERS.length} organisations</a>`);
  const feat = featuredProjects();
  const work = `<section class="section ${b('forest')}" id="work" aria-labelledby="work-title">
  <div class="wrap">
    <div class="sec-head">
      <div>${eyebrow('Our work')}<h2 class="sec-title" id="work-title">Selected work</h2><p class="sec-lead">A selection of REMO’s assignments. Each one has its own case page.</p></div>
      <a class="btn btn--ghost-light" href="/projects">All projects</a>
    </div>
    ${mosaic(feat)}
  </div>
</section>`;
  const steps = STEPS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('');
  const how = `<section class="section ${b()}" id="how" aria-labelledby="how-title">
  <div class="wrap">
    <div class="sec-head"><div>${eyebrow('How we work')}<h2 class="sec-title" id="how-title">How an assignment runs</h2><p class="sec-lead">The same four stages apply to a baseline survey, an evaluation or a market study.</p></div></div>
    <ol class="steps">${steps}</ol>
  </div>
</section>`;
  const people = `<section class="section ${b()}" id="people" aria-labelledby="people-title">
  <div class="wrap">
    <div class="sec-head">
      <div><h2 class="sec-title" id="people-title">The people who lead the work</h2><p class="sec-lead">${cap(LEAD_PHRASE)}. Select a person to see their profile.</p></div>
      <a class="link" href="/team">Meet all ${TEAM.length} people</a>
    </div>
    <ul class="people">${LEADERS.map((p) => personTile(p)).join('')}</ul>
  </div>
</section>`;
  const hero = `<section class="hero on-dark" aria-labelledby="hero-title">
  <div class="hero-copy">
    <h1 id="hero-title">${heroWords('Evaluation, research and advice for development programmes in East&nbsp;Africa')}</h1>
    <p class="hero-lead">REMO designs and runs baseline studies, evaluations, surveys and market research for governments, UN agencies, donors and NGOs. Based in Kigali, working across Rwanda, Uganda, Kenya and Burundi since 2007.</p>
    <div class="hero-actions">
      <a class="btn btn--lime" href="/contact">Discuss an assignment ${arrow()}</a>
      <a class="btn btn--ghost-light" href="/projects">See our work</a>
    </div>
  </div>
  <figure class="hero-photo">
    <picture><source media="(max-width: 1080px)" srcset="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"><source type="image/webp" srcset="/assets/img/photos/office-04-1000.webp 1000w, /assets/img/photos/office-04.webp 2000w" sizes="150vw"><img src="/assets/img/photos/office-04.jpg" srcset="/assets/img/photos/office-04-1000.jpg 1000w, /assets/img/photos/office-04.jpg 2000w" sizes="150vw" width="2000" height="1125" alt="A speaker addressing participants seated at tables with laptops in a meeting room" fetchpriority="high" decoding="async"></picture>
  </figure>
</section>`;
  // Four counts under the hero. The numbers come from the data, so they stay right as content changes.
  const proofItems = [['Founded in Kigali', '2007', false], ['Assignments', PROJECTS.length, true],
    ['Clients and partners', PARTNERS.length, true], ['Consultants', TEAM.length, true]];
  const proof = `<section class="proof" aria-label="REMO in numbers">
  <div class="wrap">
    <dl class="proof-list">${proofItems.map(([label, n, count]) => `<div><dt>${label}</dt><dd${count ? ` data-count="${n}"` : ''}>${n}</dd></div>`).join('')}</dl>
  </div>
</section>`;
  const main = [hero, proof, practices, clients, work, how, people,
    contactBand(b(), 'Have terms of reference? Send them to us and we will reply with questions or a proposal.')].join('\n\n');
  page({ file: 'index.html', path: '/', nav: 'home', main, preload: true,
    title: 'Evaluation and Research Consultancy, East Africa | REMO',
    desc: 'REMO runs baseline studies, evaluations, surveys and market research for governments, UN agencies, donors and NGOs in Rwanda, Uganda, Kenya and Burundi.',
    ld: [ORG, WEBSITE] });
}

// ---------------------------------------------------------------- About
function about() {
  const b = Bands();
  const hero = pageHero([HOME, ['About', '/about']], 'About REMO', 'Who we are, where we work and the people who lead our assignments.');
  const who = split(b(), 'who', 'Who we are', null, `<p class="statement">Research Moguls (REMO) is a research, evaluation and advisory firm based in Kigali, working in Rwanda, Uganda, Kenya and Burundi since 2007.</p>
      <dl class="fact-col fact-col--wide">
        <div><dt>Vision</dt><dd>Governments, development partners and businesses in East Africa make decisions on evidence they can trust.</dd></div>
        <div><dt>Mission</dt><dd>To design and carry out research, evaluation and advisory work that answers the questions our clients need answered, on time and in plain language.</dd></div>
      </dl>
      ${photo('office-03', 'REMO consultants working on laptops around a table', '100vw', 'photo photo--narrow')}`,
  photo('office-03', 'REMO consultants working on laptops around a table', '34vw', 'photo photo--side'));
  const labels = [['Uganda', 38.4, 37.6, ' map-label--in'], ['Kenya', 54.5, 46.9, ' map-label--in'],
    ['Rwanda<small>Head office, Kigali</small>', 25.3, 55.2, ' map-label--left map-label--up'], ['Burundi', 25.8, 60.4, ' map-label--left map-label--down'],
    ['Tanzania', 45.2, 70.2, ' map-label--ctx'], ['DR Congo', 16.2, 66.5, ' map-label--ctx'], ['South Sudan', 31.6, 25.1, ' map-label--ctx'],
    ['Ethiopia', 59.7, 22.2, ' map-label--ctx'], ['Somalia', 77.4, 34.8, ' map-label--ctx']];
  // Assignments per country, counted from projects.json. A country with none listed keeps the plain label.
  const inCountry = (c) => PROJECTS.filter((q) => q.country === c).length;
  const countLine = (c) => (inCountry(c) ? plural(inCountry(c), 'assignment') : 'Assignments');
  const whereRows = [['Rwanda', 'Head office in Kigali, ' + countLine('Rwanda').toLowerCase()], ['Uganda', countLine('Uganda')],
    ['Kenya', countLine('Kenya')], ['Burundi', countLine('Burundi')]].map(([c, d]) => `<div><dt>${c}</dt><dd>${d}</dd></div>`).join('');
  const lab = labels.map(([n, x, y, c]) => `<span class="map-label${c}" style="left:${x}%;top:${y}%" aria-hidden="true">${n}</span>`).join('');
  const where = `<section class="section ${b('forest')}" id="where" aria-labelledby="where-title">
  <div class="wrap split">
    <div class="split-head">
      <h2 class="sec-title" id="where-title">Where we work</h2>
      <p class="sec-lead">The head office is in Kimihurura, Kigali. REMO has carried out assignments in Rwanda, Uganda, Kenya and Burundi.</p>
      <dl class="fact-col fact-col--dark">${whereRows}</dl>
    </div>
    <figure class="where-map">
      ${regionMapSvg('where-map-t')}
      ${lab}
    </figure>
  </div>
</section>`;
  const others = TEAM.length - LEADERS.length;
  const support = TEAM.length > LEADERS.length ? ', supported by ' + numWord(others) + ' associate consultant' + (others !== 1 ? 's' : '') : '';
  const team = `<section class="section ${b()}" id="team" aria-labelledby="team-title">
  <div class="wrap">
    <div class="sec-head">
      <div><h2 class="sec-title" id="team-title">Leadership</h2><p class="sec-lead">REMO is led by ${LEAD_PHRASE}${support}.</p></div>
      <a class="link" href="/team">Meet the full team</a>
    </div>
    <ul class="people">${LEADERS.map((p) => personTile(p)).join('')}</ul>
  </div>
</section>`;
  const main = [hero, who, where, team, contactBand(b(), 'Discuss an assignment with the people who would lead it.', 'Discuss an assignment')].join('\n\n');
  page({ file: 'about.html', path: '/about', nav: 'about', main, og: '/assets/img/photos/office-03.jpg',
    title: 'About REMO | Research Consultancy in Kigali, Rwanda',
    desc: 'Research Moguls (REMO) is a research and evaluation consultancy based in Kigali since 2007, working in Rwanda, Uganda, Kenya and Burundi. Team and offices.',
    ld: [breadcrumbLd([HOME, ['About', '/about']])] });
}

// ---------------------------------------------------------------- Team
function team() {
  const b = Bands();
  const hero = pageHero([HOME, ['Team', '/team']], 'Our team',
    'The partners, directors and associate consultants who lead and carry out REMO’s assignments. Select a person to see their profile.');
  const groups = new Map();
  for (const p of TEAM) {
    if (!groups.has(p.group)) groups.set(p.group, []);
    groups.get(p.group).push(p);
  }
  const secs = [...groups].map(([g, ps]) => {
    const sid = g === 'Leadership' ? 'leadership' : 'associates';
    const small = g === 'Leadership' ? '' : ' people--small';
    return `<section class="section ${b()}" id="${sid}" aria-labelledby="${sid}-title">
  <div class="wrap">
    <div class="sec-head"><div><h2 class="sec-title" id="${sid}-title">${g}</h2></div></div>
    <ul class="people${small}">${ps.map((p) => personTile(p)).join('')}</ul>
  </div>
</section>`;
  });
  const main = [hero, ...secs, contactBand(b(), 'Discuss an assignment with the people who would lead it.', 'Discuss an assignment')].join('\n\n');
  page({ file: 'team.html', path: '/team', nav: 'team', main, og: '/assets/img/photos/office-02.jpg',
    title: 'Our team | Research Moguls (REMO), Kigali',
    desc: 'Meet the managing partners, director, senior associate and associate consultants who lead and carry out research and evaluation assignments at REMO.',
    ld: [breadcrumbLd([HOME, ['Team', '/team']])] });
}

// ---------------------------------------------------------------- Services
const DETAIL = {
  'monitoring-evaluation': {
    intro: 'We design and run studies that show whether a programme is reaching the people it targets and achieving what it set out to do, from the needs assessment before it starts to the evaluation after it closes.',
    questions: ['What is the situation before the programme starts, and how will we measure change?', 'Is the programme on track, and where is delivery falling short?',
      'Did the programme achieve its intended results, and for whom?', 'What should the next phase do differently?'],
    methodsTitle: 'Methods',
    methods: ['Needs assessments', 'Monitoring and evaluation frameworks and indicators', 'Baseline, midline and endline studies', 'Routine programme monitoring',
      'Performance assessments', 'Endline and impact evaluations'],
    tools: 'Data collection and analysis in KoboToolbox, ODK, Stata and SPSS.',
    feature: ['Baselines, midlines and endlines', 'A baseline records where a programme’s indicators stand before it starts. A midline checks progress part of the way through, and an endline measures the change by the end. We design the three as one series, with the same indicators, comparable samples and the same questions, so that the rounds can be compared with each other.'],
    cta: ['Planning a baseline, a midline or an evaluation?', 'Discuss an evaluation'],
    meta: ['Monitoring and Evaluation Services | REMO', 'Baseline, midline and endline studies, evaluations and monitoring frameworks by REMO for programmes in Rwanda, Uganda, Kenya and Burundi.'] },
  'market-research': {
    intro: 'We study customers and markets with qualitative and quantitative research, and turn the results into recommendations a business or programme can act on.',
    questions: ['Who are our customers, and what do they need from us?', 'How large is the market, and who else serves it?', 'Why are people not taking up a product or service?'],
    methodsTitle: 'Methods',
    methods: ['Qualitative research', 'Quantitative research and surveys', 'Customer and market analysis', 'Recommendations for strategy'],
    cta: ['Planning a market study?', 'Discuss a market study'],
    meta: ['Market Research Services | REMO', 'Qualitative and quantitative market research by REMO: customer surveys, market sizing and analysis for businesses and programmes in East Africa.'] },
  'project-planning-management': {
    intro: 'We help organisations design programmes that can be delivered and measured, and set up the plans they need to manage them.',
    questions: ['How will our activities lead to the change we want, and what has to hold true along the way?', 'Which indicators and targets should we report against?',
      'How do we turn the design into a workplan and budget the team can follow?'],
    methodsTitle: 'Methods',
    methods: ['Theory of change', 'Results frameworks and logframes', 'Indicators, baselines and targets', 'Workplans and implementation plans', 'Programme and portfolio management support'],
    cta: ['Designing a new programme or a new phase?', 'Discuss a programme design'],
    meta: ['Programme Design and Management Services | REMO', 'Theories of change, results frameworks, indicators and workplans by REMO for new and redesigned development programmes in East Africa.'] },
  'consultancy-advisory': {
    intro: 'We advise institutions and programmes on procurement, financial management, strategy, human resources and capacity building.',
    questions: ['Are our procurement and financial procedures fit for the funds we manage?', 'What should our strategy for the next five years contain, and how will we track it?',
      'Which skills does the team need, and how do we build them?'],
    methodsTitle: 'Areas of advice',
    methods: ['Procurement', 'Financial management', 'Strategy', 'Human resources', 'Capacity building'],
    cta: ['Reviewing your systems or preparing a strategy?', 'Discuss an advisory assignment'],
    meta: ['Consultancy and Advisory Services | REMO', 'Advice from REMO on procurement, financial management, strategy, human resources and capacity building for institutions and programmes.'] },
};

function services() {
  let b = Bands();
  const hero = pageHero([HOME, ['Services', '/services']], 'Services',
    'Four practices: monitoring and evaluation, market research, programme design and management, and consultancy and advisory.');
  const cards = PRACTICES.map((p) => `<li><a class="svc-card" href="/services/${p.slug}"><span class="svc-icon">${sym(p.icon)}</span>` +
    `<h3>${p.title}</h3><p>${p.index}</p><p class="svc-typical">${p.typical}</p><span class="svc-more">Read more ${arrow()}</span></a></li>`).join('');
  const reg = `<section class="section ${b()}" id="practices" aria-labelledby="practices-title">
  <div class="wrap">
    <div class="sec-head"><div><h2 class="sec-title" id="practices-title">Our practices</h2><p class="sec-lead">Each practice page sets out the questions clients bring, the methods we use and assignments you can read.</p></div></div>
    <ul class="svc-cards">${cards}</ul>
    ${photo('office-02', 'A presenter at a screen speaking to participants working on laptops in a meeting room', '(max-width: 1280px) 100vw, 1240px', 'photo photo--wide')}
  </div>
</section>`;
  const main = [hero, reg, contactBand(b(), 'If the brief does not fit one practice neatly, send it anyway and we will reply with how we would approach it.', 'Discuss an assignment', '/contact?service=not-sure')].join('\n\n');
  page({ file: 'services.html', path: '/services', nav: 'services', main, og: '/assets/img/photos/office-02.jpg',
    title: 'Evaluation, Research and Advisory Services | REMO',
    desc: 'Monitoring and evaluation, market research, programme design and advisory work by REMO: the questions clients bring, the methods we use and assignments.',
    ld: [breadcrumbLd([HOME, ['Services', '/services']])] });
  for (const pr of PRACTICES) {
    const d = DETAIL[pr.slug];
    b = Bands();
    const crumbs = [HOME, ['Services', '/services'], [pr.title, `/services/${pr.slug}`]];
    const parts = [pageHero(crumbs, pr.title, d.intro)];
    parts.push(split(b(), 'questions', 'Questions clients bring', null,
      '<ul class="q-list">' + d.questions.map((q) => `<li>${q}</li>`).join('') + '</ul>'));
    const tools = d.tools ? `<p class="tools-line">${d.tools}</p>` : '';
    parts.push(split(b(), 'methods', d.methodsTitle, null,
      '<ul class="plain-list">' + d.methods.map((m) => `<li>${m}</li>`).join('') + '</ul>' + tools));
    if (d.feature) parts.push(split(b(), 'baselines', d.feature[0], null, `<p class="statement statement--sm">${d.feature[1]}</p>`));
    const all = PROJECTS.filter((q) => q.practice === pr.slug);
    const cases = all.slice(0, 2);
    const more = all.length > cases.length
      ? `<a class="btn btn--ghost-light" href="/projects?service=${slugify(pr.title)}#all">All ${all.length} assignments</a>`
      : '<a class="btn btn--ghost-light" href="/projects">All projects</a>';
    if (cases.length) {
      const tiles = cases.map((q) => caseTile(q)).join('');
      const n = cases.length;
      parts.push(`<section class="section ${b('forest')}" id="work" aria-labelledby="work-title">
  <div class="wrap">
    <div class="sec-head"><div><h2 class="sec-title" id="work-title">${n === 1 ? 'Assignment' : 'Assignments'}</h2></div>${more}</div>
    <div class="case-row${n === 1 ? ' case-row--one' : ''}">${tiles}</div>
  </div>
</section>`);
    }
    parts.push(contactBand(b(), d.cta[0], d.cta[1], `/contact?service=${pr.slug}`));
    const [t, desc] = d.meta;
    page({ file: `services/${pr.slug}.html`, path: `/services/${pr.slug}`, nav: 'services', main: parts.join('\n\n'),
      og: '/assets/img/photos/office-03.jpg', title: t, desc, ld: [breadcrumbLd(crumbs),
        { '@context': 'https://schema.org', '@type': 'Service', name: pr.title, description: d.intro,
          provider: { '@id': ORG_ID }, areaServed: ['Rwanda', 'Uganda', 'Kenya', 'Burundi'], url: DOMAIN + `/services/${pr.slug}` }] });
  }
}

// ---------------------------------------------------------------- Projects
// The case page's title and description: the admin portal's values, or a default from the project.
function caseMeta(p) {
  let t = strip(p.seoTitle || '');
  if (!t) {
    t = cap(p.short) + ' | REMO';
    if (len(t) >= 60) t = beforeLastSpace(cut(p.short, 0, 50)) + ' | REMO';
  }
  let d = strip(p.seoDescription || '');
  if (!d) {
    const where = p.country ? ` in ${p.country}` : '';
    const who = p.client ? ` for ${p.client}` : '';
    d = `${p.type} by REMO${who}${where}: ${p.title}. Case page with the type of assignment, the client and related work.`;
    if (len(d) > 160) d = beforeLastSpace(cut(d, 0, 157)) + '...';
  }
  return [t, d];
}

const practiceTitle = (p) => PR_BY_SLUG[p.practice].title;
// "TradeMark Africa · Rwanda · 2025 to 2028": the fields a project has, with no separator left over.
// Country and year never break inside, and a separator stays with the item before it.
const rowMeta = (p) => [p.client, p.country, p.year].map((x) => strip(x || '')).filter(Boolean)
  .map((x, i) => (i ? e(x).replaceAll(' ', '&nbsp;') : e(x))).join('&nbsp;<span class="sep" aria-hidden="true">·</span> ');

function projects() {
  let b = Bands();
  const hero = pageHero([HOME, ['Projects', '/projects']], 'Projects',
    'Assignments REMO has carried out for its clients, each with a case page that sets out the work.');
  const feat = featuredProjects();
  const featured = `<section class="section ${b()}" id="featured" aria-labelledby="featured-title">
  <div class="wrap">
    <div class="sec-head"><div><h2 class="sec-title" id="featured-title">Featured assignments</h2></div></div>
    ${mosaic(feat)}
  </div>
</section>`;
  // filters: only dimensions with values
  const dims = [['service', 'Service', practiceTitle], ['country', 'Country', (p) => p.country]];
  const groups = [];
  for (const [key, label, fn] of dims) {
    const vals = new Map();
    for (const p of PROJECTS) {
      const v = fn(p);
      if (v) vals.set(v, (vals.get(v) || 0) + 1);
    }
    if (vals.size < 2) continue;
    const btns = '<button type="button" data-value="" aria-pressed="true">All</button>' + [...vals].sort((x, y) => byCodePoint(x[0], y[0])).map(([v, n]) =>
      `<button type="button" data-value="${slugify(v)}" aria-pressed="false">${e(v)} <span class="n">${n}</span></button>`).join('');
    groups.push(`<div class="filter-group" role="group" aria-labelledby="f-${key}" data-filter="${key}"><span class="filter-label" id="f-${key}">${label}</span>${btns}</div>`);
  }
  const cards = PROJECTS.map((p) =>
    `<li class="case-cell" data-service="${slugify(practiceTitle(p))}" data-country="${slugify(p.country || '')}">${caseTile(p)}</li>`).join('');
  const reg = `<section class="section ${b()}" id="all" aria-labelledby="all-title">
  <div class="wrap">
    <div class="sec-head"><div><h2 class="sec-title" id="all-title">All assignments</h2></div></div>
    <div class="filters filters--sheet" data-filters="#assignments" hidden>
      <button class="btn btn--line filter-toggle" type="button" aria-haspopup="dialog" aria-controls="filter-sheet">Filter <span class="filter-count" hidden></span></button>
      <dialog class="filter-sheet" id="filter-sheet" aria-labelledby="filter-sheet-title" open>
        <div class="sheet-head"><h3 class="sheet-title" id="filter-sheet-title">Filter assignments</h3><button class="dlg-close" type="button" data-close><svg width="16" height="16" aria-hidden="true"><use href="#close"/></svg><span class="vh">Close filters</span></button></div>
        <div class="sheet-body">${groups.join('')}</div>
        <div class="sheet-foot"><button class="btn btn--lime sheet-apply" type="button" data-apply>Apply</button></div>
      </dialog>
      <p class="filter-status" role="status" aria-live="polite"></p>
    </div>
    <div id="assignments"><ul class="case-grid" id="assignment-list">${cards}</ul></div>
  </div>
</section>`;
  const main = [hero, featured, reg, contactBand(b(), 'Planning a similar study? Send us your terms of reference and the deadline.', 'Send terms of reference')].join('\n\n');
  page({ file: 'projects.html', path: '/projects', nav: 'projects', main,
    title: 'Projects: Baselines, Strategies and Analysis | REMO',
    desc: 'Assignments carried out by REMO, the research and evaluation firm in Kigali, with a case page for each that sets out the client, the type of work and the place.',
    ld: [breadcrumbLd([HOME, ['Projects', '/projects']])] });
  const CTA = { 'Baseline study': 'Planning a baseline study? Send us the terms of reference and the deadline.',
    'Strategy development': 'Developing a sector strategy? Tell us what it must cover and when it is due.',
    'Development planning': 'Preparing a long-term development plan? Tell us about the process and the timeline.',
    'Financial and economic analysis': 'Commissioning an economic analysis of a project? Send us the scope and the deadline.' };
  for (const p of PROJECTS) {
    b = Bands();
    const pr = PR_BY_SLUG[p.practice];
    const crumbs = [HOME, ['Projects', '/projects'], [cap(p.short), `/projects/${p.slug}`]];
    const lead = e([p.type, p.country].filter(Boolean).join(', '));
    const hero = pageHero(crumbs.map(([n, u]) => [e(n), u]), e(p.title), lead);
    const facts = [['Type of work', e(p.type)], ['Service', `<a href="/services/${pr.slug}">${pr.title}</a>`],
      ...CASE_FACTS.filter(([k]) => p[k]).map(([k, label]) => [label, e(p[k])])];
    const dl = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    const mp = p.map ? `<figure class="map-card">${mapImg(p.map, 'Map of ' + e(p.country) + ' highlighted')}<figcaption>${e(p.country)}</figcaption></figure>` : '';
    const secs = CASE_SECTIONS.filter(([k]) => p[k]).map(([k, label]) =>
      `<section class="case-section" aria-labelledby="c-${k}"><h2 id="c-${k}">${label}</h2>${paragraphs(p[k])}</section>`).join('');
    let others = PROJECTS.filter((q) => q !== p);
    others = [...others.filter((q) => q.practice === p.practice), ...others.filter((q) => q.practice !== p.practice)].slice(0, 4);
    const rel = register(others.map((q) => [`/projects/${q.slug}`, `<span class="kind">${e(q.type)}</span><h3>${e(q.title)}</h3>`,
      rowMeta(q), null, '']));
    const img = caseImage(p.slug);
    const body = `<section class="section ${b()}" aria-label="Assignment details">${img ? `
  <div class="wrap case-image">${img}</div>` : ''}
  <div class="wrap split">
    <aside class="split-head case-aside" aria-label="Facts">
      <dl class="fact-col">${dl}</dl>
      ${mp}
    </aside>
    <div class="split-body">
      ${secs}
      <section class="case-related" aria-labelledby="rel-title"><h2 id="rel-title" class="h3">Related assignments</h2>${rel}<p class="case-all"><a class="link" href="/projects?service=${slugify(pr.title)}#all">All ${PROJECTS.filter((q) => q.practice === p.practice).length} ${pr.title.toLowerCase()} assignments</a></p></section>
    </div>
  </div>
</section>`;
    const [t, desc] = caseMeta(p);
    page({ file: `projects/${p.slug}.html`, path: `/projects/${p.slug}`, nav: 'projects', title: t, desc,
      ...(img ? { og: `/assets/img/projects/${p.slug}.jpg` } : {}),
      main: [hero, body, contactBand(b(), e(CTA[p.type] ?? 'Planning similar work? Send us the terms of reference and the deadline.'), 'Send terms of reference', `/contact?service=${pr.slug}`)].join('\n\n'),
      ld: [breadcrumbLd(crumbs)] });
  }
}

// ---------------------------------------------------------------- Partners
function partners() {
  const b = Bands();
  const hero = pageHero([HOME, ['Clients and partners', '/partners']], 'Clients and partners',
    'Organisations REMO has carried out work for, and the firms we have worked with in consortia or as a subcontractor.');
  const cats = new Map();
  for (const p of PARTNERS) {
    if (!cats.has(p.category)) cats.set(p.category, []);
    cats.get(p.category).push(p);
  }
  const live = PARTNERS.some(partnerLive);
  const tabs = `<button type="button" data-value="" aria-pressed="true">All <span class="n">${PARTNERS.length}</span></button>` + [...cats].map(([c, ps]) =>
    `<button type="button" data-value="${slugify(c)}" aria-pressed="false">${c} <span class="n">${ps.length}</span></button>`).join('');
  const blocks = [...cats].map(([c, ps]) => {
    const grp = ps[0].group;
    const note = grp !== 'Clients' ? `<p class="cat-note">${grp}</p>` : '';
    return `<section class="partner-cat" data-category="${slugify(c)}" aria-labelledby="cat-${slugify(c)}">
      <div class="cat-head"><h2 class="h3" id="cat-${slugify(c)}">${c}</h2>${note}</div>
      <ul class="logo-grid">${ps.map(logoTile).join('')}</ul>
    </section>`;
  });
  const lead = 'Select an organisation to see the work we did together.';
  const sec = `<section class="section ${b()}" id="organisations" aria-labelledby="org-title">
  <div class="wrap">
    <h2 class="vh" id="org-title">Organisations</h2>
    <p class="sec-lead sec-lead--gap" data-live-note${live ? '' : ' hidden'}>${lead}</p>
    <div class="filters filters--tabs" data-filters="#partner-cats" hidden><div class="filter-group" role="group" aria-label="Filter by category" data-filter="category">${tabs}</div><p class="filter-status" role="status" aria-live="polite"></p></div>
    <div id="partner-cats" class="partner-cats">
    ${blocks.join('')}
    </div>
  </div>
</section>`;
  const main = [hero, sec, contactBand(b(), 'Bidding for work in East Africa? REMO joins consortia as a research and evaluation partner.', 'Discuss a partnership', '/contact?service=not-sure')].join('\n\n');
  page({ file: 'partners.html', path: '/partners', nav: 'partners', main,
    title: 'Clients and Partners | REMO',
    desc: 'Organisations REMO has worked with: UN agencies, bilateral donors, government institutions in Rwanda, research firms, foundations and civil society groups.',
    ld: [breadcrumbLd([HOME, ['Clients and partners', '/partners']])] });
}

// ---------------------------------------------------------------- Contact, privacy, 404
// The contact and privacy sources were written with the original email and phone: swap in site.json's.
const siteDetails = (src) => src.replaceAll('mailto:info@researchmogulsea.com', 'mailto:' + EMAIL).replaceAll('info@researchmogulsea.com', EMAIL)
  .replaceAll('tel:+250781199611', PHONE_HREF).replaceAll('+250&nbsp;781&nbsp;199&nbsp;611', PHONE);

// Where the Kigali marker sits on map-rwanda-kigali.svg, as percentages of the map, for the pulse ring.
const KIGALI = (() => {
  const svg = read(join(ROOT, 'assets/img/maps/map-rwanda-kigali.svg'));
  const [w, h] = MAP_SIZE['rwanda-kigali'];
  const m = svg.match(/<circle cx="([\d.]+)" cy="([\d.]+)"/);
  return m ? [fixed2(m[1] / w * 100), fixed2(m[2] / h * 100)] : [50, 50];
})();

function contact() {
  const old = siteDetails(read(join(HERE, 'src/contact-src.html')));
  let form = old.match(/<form class="form"[\s\S]*?<\/form>\s*<div class="form-result form-result--ok"[\s\S]*?<\/div>\s*<div class="form-result form-result--fail"[\s\S]*?<\/div>/)[0];
  form = form.replaceAll('class="btn btn--primary"', 'class="btn btn--lime"').replaceAll('class="btn btn--outline"', 'class="btn btn--line"');
  form = form.replaceAll('<span class="btn-icon"><svg aria-hidden="true"><use href="#i-arrow"/></svg></span>', arrow());
  form = form.replace(/<h4>([^\n]*?)<\/h4>/g, (m, x) => `<h3>${x}</h3>`);
  // The form posts with fetch to FORM_ENDPOINT, set at the top of assets/js/main.js. It no longer
  // opens the visitor's email app, which dropped the attachment and did nothing for webmail users.
  form = form.replace(/ action="mailto:[^"]*" method="post" enctype="text\/plain" data-endpoint=""/, ' method="post" enctype="multipart/form-data"');
  form = form.replace('<span class="field-error" id="f-tor-error"></span>',
    '<span class="file-chosen" id="f-tor-chosen" aria-live="polite" hidden></span><span class="field-error" id="f-tor-error"></span>');
  form = form.replace(/<h3>Thank you\. Your request has reached our team\.<\/h3>\s*<p>We will reply to the email address you gave\.<\/p>/,
    '<svg class="ok-mark" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" pathLength="1"/><path d="M13.5 22.5l6 6 11-12" pathLength="1"/></svg>' +
    '<h3>Thanks, we have your request.</h3>\n          <p>We usually reply within two working days.</p>');
  if (!form.includes('ok-mark') || form.includes('mailto:' + EMAIL + '" method') || !form.includes('f-tor-chosen')) throw new Error('contact form source changed');
  const b = Bands();
  const hero = pageHero([HOME, ['Contact', '/contact']], 'Contact', 'Send us the terms of reference or a short description of the assignment, and we will reply by email.');
  const body = `<section class="section ${b()}" id="consultation" aria-label="Enquiry form and office details">
  <div class="wrap contact-grid">
    <div class="form-card" data-consult>
      <h2 class="h3" id="form-title">Tell us about the assignment</h2>
      <p class="form-intro">Include the objectives, the location, the timeline and, if you have them, the terms of reference. Fields are required unless marked optional.</p>
      <noscript><p class="no-js-note">This form needs JavaScript to send. Email your request and the terms of reference to <a href="mailto:${EMAIL}">${EMAIL}</a> instead.</p></noscript>
      ${form}
    </div>
    <aside class="office" id="office" aria-labelledby="office-title">
      <h2 class="h3" id="office-title">Office</h2>
      <dl class="fact-col">
        <div><dt>Email</dt><dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd></div>
        <div><dt>Phone</dt><dd><a href="${PHONE_HREF}">${PHONE}</a></dd></div>
        <div><dt>Address</dt><dd>${ADDRESS_LINES.join('<br>')}</dd></div>
      </dl>
      <a class="link" href="${MAPS_LINK}" target="_blank" rel="noopener">Get directions <span class="vh">(opens Google Maps in a new tab)</span></a>
      <figure class="map-card"><span class="map-frame">${mapImg('rwanda-kigali', 'Map of Rwanda with Kigali marked')}<span class="map-pulse" style="left:${KIGALI[0]}%;top:${KIGALI[1]}%" aria-hidden="true"></span></span><figcaption>Head office, Kigali</figcaption></figure>
    </aside>
  </div>
</section>`;
  page({ file: 'contact.html', path: '/contact', nav: 'contact', main: hero + '\n\n' + body,
    title: 'Contact REMO | Discuss a Research Assignment',
    desc: 'Send REMO your terms of reference or a short brief for an evaluation, survey or market study. Office in Kimihurura, Kigali. Email and phone details here.',
    ld: [breadcrumbLd([HOME, ['Contact', '/contact']])] });
}

function privacy() {
  const old = siteDetails(read(join(HERE, 'src/privacy-src.html')));
  const prose = strip(old.match(/<div class="prose[^"]*">([\s\S]*?)<\/div>/)[1]);
  const b = Bands();
  const hero = pageHero([HOME, ['Privacy notice', '/privacy']], 'Privacy notice', 'How we handle the details you send us through this website.');
  const body = `<div class="section ${b()}"><div class="wrap"><div class="prose">\n${prose}\n</div></div></div>`;
  page({ file: 'privacy.html', path: '/privacy', nav: null, main: hero + '\n\n' + body,
    title: 'Privacy Notice | REMO',
    desc: 'How REMO uses the details you send through the consultation form on this website, who can see them, how long we keep them and how to ask us to delete them.',
    ld: [breadcrumbLd([HOME, ['Privacy notice', '/privacy']])] });
}

function notFound() {
  const main = `<section class="section section--forest on-dark nf" aria-labelledby="page-title">
  <div class="wrap split">
    <div class="split-head">
      <h1 class="sec-title" id="page-title">Page not found</h1>
      <p class="sec-lead">The page you asked for is not on this site. It may have moved when the site was rebuilt.</p>
      <ul class="nf-links">
        <li><a class="btn btn--lime" href="/">Home ${arrow()}</a></li>
        <li><a class="btn btn--ghost-light" href="/projects">Projects</a></li>
        <li><a class="btn btn--ghost-light" href="/contact">Contact</a></li>
      </ul>
    </div>
    <figure class="where-map"><img src="/assets/img/maps/east-africa.svg" width="640" height="560" alt="" decoding="async"></figure>
  </div>
</section>`;
  page({ file: '404.html', path: '/404', nav: null, main, canonical: false,
    title: 'Page not found | REMO',
    desc: 'The page you asked for is not on the REMO website. Go to the home page, the list of projects or the contact page to find what you were looking for.' });
}

function sitemap(teamIds) {
  const urls = ['/', '/about', '/team', '/services', ...PRACTICES.map((p) => `/services/${p.slug}`), '/projects',
    ...[...PROJECTS].sort((x, y) => byCodePoint(x.slug, y.slug)).map((p) => `/projects/${p.slug}`), '/partners', '/contact', '/privacy',
    ...teamIds.map((i) => `/team/${i}`)];
  const body = urls.map((u) => `  <url><loc>${DOMAIN}${u}</loc></url>\n`).join('');
  writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}</urlset>\n`);
}

// ================================================================ run
const only = new Set(process.argv.slice(2));
for (const fn of [home, about, team, services, projects, partners, contact, privacy, notFound]) fn();
// Search titles and descriptions outside the usual lengths are reported, not fatal:
// the admin portal can produce them, and the page is still fine to publish.
for (const p of PAGES) for (const x of checkMeta(p)) console.log('note: length', `${p.file}: ${x}`);
// Remove case pages for projects that are no longer in projects.json.
const keep = new Set(PROJECTS.map((q) => `${q.slug}.html`));
if (existsSync(join(ROOT, 'projects'))) {
  for (const f of readdirSync(join(ROOT, 'projects'))) {
    if (f.endsWith('.html') && !keep.has(f)) {
      unlinkSync(join(ROOT, 'projects', f));
      console.log('removed', `projects/${f}`);
    }
  }
}
for (const p of PAGES) if (!only.size || only.has(p.file)) build(p);
sitemap(TEAM.map((p) => p.id));
console.log('built', PAGES.length);
// build.json tells the admin portal which content the live pages were built from.
const blob = Buffer.concat(['team', 'partners', 'projects', 'site'].flatMap((n, i) => [...(i ? [Buffer.from('\n')] : []), readFileSync(join(ROOT, `assets/data/${n}.json`))]));
writeFileSync(join(ROOT, 'assets/data/build.json'), `{"content": "${createHash('sha256').update(blob).digest('hex')}"}\n`);
for (const tool of ['tools/build-team.mjs', 'tools/stamp-assets.mjs']) {
  execFileSync(process.execPath, [join(ROOT, tool)], { cwd: ROOT, stdio: 'inherit' });
}
