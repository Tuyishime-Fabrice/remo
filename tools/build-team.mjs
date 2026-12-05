// Builds /team/<id>.html for every person in assets/data/team.json, and lists them in sitemap.xml.
// The page shell (head, header, footer, dialogs) is taken from about.html, so the team pages
// always match the rest of the site. The content follows the same rules as the profile drawer
// in assets/js/main.js: only name and role until the person has consented (consentToPublish),
// and no empty section is ever shown.
//
// Run from the repository root after any change to team.json or about.html:
//   node tools/build-team.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const DOMAIN = 'https://remo.rw';
const { team } = JSON.parse(read('assets/data/team.json'));
const about = read('about.html');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const initials = (n) => { const w = n.trim().split(/\s+/); return (w[0][0] + w[w.length - 1][0]).toUpperCase(); };
const has = (v) => (Array.isArray(v) ? v.length > 0 : Boolean(v));

// Split about.html into the parts every page shares.
const mainStart = about.indexOf('<main id="main">');
const mainEnd = about.indexOf('</main>') + '</main>'.length;
if (mainStart < 0 || mainEnd < 7) throw new Error('about.html has no <main id="main">');
const before = about.slice(0, mainStart);
const after = about.slice(mainEnd);
const ctaBand = (about.match(/<section class="section section--cta[\s\S]*?<\/section>/) || [])[0];
if (!ctaBand) throw new Error('about.html has no call to action band');
const heroMap = (about.match(/<img class="page-hero-map"[^>]*>/) || [''])[0];
const arrowNe = '<svg aria-hidden="true"><use href="#i-arrow-ne"/></svg>';

function portrait(p, cls) {
  if (p.consentToPublish && p.portrait) return `<span class="${cls}"><img src="${esc(p.portrait)}" width="400" height="500" alt="" loading="lazy" decoding="async"></span>`;
  return `<span class="${cls}"><span class="mono" aria-hidden="true">${initials(p.name)}</span></span>`;
}

function tile(p) {
  return `<li><a class="person" href="/team/${p.id}" data-person="${p.id}" aria-haspopup="dialog">${portrait(p, 'portrait')}<div class="person-text"><h3>${esc(p.name)}</h3><p>${esc(p.role)}</p></div><span class="person-go">${arrowNe}</span></a></li>`;
}

function profileSections(p) {
  if (!p.consentToPublish) return '';
  const out = [];
  if (has(p.bio)) out.push(`<section class="pf-section" aria-labelledby="s-bio"><h2 class="h3" id="s-bio">Biography</h2><p>${esc(p.bio)}</p></section>`);
  const tags = [...(p.expertise || []), ...(p.methods || []), ...(p.sectors || [])].slice(0, 8);
  if (tags.length) out.push(`<section class="pf-section" aria-labelledby="s-exp"><h2 class="h3" id="s-exp">Expertise</h2><ul class="tags">${tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`);
  const work = (p.selectedAssignments || []).slice(0, 5);
  if (work.length) {
    out.push(`<section class="pf-section" aria-labelledby="s-work"><h2 class="h3" id="s-work">Selected assignments</h2><ul class="work-list">${work.map((a) => {
      const meta = [a.role, a.year].filter(Boolean).map(esc).join(', ');
      const link = a.caseUrl ? `<a class="link" href="${esc(a.caseUrl)}">Case page</a>` : '';
      return `<li><div><strong>${esc(a.title)}</strong>${meta ? `<div class="meta">${meta}</div>` : ''}</div>${link}</li>`;
    }).join('')}</ul></section>`);
  }
  if (has(p.education)) out.push(`<section class="pf-section" aria-labelledby="s-edu"><h2 class="h3" id="s-edu">Education</h2><ul class="plain-list">${p.education.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`);
  const actions = [];
  if (p.linkedin) actions.push(`<a class="btn btn--line" href="${esc(p.linkedin)}" rel="noopener">LinkedIn</a>`);
  if (p.cv) actions.push(`<a class="btn btn--line" href="${esc(p.cv)}">Download CV</a>`);
  if (actions.length) out.push(`<div class="pf-actions">${actions.join('')}</div>`);
  return out.join('\n      ');
}

function page(p) {
  const facts = [['Role', esc(p.role)], ['Team', esc(p.group)]];
  if (p.consentToPublish) {
    if (has(p.location)) facts.push(['Location', esc(p.location)]);
    if (has(p.languages)) facts.push(['Languages', p.languages.map(esc).join(', ')]);
  }
  const colleagues = team.filter((q) => q.group === p.group && q.id !== p.id);
  const sections = profileSections(p);
  const lead = esc(p.role) + (p.consentToPublish && p.location ? `, ${esc(p.location)}` : '');
  const main = `
<section class="page-hero is-dark" aria-labelledby="page-title">
  <div class="page-hero-frame">
    ${heroMap}
    <div class="container page-hero-inner">
      <div>
        <nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/about">About us</a></li><li><a href="/about#team">Our team</a></li><li><span aria-current="page">${esc(p.name)}</span></li></ol></nav>
        <h1 id="page-title">${esc(p.name)}</h1>
        <p class="lead">${lead}</p>
      </div>
    </div>
  </div>
</section>

<section class="section" aria-label="Profile">
  <div class="container profile-grid">
    <aside class="profile-aside" aria-label="Facts">
      ${portrait(p, 'pf-portrait')}
      <dl class="fact-col">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    </aside>
    <div class="profile-body">
      ${sections}
      ${colleagues.length ? `<section class="pf-section" aria-labelledby="s-team"><h2 class="h3" id="s-team">Also in ${p.group === 'Leadership' ? 'the leadership team' : esc(p.group.toLowerCase())}</h2><ul class="associates associates--small">${colleagues.map(tile).join('')}</ul></section>` : ''}
    </div>
  </div>
</section>

${ctaBand.replace(/<h2 id="cta-title">[\s\S]*?<\/h2>/, `<h2 id="cta-title">Discuss an assignment with ${esc(p.name.split(' ')[0])} and the REMO team.</h2>`).replace(/(<\/h2>)<p>[\s\S]*?<\/p>/, `$1<p>Send the terms of reference or a short brief, and say in your message that you would like to work with ${esc(p.name)}.</p>`)}
`;
  const title = `${p.name}, ${p.role} | REMO`;
  const desc = `${p.name} is ${/^[AEIOU]/.test(p.role) ? 'an' : 'a'} ${p.role.toLowerCase()} at Research Moguls (REMO), a research and evaluation firm based in Kigali, Rwanda.`;
  const url = `${DOMAIN}/team/${p.id}`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['About', '/about'], ['Team', '/about#team'], [p.name, `/team/${p.id}`]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: DOMAIN + u })) },
    { '@context': 'https://schema.org', '@type': 'Person', name: p.name, jobTitle: p.role, url, worksFor: { '@id': `${DOMAIN}/#organization` } },
  ].map((o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 1)}\n</script>`).join('\n');

  let head = before
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`)
    .replace(/<meta property="og:type" content="[^"]*">/, '<meta property="og:type" content="profile">')
    .replace(/(<script type="application\/ld\+json">[\s\S]*?<\/script>\n?)+/, ld + '\n')
    .replace(/<a href="\/about" aria-current="page">/g, '<a href="/about">')
    .replace(/<a href="\/about#team">Our team/g, '<a href="/about#team" aria-current="page">Our team');
  if (title.length >= 60) console.warn(`title is ${title.length} characters: ${title}`);
  if (desc.length > 160) console.warn(`description is ${desc.length} characters: ${desc}`);
  return head + '<main id="main">' + main + '</main>' + after;
}

mkdirSync(new URL('team/', root), { recursive: true });
const keep = new Set(team.map((p) => `${p.id}.html`));
for (const f of readdirSync(new URL('team/', root))) if (f.endsWith('.html') && !keep.has(f)) unlinkSync(new URL(`team/${f}`, root));
for (const p of team) writeFileSync(new URL(`team/${p.id}.html`, root), page(p));

// sitemap.xml: replace the team entries, keep everything else
const sm = read('sitemap.xml').split('\n').filter((l) => !l.includes(`${DOMAIN}/team/`));
const end = sm.findIndex((l) => l.startsWith('</urlset>'));
sm.splice(end, 0, ...team.map((p) => `  <url><loc>${DOMAIN}/team/${p.id}</loc></url>`));
writeFileSync(new URL('sitemap.xml', root), sm.join('\n'));
console.log(`built ${team.length} team pages`);
