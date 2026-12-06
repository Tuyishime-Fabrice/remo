// Checks and tidies what the admin portal sends before it is saved. Anything that does not fit is refused
// with a message the editor can act on; small things (spaces, dashes) are tidied without asking.

export const GROUPS = ['Leadership', 'Associate consultants'];
export const SERVICES = ['monitoring-evaluation', 'market-research', 'project-planning-management', 'consultancy-advisory'];
// Partner categories and the group each belongs to (the group is shown under the category on /partners).
export const CATEGORIES = {
  'United Nations agencies': 'Clients',
  'Donors and development agencies': 'Clients',
  'Government and public bodies in Rwanda': 'Clients',
  'Regional and international programmes': 'Clients',
  'International NGOs and foundations': 'Clients',
  'Other Rwandan organisations': 'Clients',
  'Private sector': 'Clients',
  'Research and consulting firms': 'Consortium and subcontracting partners',
};

export class Invalid extends Error {}
const fail = (msg) => { throw new Invalid(msg); };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// House style: no en or em dashes. A dash between numbers becomes "to", any other becomes a comma.
function tidy(s) {
  return String(s)
    .replace(/\r\n?/g, '\n')
    .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2')
    .replace(/\s+[–—]\s+/g, ', ')
    .replace(/[–—]/g, ', ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function text(v, label, { max = 200, required = false, multiline = false } = {}) {
  if (v === null || v === undefined) v = '';
  if (typeof v !== 'string' && typeof v !== 'number') fail(`${label} must be text.`);
  let s = tidy(v);
  if (!multiline) s = s.replace(/\n+/g, ' ');
  if (required && !s) fail(`${label} is required.`);
  if (s.length > max) fail(`${label} is too long: ${s.length} characters, the most is ${max}.`);
  return s;
}
const textOrNull = (v, label, opts) => text(v, label, opts) || null;

function list(v, label, { max = 12, each = 120 } = {}) {
  if (v === null || v === undefined) return [];
  if (!Array.isArray(v)) fail(`${label} must be a list.`);
  const out = v.map((x, i) => text(x, `${label} ${i + 1}`, { max: each })).filter(Boolean);
  if (out.length > max) fail(`${label}: at most ${max} items.`);
  return out;
}

function url(v, label, { local = false } = {}) {
  const s = text(v, label, { max: 500 });
  if (!s) return null;
  if (local && /^\/(?!\/)[A-Za-z0-9._~\/#?=&%-]*$/.test(s)) return s;
  let u;
  try { u = new URL(s); } catch { fail(`${label} must be a full web address starting with https://`); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') fail(`${label} must start with https://`);
  return u.href;
}

function bool(v) { return v === true; }

function path(v, label, prefix, exts) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v);
  const re = new RegExp(`^${prefix.replace(/\//g, '\\/')}[a-z0-9-]+\\.(${exts.join('|')})$`);
  if (!re.test(s)) fail(`${label} is not a file the portal uploaded.`);
  return s;
}

function uniqueIds(items, key, label) {
  const seen = new Set();
  for (const it of items) {
    if (!SLUG.test(it[key] || '')) fail(`${label} "${it.name || it.title || it[key]}" has an invalid web address name.`);
    if (seen.has(it[key])) fail(`Two ${label.toLowerCase()} entries share the web address name "${it[key]}". Change one of the names.`);
    seen.add(it[key]);
  }
}

function assignment(a, label, keys) {
  if (!a || typeof a !== 'object') fail(`${label} must be an entry.`);
  const out = { title: text(a.title, `${label}: title`, { max: 200, required: true }) };
  if (keys.includes('year')) out.year = text(a.year, `${label}: year`, { max: 20 }) || null;
  if (keys.includes('country')) out.country = text(a.country, `${label}: country`, { max: 60 }) || null;
  if (keys.includes('service')) out.service = text(a.service, `${label}: service`, { max: 80 }) || null;
  if (keys.includes('role')) out.role = text(a.role, `${label}: role`, { max: 80 }) || null;
  out.caseUrl = url(a.caseUrl, `${label}: case page`, { local: true });
  return out;
}

export function team(doc) {
  if (!doc || !Array.isArray(doc.team)) fail('The team list is missing.');
  if (doc.team.length > 80) fail('The team list is too long.');
  const people = doc.team.map((p, i) => {
    const label = `Person ${i + 1}`;
    const name = text(p.name, `${label}: name`, { max: 80, required: true });
    const group = p.group;
    if (!GROUPS.includes(group)) fail(`${name}: choose a group.`);
    const years = p.yearsExperience === null || p.yearsExperience === undefined || p.yearsExperience === '' ? null : Number(p.yearsExperience);
    if (years !== null && !(Number.isInteger(years) && years >= 0 && years <= 70)) fail(`${name}: years of experience must be a whole number.`);
    return {
      id: String(p.id || ''),
      name,
      role: text(p.role, `${name}: role`, { max: 80, required: true }),
      group,
      portrait: path(p.portrait, `${name}: photo`, '/assets/img/team/', ['jpg']),
      location: textOrNull(p.location, `${name}: location`, { max: 80 }),
      yearsExperience: years,
      expertise: list(p.expertise, `${name}: expertise`),
      sectors: list(p.sectors, `${name}: sectors`),
      methods: list(p.methods, `${name}: methods`),
      languages: list(p.languages, `${name}: languages`, { each: 40 }),
      bio: textOrNull(p.bio, `${name}: biography`, { max: 1200, multiline: false }),
      education: list(p.education, `${name}: education`, { max: 8, each: 200 }),
      selectedAssignments: (Array.isArray(p.selectedAssignments) ? p.selectedAssignments : []).slice(0, 5).map((a, j) => assignment(a, `${name}, assignment ${j + 1}`, ['year', 'role'])),
      linkedin: url(p.linkedin, `${name}: LinkedIn`),
      cv: path(p.cv, `${name}: CV`, '/assets/docs/cv/', ['pdf']),
      consentToPublish: bool(p.consentToPublish),
    };
  });
  uniqueIds(people, 'id', 'Team');
  return { _readme: doc._readme, team: people };
}

export function partners(doc) {
  if (!doc || !Array.isArray(doc.partners)) fail('The list of clients and partners is missing.');
  if (doc.partners.length > 300) fail('The list of clients and partners is too long.');
  const items = doc.partners.map((p, i) => {
    const name = text(p.name, `Organisation ${i + 1}: name`, { max: 120, required: true });
    if (!Object.prototype.hasOwnProperty.call(CATEGORIES, p.category)) fail(`${name}: choose a category.`);
    const logo = path(p.logo, `${name}: logo`, '/assets/img/logos/', ['png', 'jpg', 'svg']);
    if (!logo) fail(`${name}: add a logo.`);
    const w = Number(p.logoWidth), h = Number(p.logoHeight);
    if (!(Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0 && w <= 4000 && h <= 4000)) fail(`${name}: the logo size is missing. Upload the logo again.`);
    let quote = null;
    if (p.quote && typeof p.quote === 'object' && text(p.quote.text, `${name}: quote`, { max: 600 })) {
      quote = { text: text(p.quote.text, `${name}: quote`, { max: 600 }), name: textOrNull(p.quote.name, `${name}: quote, name`, { max: 80 }), title: textOrNull(p.quote.title, `${name}: quote, title`, { max: 120 }) };
    }
    return {
      id: String(p.id || ''),
      name,
      group: CATEGORIES[p.category],
      category: p.category,
      logo,
      logoWidth: w,
      logoHeight: h,
      relationship: textOrNull(p.relationship, `${name}: relationship`, { max: 120 }),
      years: textOrNull(p.years, `${name}: years`, { max: 40 }),
      website: url(p.website, `${name}: website`),
      assignments: (Array.isArray(p.assignments) ? p.assignments : []).slice(0, 20).map((a, j) => assignment(a, `${name}, assignment ${j + 1}`, ['year', 'country', 'service', 'role'])),
      quote,
      confirmed: bool(p.confirmed),
      showOnHome: bool(p.showOnHome),
    };
  });
  uniqueIds(items, 'id', 'Organisation');
  return { _readme: doc._readme, partners: items };
}

export function projects(doc) {
  if (!doc || !Array.isArray(doc.projects)) fail('The list of projects is missing.');
  if (doc.projects.length > 200) fail('The list of projects is too long.');
  const items = doc.projects.map((p, i) => {
    const title = text(p.title, `Project ${i + 1}: title`, { max: 160, required: true });
    if (!SERVICES.includes(p.service)) fail(`${title}: choose a service.`);
    const year = text(p.year, `${title}: year`, { max: 20 });
    if (year && !/^\d{4}( to \d{4})?$/.test(year)) fail(`${title}: write the year as 2024, or 2023 to 2025.`);
    return {
      slug: String(p.slug || ''),
      title,
      shortTitle: text(p.shortTitle, `${title}: short title`, { max: 70 }) || title.slice(0, 70),
      type: text(p.type, `${title}: type of work`, { max: 60, required: true }),
      service: p.service,
      country: text(p.country, `${title}: country`, { max: 60 }),
      year,
      client: text(p.client, `${title}: client`, { max: 120 }),
      funder: text(p.funder, `${title}: funder`, { max: 120 }),
      period: text(p.period, `${title}: period`, { max: 60 }),
      role: text(p.role, `${title}: REMO's role`, { max: 120 }),
      method: text(p.method, `${title}: method`, { max: 200 }),
      context: text(p.context, `${title}: context`, { max: 3000, multiline: true }),
      approach: text(p.approach, `${title}: our approach`, { max: 3000, multiline: true }),
      findings: text(p.findings, `${title}: what we found`, { max: 3000, multiline: true }),
      use: text(p.use, `${title}: how it was used`, { max: 3000, multiline: true }),
      featured: bool(p.featured),
      seoTitle: text(p.seoTitle, `${title}: search title`, { max: 70 }),
      seoDescription: text(p.seoDescription, `${title}: search description`, { max: 170 }),
    };
  });
  uniqueIds(items, 'slug', 'Project');
  return { _readme: doc._readme, projects: items };
}

export function site(doc) {
  if (!doc || typeof doc !== 'object') fail('The contact details are missing.');
  const email = text(doc.email, 'Email', { max: 120, required: true });
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email)) fail('Email does not look like an email address.');
  const phone = text(doc.phone, 'Phone', { max: 30, required: true });
  if (!/^\+?[0-9 ()-]{7,}$/.test(phone)) fail('Phone may only contain numbers, spaces and a leading +.');
  const addressLines = list(doc.addressLines, 'Address', { max: 4, each: 80 });
  if (!addressLines.length) fail('Address is required.');
  return { _readme: doc._readme, email, phone, addressLines, mapsLink: url(doc.mapsLink, 'Map link') };
}

export const CHECK = { team, partners, projects, site };

// Uploaded files: where they may go, and what they must be.
const UPLOADS = [
  { re: /^assets\/img\/team\/[a-z0-9-]+\.(jpg|webp)$/, max: 1.5e6 },
  { re: /^assets\/img\/logos\/[a-z0-9-]+\.(png|jpg|webp)$/, max: 1e6 },
  { re: /^assets\/docs\/cv\/[a-z0-9-]+\.pdf$/, max: 2.6e6 },
];
const MAGIC = {
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  webp: (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP',
  pdf: (b) => b.slice(0, 5).toString() === '%PDF-',
};

export function upload(path, base64) {
  const rule = UPLOADS.find((u) => u.re.test(path));
  if (!rule) fail(`Files cannot be saved to ${path}.`);
  if (typeof base64 !== 'string') fail(`The file for ${path} is missing.`);
  const buf = Buffer.from(base64, 'base64');
  if (buf.length > rule.max) fail(`${path.split('/').pop()} is too large.`);
  const ext = path.split('.').pop();
  if (!MAGIC[ext](buf)) fail(`${path.split('/').pop()} is not a ${ext.toUpperCase()} file.`);
  return buf;
}

export function deletable(path) {
  return UPLOADS.some((u) => u.re.test(path));
}
