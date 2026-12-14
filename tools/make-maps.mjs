// Generates REMO's maps as vector outline maps: real country borders from Natural Earth
// (world-atlas package) and lakes from Natural Earth 1:10m (tools/data/lakes-east-africa.geojson).
// Every map is drawn for a forest background: neighbouring countries as faint shapes with
// thin borders, the highlighted countries in lime, lakes in the dark forest of the background,
// and an optional marker for a place such as the Kigali office.
//
// Setup once:  npm install
// Region map:  node tools/make-maps.mjs region
// One country: node tools/make-maps.mjs country 646 rwanda 27.5 -3.6 32.5 0.4
//              (ISO numeric code, file name, then west south east north in degrees)
// Options for country maps:
//   --size 300x340     canvas in px (default 300x240)
//   --pin 30.06,-1.95  add a marker at longitude,latitude (for example an office)
//   --res 50m          coarser borders for a wide view (default 10m)
//
// Files are written to assets/img/maps/: east-africa.svg and map-<name>.svg.
// The region command also prints where to place the text labels on the About page.
import { readFileSync, writeFileSync } from 'fs';
import { feature, merge } from 'topojson-client';
import { geoMercator, geoPath } from 'd3-geo';

const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const OUT = new URL('../assets/img/maps/', import.meta.url);
const lakes = json('./data/lakes-east-africa.geojson').features;

const LAND = '#FFFFFF';
const LIT = '#88CD2C';
const WATER = '#063A15'; // forest-950, the background of the map cards and tiles
const EDGE = '#094D1C'; // forest-900, borders drawn across lit countries

// Countries as the United Nations recognises them: Natural Earth draws Somaliland
// separately, so it is merged back into Somalia.
function countries(res) {
  const topo = json(`../node_modules/world-atlas/countries-${res}.json`);
  const geoms = topo.objects.countries.geometries;
  const isSomalia = (g) => g.id === '706' || g.properties.name === 'Somaliland';
  const somalia = { type: 'Feature', id: '706', properties: { name: 'Somalia' }, geometry: merge(topo, geoms.filter(isSomalia)) };
  return [...feature(topo, { type: 'GeometryCollection', geometries: geoms.filter((g) => !isSomalia(g)) }).features, somalia];
}

// The ring is listed clockwise so d3 treats it as the small box, not the rest of the globe.
function projection([w, s, e, n], width, height) {
  return geoMercator()
    .fitExtent([[0, 0], [width, height]], { type: 'Polygon', coordinates: [[[w, s], [w, n], [e, n], [e, s], [w, s]]] })
    .clipExtent([[-2, -2], [width + 2, height + 2]]);
}

// Lakes ranked above maxRank (Natural Earth scalerank, 0 = largest) are left out at small scales.
// digits: decimal places kept in the coordinates; points that round to the one before are dropped.
function draw({ proj, width, height, all, lit, maxRank, pin, title, digits = 1 }) {
  const path = geoPath(proj).digits(digits);
  const d = (f) => (path(f) || '').replace(/(L[^LMZ]+)(?:\1)+/g, '$1');
  const land = all.map(d).join(''); // every country, so a lit one still shows as land before it lights up
  const water = lakes.filter((f) => (f.properties.scalerank ?? 9) <= maxRank).map(d).join('');
  const ns = 'vector-effect="non-scaling-stroke" stroke-linejoin="round"';
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"${title ? ' role="img" aria-labelledby="map-t"' : ''}>\n`;
  if (title) svg += `<title id="map-t">${title}</title>\n`;
  svg += `<path class="map-land" d="${land}" fill="${LAND}" fill-opacity=".08" stroke="${LAND}" stroke-opacity=".32" stroke-width=".8" ${ns}/>\n`;
  for (const [id, cls] of lit) {
    const f = all.find((c) => +c.id === id);
    svg += `<path class="map-lit${cls ? ' ' + cls : ''}" d="${d(f)}" fill="${LIT}" stroke="${EDGE}" stroke-width="1" ${ns}/>\n`;
  }
  svg += `<path class="map-water" d="${water}" fill="${WATER}" stroke="${LAND}" stroke-opacity=".22" stroke-width=".6" ${ns}/>\n`;
  if (pin) {
    const [x, y] = proj(pin).map((n) => Math.round(n * 10) / 10);
    svg += `<g class="map-pin"><circle cx="${x}" cy="${y}" r="${pin.r * 2.4}" fill="${LAND}" fill-opacity=".18"/><circle cx="${x}" cy="${y}" r="${pin.r}" fill="${LAND}" stroke="${EDGE}" stroke-width="1.5" ${ns}/></g>\n`;
  }
  return svg + '</svg>\n';
}

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = argv[i + 1];
  argv.splice(i, 2);
  return v;
};
const size = opt('size', '300x240').split('x').map(Number);
const pinArg = opt('pin', null);
// --res 50m draws coarser borders: enough for a wide view such as Somalia, and a smaller file.
const res = opt('res', '10m');
const [mode, ...args] = argv;

if (mode === 'region') {
  const [width, height] = [640, 560];
  const proj = projection([21, -13, 52, 12], width, height);
  const lit = new Map([[646, 'map-rw'], [108, 'map-bi'], [800, 'map-ug'], [404, 'map-ke']]);
  const kigali = Object.assign([30.06, -1.95], { r: 3 });
  const svg = draw({ proj, width, height, all: countries('50m'), lit, maxRank: 5, pin: kigali, digits: 0, title: 'Map of East Africa with Rwanda, Uganda, Kenya and Burundi highlighted' });
  writeFileSync(new URL('east-africa.svg', OUT), svg);
  // Label anchors for the About page, as percentages of the map's width and height.
  const places = { Uganda: [32.4, 1.6], Kenya: [37.9, 0.3], Rwanda: [29.3, -1.95], Burundi: [29.4, -3.4], Tanzania: [34.8, -6.3], 'DR Congo': [24.6, -2.5], 'South Sudan': [30.2, 7.4], Ethiopia: [39.6, 8.6], Somalia: [45.6, 4.2], Kigali: [30.06, -1.95], 'Lake Victoria': [33.1, -1.1] };
  for (const [name, ll] of Object.entries(places)) {
    const [x, y] = proj(ll);
    console.log(`${name}: left ${(x / width * 100).toFixed(1)}%, top ${(y / height * 100).toFixed(1)}%`);
  }
} else if (mode === 'country' && args.length === 6) {
  const [code, name, w, s, e, n] = args;
  const [width, height] = size;
  const proj = projection([+w, +s, +e, +n], width, height);
  const pin = pinArg ? Object.assign(pinArg.split(',').map(Number), { r: 4.5 }) : null;
  const svg = draw({ proj, width, height, all: countries(res), lit: new Map([[+code, '']]), maxRank: res === '10m' ? 9 : 5, pin });
  writeFileSync(new URL(`map-${name}.svg`, OUT), svg);
} else {
  console.log('Usage: node tools/make-maps.mjs region\n       node tools/make-maps.mjs country <iso-numeric> <name> <west> <south> <east> <north> [--size WxH] [--pin lon,lat]');
  process.exit(1);
}
