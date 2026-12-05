# Research Moguls (REMO) website

The website of Research Moguls (REMO), a research, evaluation and advisory firm in Kigali. It is plain HTML, CSS and JavaScript: no framework, no build step and no runtime dependencies.

Content that REMO still has to supply (facts, photos, permissions) is tracked in [CONTENT-NEEDED.md](CONTENT-NEEDED.md). Nothing in that list appears on the site until it is supplied.

## Files

```
index.html, about.html, ...  One file per page. Served without ".html" (/about, /services).
privacy.html                 Privacy notice, linked from the form and the footer.
assets/css/styles.css        All styles. Design tokens (colours, type, spacing) are at the top.
assets/js/main.js            Menus, reveals, in-page navigation and the consultation form.
assets/fonts/                Open Sans and Inter, variable WOFF2 (SIL Open Font Licence).
assets/img/                  photos/, logos/, brand/ and maps/.
tools/fetch-images.py        One-off copy of images from the WordPress media library.
vercel.json                  Clean URLs, redirects from the old WordPress addresses, headers.
robots.txt, sitemap.xml      For search engines. Update sitemap.xml when you add a page.
CONTENT-NEEDED.md            What REMO still needs to supply.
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

### Before launch on remo.rw

1. **Images.** Run the image tool once, on a machine that can reach remo.rw, and commit the result:

   ```bash
   python3 -m pip install Pillow
   python3 tools/fetch-images.py
   ```

   It downloads each image listed in `tools/image-sources.json` and writes resized JPEG, PNG and WebP files into `assets/img/`. It also writes `favicon.ico`. Then it corrects the `width` and `height` attributes in the HTML to match. Until it has run, pages show the organisation's name in place of each logo and a plain green panel in place of each photo.
2. **Form.** Put the form service's URL in `data-endpoint` on the form in `contact.html` (see below).
3. **Indexing.** Remove `<meta name="robots" content="noindex">` from every page. Also remove the `X-Robots-Tag` header from `vercel.json`. Both stop search engines indexing the preview.
4. **Domain.** Point remo.rw at Vercel only once the WordPress site is no longer needed. Canonical URLs, Open Graph URLs, structured data and the sitemap already use `https://remo.rw`.

## Design

The colours, fonts and section backgrounds follow remo.rw. All values are tokens at the top of `assets/css/styles.css`.

### Colours

| Token | Value | Use |
|---|---|---|
| `--green-deep` | #0B4E1A | Brand colour: headings in deep green, links, dark bands, footer, text on lime buttons, outline borders |
| `--green-deep-hover` | #083A13 | Hover on deep green surfaces and links |
| `--lime` | #88CD2C | Primary button background, small accents, active navigation underline, footer headings |
| `--lime-hover` | #9AD648 | Primary button hover |
| `--blue` | #2DA0F3 | Non-text accents only |
| `--blue-text` | #1A6FB0 | Blue text, such as dates (class `date`) |
| `--white` | #FFFFFF | Page and card background |
| `--grey-band` | #F5F5F7 | Alternate section background |
| `--green-tint` | #F1F7ED | One highlighted block per page at most |
| `--text` | #111111 | Body text |
| `--text-muted` | #4A5550 | Secondary text and captions |
| `--line` | #E2E6E1 | Hairlines and dividers |
| `--line-input` | #8A938C | Form field borders |
| `--error` | #B42318 | Form errors |

Contrast rules:

- Text on lime is always deep green (5.1:1). White on lime is 1.9:1 and fails.
- Lime text is allowed only on deep green (5.1:1), never on white or grey.
- `--blue` is never used for text. Use `--blue-text` (5.3:1 on white).

### Fonts

Open Sans (weights 600 to 800) for headings and Inter (weights 400 to 600) for text, self-hosted from `assets/fonts/` as variable WOFF2 files with their SIL Open Font Licence. Every page preloads both files. Headings use weight 700; body text is 16 px with a line height of 1.6.

### Section backgrounds

Sections alternate between white and `band-grey`. A page has at most one `band-green` band (with `is-dark`) besides the hero and the footer, and at most one `band-tint` block. No two neighbouring sections share a background. When you show a hidden section (see below), give it the background that keeps this alternation; on About, the hidden quality section is already `band-tint`.

### Components

- Buttons are pill-shaped: `btn btn--primary` (lime, deep green text), `btn btn--outline` (on white) and `btn btn--outline-light` (on deep green). Links use `text-link`.
- An eyebrow (`<p class="eyebrow">`) goes above a section's H2 only.
- Logos keep their own colours. `main.js` sizes each logo by its proportions so that wide and square logos look similar in weight.

## Hidden slots

Some sections are already in the HTML but carry the `hidden` attribute because REMO has not yet supplied the content. Examples are a project's client, funder and period, a person's expertise, and the About page's quality assurance, history and company details. To publish one, fill in the text and delete `hidden` from that element (and from its parent section if the parent is hidden too). CONTENT-NEEDED.md says what each slot needs.

## Add a project

1. Copy `projects/volcanoes-national-park-baseline.html` to `projects/<short-name>.html`.
2. In the `<head>`, change the `<title>` (under 60 characters, key term first), the description (150 to 160 characters), `canonical`, `og:url`, `og:title`, `og:description` and the breadcrumb in the JSON-LD.
3. In the page hero, change the type of work (the line above the heading), the heading and the breadcrumb. In the facts list (Client, Funder, Location, Period, REMO's role, Practice lead), fill in each confirmed `<dd>` and delete `hidden` from its `<div>`.
4. Fill in the sections you have (The question, Methods and sample, Deliverables, How the findings were used) and delete `hidden` from each one and from `<div class="section case-body">`.
5. Add a row to the table in `projects.html`, and add the project to "Other assignments" on the other case pages.
6. Add the address to `sitemap.xml`.

Publish only what the client has agreed can be public.

## Add a team member

In `about.html`, copy an `<li class="profile">` inside the Leadership or Associate consultants list and change the initials, name and role. With a portrait, replace `<span class="monogram" ...>AB</span>` with `<img class="portrait" src="/assets/img/team/<name>.jpg" width="128" height="128" alt="">`. Use a square image at least 128 px across. Leave the `alt` empty, because the name is already next to it. Fill in the Expertise, Qualifications and Languages slots as described above. Publish a person's details only with their consent.

## Replace the logo with the SVG wordmark

The header and footer currently use the square REMO mark as a PNG. When REMO supplies the original wordmark as an SVG (do not redraw it):

1. Save it as `assets/img/brand/remo-wordmark.svg`.
2. In the header of every page, replace everything inside `<a class="brand" href="/">` (the `<picture>` and the `<span class="brand-text">`) with:

   ```html
   <img class="brand-wordmark" src="/assets/img/brand/remo-wordmark.svg" width="W" height="H" alt="Research Moguls (REMO)">
   ```

   W and H are the width and height from the SVG's `viewBox`. The stylesheet sets the height to 36 px and keeps the proportions.
3. In the footer of every page, add `logo-tile--wordmark` to the class of `<a class="logo-tile">` and replace its `<picture>` with the same `<img>`, but with `alt=""`, because the link already has a label.

The header and footer are identical on every page, so a find and replace across the HTML files does both.

## Consultation form

The form in `contact.html` posts to the URL in its `data-endpoint` attribute, as `multipart/form-data` (so the terms of reference file is included). Any service that accepts a multipart POST and returns a 2xx status works, for example Formspree or Basin.

- The thank-you message ("Thank you. Your request has reached our team.") appears only after the endpoint returns a 2xx status.
- If the endpoint is empty, the request fails or the network is down, the visitor sees REMO's email address and phone number, and can copy their answers.
- Without JavaScript, the form falls back to its `mailto:` action.
- `?service=market-research` (or any option value) in the link preselects the service.

## Maps

The dot maps in `assets/img/maps/` are generated from Natural Earth 1:50m country boundaries (the `world-atlas` package) by `tools/make-maps.mjs`. Every map is drawn for a forest background: land in white dots, the highlighted country in lime.

Install the three development packages once (they are used only by the tools, never by the site):

```bash
npm install
```

Make a location map for a new project's country in one command: give the ISO 3166 numeric code, a file name and the bounding box (west, south, east, north in degrees). For Uganda:

```bash
node tools/make-maps.mjs country 800 uganda 29.3 -1.7 35.2 4.4
```

This writes `assets/img/maps/map-uganda.svg`. Use `--size 300x340 --step 8` for a tall country, and `--pin <longitude>,<latitude>` to mark a place. To redraw the East Africa map used in the hero, the About page and the footer:

```bash
node tools/make-maps.mjs region
```

The maps in use were made with:

| File | Command |
|---|---|
| `east-africa-dots-by-country.svg` | `node tools/make-maps.mjs region` |
| `map-rwanda.svg` | `node tools/make-maps.mjs country 646 rwanda 27.5 -3.6 32.5 0.4` |
| `map-rwanda-kigali.svg` | `node tools/make-maps.mjs country 646 rwanda-kigali 27.5 -3.6 32.5 0.4 --pin 30.06,-1.95` |
| `map-somalia.svg` | `node tools/make-maps.mjs country 706 somalia 40.5 -2.2 51.8 12.2 --size 300x340 --step 8` |

## Checks

```bash
npx html-validate "*.html" "projects/*.html"
npx -p stylelint -p stylelint-config-standard stylelint "assets/css/*.css"
```

Both read their settings from `.htmlvalidate.json` and `.stylelintrc.json` in the repository.

## Writing for the site

- British English. Facts over adjectives.
- No em or en dashes in copy, titles or alt text. Write ranges as "2025 to 2030".
- Do not publish a client, project, date, figure or qualification that REMO has not confirmed. Add it to CONTENT-NEEDED.md instead.
