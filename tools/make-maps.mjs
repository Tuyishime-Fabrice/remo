// Generates REMO's dot maps from Natural Earth 1:50m boundaries (world-atlas package).
// Every map is drawn for a forest background: land dots in white at low opacity,
// the highlighted country in lime.
//
// Setup once:  npm install
// Region map:  node tools/make-maps.mjs region
// One country: node tools/make-maps.mjs country 646 rwanda 27.5 -3.6 32.5 0.4
//              (ISO numeric code, file name, then west south east north in degrees)
// Options for country maps:
//   --size 300x340     canvas in px (default 300x240)
//   --step 8           dot spacing in px (default 6)
//   --pin 30.06,-1.95  add a marker at longitude,latitude (for example an office)
//
// Files are written to assets/img/maps/: east-africa-dots-by-country.svg and map-<name>.svg.
import { readFileSync, writeFileSync } from 'fs';
import { feature } from 'topojson-client';
import { geoMercator, geoContains } from 'd3-geo';

const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)));
const countries = feature(topo, topo.objects.countries).features;
const OUT = new URL('../assets/img/maps/', import.meta.url);
const LAND = '#FFFFFF';
const LIT = '#88CD2C';

// The ring is listed clockwise so d3 treats it as the small box, not the rest of the globe.
function projection([w, s, e, n], width, height) {
  return geoMercator().fitExtent([[0, 0], [width, height]],
    { type: 'Polygon', coordinates: [[[w, s], [w, n], [e, n], [e, s], [w, s]]] });
}

function grid(proj, width, height, step, groupOf) {
  const groups = {};
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      const ll = proj.invert([x, y]);
      const f = countries.find((c) => geoContains(c, ll));
      if (!f) continue;
      const g = groupOf(f.id);
      (groups[g] ||= []).push([x, y]);
    }
  }
  return groups;
}

const path = (pts) => pts.map(([x, y]) => `M${x} ${y}h0`).join('');
const r2 = (n) => Math.round(n * 100) / 100;

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = argv[i + 1];
  argv.splice(i, 2);
  return v;
};
const size = opt('size', '300x240').split('x').map(Number);
const stepOpt = Number(opt('step', 6));
const pin = opt('pin', null);
const [mode, ...args] = argv;

if (mode === 'region') {
  const lit = { 646: 'rw', 108: 'bi', 800: 'ug', 404: 'ke' };
  const proj = projection([21, -13, 52, 12], 640, 560);
  const g = grid(proj, 640, 560, 8, (id) => lit[+id] || 'land');
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 560" role="img" aria-labelledby="map-t">\n<title id="map-t">Map of East Africa with Rwanda, Uganda, Kenya and Burundi highlighted</title>\n`;
  svg += `<path class="dots-land" d="${path(g.land)}" stroke="${LAND}" stroke-width="3.4" stroke-linecap="round" opacity=".28"/>\n`;
  for (const k of ['rw', 'bi', 'ug', 'ke']) svg += `<path class="dots-lit dots-${k}" d="${path(g[k] || [])}" stroke="${LIT}" stroke-width="4.6" stroke-linecap="round"/>\n`;
  writeFileSync(new URL('east-africa-dots-by-country.svg', OUT), svg + '</svg>\n');
} else if (mode === 'country' && args.length === 6) {
  const [code, name, w, s, e, n] = args;
  const [width, height] = size;
  const step = stepOpt;
  const proj = projection([+w, +s, +e, +n], width, height);
  const g = grid(proj, width, height, step, (id) => (+id === +code ? 'lit' : 'land'));
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">\n`;
  svg += `<path d="${path(g.land || [])}" stroke="${LAND}" stroke-width="${r2(step * 0.42)}" stroke-linecap="round" opacity=".3"/>\n`;
  svg += `<path d="${path(g.lit || [])}" stroke="${LIT}" stroke-width="${r2(step * 0.56)}" stroke-linecap="round"/>\n`;
  if (pin) {
    const [x, y] = proj(pin.split(',').map(Number)).map(r2);
    svg += `<circle cx="${x}" cy="${y}" r="${r2(step * 2.2)}" fill="none" stroke="${LAND}" stroke-width="2"/>\n`;
    svg += `<circle cx="${x}" cy="${y}" r="${r2(step * 0.9)}" fill="${LAND}"/>\n`;
  }
  writeFileSync(new URL(`map-${name}.svg`, OUT), svg + '</svg>\n');
} else {
  console.log('Usage: node tools/make-maps.mjs region\n       node tools/make-maps.mjs country <iso-numeric> <name> <west> <south> <east> <north> [--size WxH] [--step N] [--pin lon,lat]');
  process.exit(1);
}
