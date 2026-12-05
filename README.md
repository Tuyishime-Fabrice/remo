# Research Moguls (REMO) website

The website of Research Moguls (REMO), a research, evaluation and advisory firm in Kigali. It is plain HTML, CSS and JavaScript: no framework, no build step and no runtime dependencies.

Content that REMO still has to supply (facts, photos, permissions) is tracked in [CONTENT-NEEDED.md](CONTENT-NEEDED.md). Nothing in that list appears on the site until it is supplied.

## Files

```
index.html, about.html, ...   One file per page. Served without ".html" (/about, /services).
services/<practice>.html      One page per practice (/services/monitoring-evaluation and so on).
projects/<project>.html       One case page per assignment.
team/<id>.html                One profile page per person. Made by tools/build-team.mjs: do not edit by hand.
404.html                      Page not found, with the map and three links.
assets/css/tokens.css         Design tokens (colour, type, space, motion) and the two fonts. Loaded first.
assets/css/styles.css         The component kit and page layouts.
assets/js/main.js             Menu, filters, partner popup, profile drawer and the consultation form.
assets/data/partners.json     The 51 organisations: name, category, logo and, once confirmed, the work done together.
assets/data/team.json         The 13 people: name, role and, once they consent, their profile.
assets/fonts/                 Schibsted Grotesk and Source Serif 4 italic, WOFF2, with their SIL Open Font Licences.
assets/img/                   photos/, logos/, brand/ (from tools/fetch-images.py) and maps/ (from tools/make-maps.mjs).
tools/fetch-images.py         One-off copy of images from the WordPress media library.
tools/make-maps.mjs           Makes the outline maps from Natural Earth borders and lakes (tools/data/).
tools/build-team.mjs          Makes the team pages from team.json and lists them in sitemap.xml.
tools/stamp-assets.mjs        Gives the stylesheet and script links a version, so browsers load the new files.
package.json                  Development packages for the two Node tools. The site itself has no dependencies.
vercel.json                   Clean URLs, redirects from the old WordPress addresses, headers.
robots.txt, sitemap.xml       For search engines. Update sitemap.xml when you add a page.
CONTENT-NEEDED.md             What REMO still needs to supply.
```

## Run it locally

The site uses clean URLs (`/about` rather than `/about.html`), so use a server that understands them:

```bash
npx serve .
```

Then open the address it prints, usually <http://localhost:3000>.

## Deploy

The site is deployed on Vercel from this repository. Vercel reads `vercel.json`:

- `cleanUrls` serves `about.html` at `/about`.
- `trailingSlash: false` sends `/services/` to `/services`.
- `redirects` send the old WordPress addresses (`/who-we-are/`, `/our-partners/`, `/our-projects/` and so on) to the new pages.

There is no build command and the output directory is the repository root.

The live site is built from the production branch set in Vercel (Settings, Environments, Production). It must be `main`, the repository's default branch.

### After changing a stylesheet or script

Every page links to its stylesheets and script with a version taken from the file's contents, for example `/assets/css/styles.css?v=1e7d295091`. After any change to a file in `assets/css/` or `assets/js/`, update the versions before you commit:

```bash
node tools/stamp-assets.mjs
```

A new version makes every browser fetch the new file at once. As a second safeguard, `vercel.json` tells browsers to check with the server before reusing a stylesheet, script or data file. Fonts and images, which rarely change, are kept for seven days.

### Before launch on remo.rw

1. **Images.** Run the image tool once, on a machine that can reach remo.rw, and commit the result:

   ```bash
   python3 -m pip install Pillow
   python3 tools/fetch-images.py
   ```

   It downloads each image listed in `tools/image-sources.json` and writes resized JPEG, PNG and WebP files into `assets/img/`. It also writes `favicon.ico`. Then it corrects the `width` and `height` attributes in the HTML to match. It also fits the logo sizes in `assets/data/partners.json`. Until it has run, pages show the organisation's name in place of each logo and a plain forest panel in place of each photo.
2. **Form.** Put the form service's URL in `data-endpoint` on the form in `contact.html` (see below).
3. **Indexing.** Remove `<meta name="robots" content="noindex">` from every page. Also remove the `X-Robots-Tag` header from `vercel.json`. Both stop search engines indexing the preview.
4. **Domain.** Point remo.rw at Vercel only once the WordPress site is no longer needed. Canonical URLs, Open Graph URLs, structured data and the sitemap already use `https://remo.rw`.

## Design

The design is the original REMO redesign, which REMO chose: framed forest panels with rounded corners, lime accents, white cards on a pale paper background, Schibsted Grotesk for text and Source Serif 4 italic for statements. It is combined with the features built since: the data-driven partner popup and profile drawer, team and practice pages, filters, outline maps, the consultation form and the accessibility work. Every value is a token in `assets/css/tokens.css`.

### Colours

| Token | Value | Use |
|---|---|---|
| `--forest` | #0F3D2E | Home hero, inner page heroes, dark panels and cards |
| `--forest-deep` | #0A2C21 | Footer, map backgrounds, cards on forest |
| `--forest-raised` | #164B3A | Raised cards inside forest panels (the method steps) |
| `--green` | #006C48 | REMO brand green: links, small headings, focus ring on light backgrounds |
| `--lime` | #C6E86B | Primary buttons, chips, call to action bands, lit countries, focus ring on forest |
| `--lime-hover` | #D3F07F | Lime button hover |
| `--lime-soft` | #E9F5C9 | Tags, tool chips, live logo tiles, form confirmation |
| `--paper` | #F3F6F1 | Page background |
| `--white` | #FFFFFF | Panels, cards, the header bar |
| `--ink` | #12231C | Text |
| `--ink-2` | #2C4A3B | Text on lime |
| `--muted` | #55665D | Captions and labels (5.6:1 on paper) |
| `--line` | #D9E1DA | Hairlines and card borders |
| `--on-dark` / `--on-dark-muted` | #E8EFEA / #A9BDB2 | Text and labels on forest |

Contrast rules: text on lime is always forest; lime text appears only on forest.

### Type

Schibsted Grotesk (all text, weights 400 to 700) and Source Serif 4 italic (the vision quote and the vision and mission statements), self-hosted from `assets/fonts/` with their SIL Open Font Licences. Sentence case everywhere. Body text is 17 px with a line height of 1.6.

### Layout and backgrounds

A 1240 px container on a paper background. Heroes, white panels, forest panels and the footer sit in a frame inset by 12 px (8 px on phones) with 28 px corners. Cards use 20 px corners, small cards and fields 14 px, buttons a full pill. The header is a white floating bar with About us and Services dropdowns; below 1080 px it becomes a menu button.

### Components

1. Header (`.site-header`, `.nav-bar`, dropdown `.submenu`, `.menu-toggle`) and footer (`.site-footer`).
2. Heroes: home (`.hero-frame` with the photo slideshow, map card and practice rail) and inner pages (`.page-hero-frame` with breadcrumb, meta cards and the faint map).
3. Section head (`.section-head`), white panel (`.panel`) and forest panel (`.panel--forest`).
4. Service bento (`.service-grid`, `.svc`) and service detail (`.svc-detail`, `.covers`, `.tools`, `.q-list`).
5. Project feature (`.project-feature`), project rows (`.project-list`, `.project-row`) and project cards (`.proj-grid`, `.proj-card`).
6. Logo wall (`.logo-grid`, `.logo-tile`) and the partner popup (`#partner-dialog`).
7. Person cards (`.leaders`, `.associates`, `.person`) and the profile drawer (`#profile-dialog`).
8. Method steps (`.steps-row`), for a real sequence only.
9. Facts (`.facts`, `.page-hero-meta`, `.case-facts`, `.fact-col`).
10. Contact card with the form (`.contact-card`) and the lime call to action band (`.cta-band`).

### Motion

The home hero rises in on arrival, the four countries on the map light up one after another, and the three office photographs change every 7 seconds (paused while the tab is hidden). Otherwise motion only answers the visitor: hover states, dropdowns, the two dialogs, filter changes and page-to-page transitions (cross-document View Transitions). With "reduce motion" switched on, the slideshow stops and everything changes instantly.

## Showing only confirmed content

Nothing unconfirmed is on the site, and no empty field is shown: the case pages, the partner popup and the profiles leave out every field that has no value. CONTENT-NEEDED.md lists what REMO still has to supply and where each item would appear.

## Add a partner, or publish the work done with one

Each organisation is a record in `assets/data/partners.json`. Fill in what REMO has confirmed:

```json
{
  "id": "unicef",
  "relationship": "Client",
  "years": "2016 to 2024",
  "assignments": [
    { "title": "...", "year": "2024", "country": "Rwanda", "service": "Monitoring and evaluation", "role": "Lead firm", "caseUrl": "/projects/..." }
  ],
  "quote": { "text": "...", "name": "...", "title": "..." },
  "confirmed": true
}
```

That is all: when a record has `confirmed: true` and at least one assignment, `main.js` turns its logo tile on Home and on Clients and partners into a link that opens the popup, marked with a green dot. Set `confirmed` only after REMO has confirmed the relationship and the permission to show the logo, and add a quote only with written permission.

For a new organisation, add a record (with `logo`, `logoWidth` and `logoHeight`), put the logo file in `assets/img/logos/`, and copy one `<li>` in the right category on `partners.html`, changing `data-partner-id`, the image and the name.

## Add or update a person

Each person is a record in `assets/data/team.json`. Until `consentToPublish` is `true`, only their name and role appear anywhere. With consent, the profile drawer and their page show whatever is filled in: `portrait` (4:5, for example `/assets/img/team/<id>.jpg`), `location`, `bio` (80 to 120 words, third person, approved by the person), `expertise`, `methods` and `sectors` (up to eight tags in all), `selectedAssignments` (up to five), `education`, `languages`, `linkedin` and `cv`.

After any change to `team.json`, rebuild the team pages:

```bash
node tools/build-team.mjs
node tools/stamp-assets.mjs
```

The first writes `team/<id>.html` for everyone, removes pages for people no longer in the file and updates the team entries in `sitemap.xml`. It takes the page shell from `about.html`, so run it again after you change the header or footer. For a new person, also copy a person tile on `about.html` (and on Home for leadership), changing the `href`, `data-person`, initials, name and role.

## Add a project

1. Copy `projects/volcanoes-national-park-baseline.html` to `projects/<short-name>.html`.
2. In the `<head>`, change the `<title>` (under 60 characters, key term first), the description (120 to 160 characters), `canonical`, `og:url`, `og:title`, `og:description` and the breadcrumb in the JSON-LD.
3. In the page hero, change the breadcrumb, the heading and the lead (type of work and country).
4. In the fact column, keep only confirmed facts (Client, Funder, Country, Period, REMO's role, Method). Make a location map for the country (see Maps) and change the map card.
5. Write the sections you have, in this order: Context, Our approach (with sample sizes), What we found, How it was used. Each is a `<section class="case-section">` with an `<h2>`, placed before "Other assignments".
6. Add a row to the register on `projects.html` with its `data-service`, `data-country` and `data-year` values, and add or update the matching filter buttons. Add the project to "Other assignments" on the other case pages, and as a case tile on its practice page if it is one of the two shown there.
7. Add the address to `sitemap.xml`.

Publish only what the client has agreed can be public.

## The logo mark

The header, menu and footer use the restored PNG mark from remo.rw, served at its display size of 40 by 40 px. The design brief includes a vector redraw of the mark; it replaces the PNG only once REMO approves it (see CONTENT-NEEDED.md). To switch, replace the `<picture>` inside each `.brand` link with an inline `<svg>` of the approved mark, sized 40 by 40.

## Consultation form

The form in `contact.html` posts to the URL in its `data-endpoint` attribute, as `multipart/form-data` (so the terms of reference file is included). Any service that accepts a multipart POST and returns a 2xx status works, for example Formspree or Basin.

- The thank-you message ("Thank you. Your request has reached our team.") appears only after the endpoint returns a 2xx status.
- If the endpoint is empty, the request fails or the network is down, the visitor sees REMO's email address and phone number, and can copy their answers.
- Without JavaScript, the form falls back to its `mailto:` action.
- `?service=market-research` (or any option value) in the link preselects the service.

## Maps

The maps in `assets/img/maps/` are vector outline maps made by `tools/make-maps.mjs` from Natural Earth data, which is in the public domain: country borders from the `world-atlas` package (1:50m for the region, 1:10m for single countries) and lakes from Natural Earth 1:10m, trimmed to East Africa in `tools/data/lakes-east-africa.geojson`. Somaliland, which Natural Earth draws separately, is shown as part of Somalia, as the United Nations recognises it.

Every map is drawn for a forest background: other countries as faint shapes with thin white borders, the highlighted countries in lime, lakes in dark forest, and an optional white marker for a place.

Install the three development packages once (they are used only by the tools, never by the site):

```bash
npm install
```

Make a location map for a new project's country in one command: give the ISO 3166 numeric code, a file name and the bounding box (west, south, east, north in degrees). For Uganda:

```bash
node tools/make-maps.mjs country 800 uganda 29.3 -1.7 35.2 4.4
```

This writes `assets/img/maps/map-uganda.svg`. Use `--size 300x340` for a tall country, and `--pin <longitude>,<latitude>` to mark a place. To redraw the East Africa map used in the hero, the About page, the footer and the 404 page:

```bash
node tools/make-maps.mjs region
```

It also prints where each label on the About page goes, as percentages of the map's width and height. The labels are HTML, so they use the site's fonts; their positions are set in `about.html` and `index.html` (the home map card).

The maps in use were made with:

| File | Command |
|---|---|
| `east-africa.svg` | `node tools/make-maps.mjs region` |
| `map-rwanda.svg` | `node tools/make-maps.mjs country 646 rwanda 27.5 -3.6 32.5 0.4` |
| `map-rwanda-kigali.svg` | `node tools/make-maps.mjs country 646 rwanda-kigali 27.5 -3.6 32.5 0.4 --pin 30.06,-1.95` |
| `map-somalia.svg` | `node tools/make-maps.mjs country 706 somalia 40.5 -2.2 51.8 12.2 --size 300x340` |

## Checks

```bash
npx html-validate "*.html" "projects/*.html" "services/*.html" "team/*.html"
npx -p stylelint -p stylelint-config-standard stylelint "assets/css/*.css"
```

Both read their settings from `.htmlvalidate.json` and `.stylelintrc.json` in the repository.

## Writing for the site

- British English. Facts over adjectives.
- No em or en dashes in copy, titles or alt text. Write ranges as "2025 to 2030".
- Do not publish a client, project, date, figure or qualification that REMO has not confirmed. Add it to CONTENT-NEEDED.md instead.
