# Research Moguls (REMO) website

The website of Research Moguls (REMO), a research, evaluation and advisory firm in Kigali. It is plain HTML, CSS and JavaScript with no framework. The pages are made from the content in `assets/data/` by a small Node builder (`build/`), and REMO's staff update that content through the admin portal at `/admin` (see [Admin portal](#admin-portal)).

Content that REMO still has to supply (facts, photos, permissions) is tracked in [CONTENT-NEEDED.md](CONTENT-NEEDED.md). Nothing in that list appears on the site until it is supplied.

## Files

```
index.html, about.html, ...   The pages, made by the builder. Served without ".html" (/about, /services).
services/<practice>.html      One page per practice (/services/monitoring-evaluation and so on).
projects/<project>.html       One case page per project in projects.json.
team/<id>.html                One profile page per person in team.json. Made by tools/build-team.mjs.
404.html                      Page not found, with the map and three links.
build/                        The page builder: build.mjs (every page, the sitemap and build.json), src/ (form and privacy text, icons).
admin/                        The admin portal (index.html, admin.css, admin.js), served at /admin.
api/                          The admin portal's server side, run by Vercel: sign-in, reading and publishing content.
assets/css/tokens.css         Design tokens (colour, type, space, motion) and the two fonts. Loaded first.
assets/css/styles.css         The component kit and page layouts.
assets/js/main.js             Menu, filters, partner popup, profile drawer and the consultation form.
assets/data/team.json         The people: name, role, group and, once they consent, their profile.
assets/data/projects.json     The projects and what each case page says.
assets/data/partners.json     The clients and partners: name, category, logo and, once confirmed, the work done together.
assets/data/site.json         Email, phone, office address and map link.
assets/data/build.json        Written by the builder: which content the pages were built from. The admin portal reads it.
assets/fonts/                 Manrope and Inter, variable WOFF2, with their SIL Open Font Licences.
assets/img/                   photos/, logos/, team/, brand/ and maps/ (from tools/make-maps.mjs).
assets/docs/cv/               CVs uploaded through the admin portal.
tools/build.sh                The build Vercel runs: builder, then tools/copy-dist.mjs, which copies the site into dist/.
tools/admin-dev.mjs           Runs the admin portal on your computer against a copy of the site.
tools/fetch-images.py         One-off copy of images from the WordPress media library.
tools/make-maps.mjs           Makes the outline maps from Natural Earth borders and lakes (tools/data/).
tools/build-team.mjs          Makes the team pages from team.json and lists them in sitemap.xml.
tools/stamp-assets.mjs        Gives the stylesheet and script links a version, so browsers load the new files.
package.json                  npm run build, and the development packages for the map tool.
vercel.json                   Build command, clean URLs, redirects from the old WordPress addresses, headers.
robots.txt, sitemap.xml       For search engines. The builder writes sitemap.xml.
CONTENT-NEEDED.md             What REMO still needs to supply.
ADMIN-GUIDE.md                How to use the admin portal, for the person who updates the website.
```

The HTML pages are made by the builder: change `build/` or the data, then run `npm run build`, rather than editing a page by hand. The builder needs Node 18 or later and no packages.

## Run it locally

```bash
npm run build
npx serve dist
```

Then open the address it prints, usually <http://localhost:3000>. To try the admin portal as well, see [Try the admin portal on your computer](#try-the-admin-portal-on-your-computer).

## Deploy

The site is deployed on Vercel from this repository. Vercel reads `vercel.json`:

- `buildCommand` runs `tools/build.sh`: it builds the pages from `assets/data/` and copies the site into `dist/`, which `outputDirectory` tells Vercel to serve. Vercel always has Node, so every deploy rebuilds the pages from the data.
- The files in `api/` run as Vercel Functions for the admin portal.
- `cleanUrls` serves `about.html` at `/about`.
- `trailingSlash: false` sends `/services/` to `/services`.
- `redirects` send the old WordPress addresses (`/who-we-are/`, `/our-partners/`, `/our-projects/` and so on) to the new pages.
- `headers` keep the admin portal out of frames and caches, and limit what it may load.

The live site is built from the production branch set in Vercel (Settings, Environments, Production). The admin portal publishes to `main` unless `GITHUB_BRANCH` names another branch, so the two must match.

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

   It downloads each image listed in `tools/image-sources.json` and writes resized JPEG, PNG and WebP files into `assets/img/`. It also writes `favicon.ico`. It also fits the logo sizes in `assets/data/partners.json`. Then run `npm run build`, so the pages pick up the new files (the WebP logos, for example), and commit everything. Until it has run, pages show the organisation's name in place of each logo and a plain forest panel in place of each photo.
2. **Form.** Put the form service's URL in `FORM_ENDPOINT` at the top of `assets/js/main.js` (see below), then run `npm run build`.
3. **Indexing.** Remove the `noindex` robots line from `head()` in `build/build.mjs` and run `npm run build`. Also remove the `X-Robots-Tag` header from `vercel.json`. Both stop search engines indexing the preview.
4. **Domain.** Point remo.rw at Vercel only once the WordPress site is no longer needed. Canonical URLs, Open Graph URLs, structured data and the sitemap already use `https://remo.rw`.

## Design

The direction is "Counted in the field": REMO's own colours used with discipline, Manrope and Inter, real photographs only, and one signature device, the outline map of East Africa with REMO's four countries lit. Every value is a token in `assets/css/tokens.css`.

Colours and a few pieces come from the old remo.rw site: its deep green, light grey and bright lime, the outlined service cards with round icon badges, the section labels and the green underline under the current menu link.

### Colours

| Token | Value | Use |
|---|---|---|
| `--forest-900` | #094D1C | Home hero, inner page heroes, the "Selected work" band. At most two forest bands per page, plus the footer. |
| `--forest-950` | #063A15 | Footer, case tiles, map cards |
| `--green` | #0B4E1A | REMO brand green: links, small headings, focus ring on white |
| `--green-700` | #006C48 | The old remo.rw icon green: section labels, categories, service card icons, the active menu link |
| `--lime` | #88CD2C | Primary button (dark text), lit countries on the maps, focus ring on forest. Never text on white. |
| `--lime-hover` | #9AD648 | Primary button hover |
| `--lime-200` | #D6EEB5 | Selected filter, form confirmation |
| `--sky` | #2DA0F3 | The logo's lens and the blue "See our work" button on the home hero (forest text). Never text. |
| `--blue-text` | #1A6FB0 | If blue text is ever needed (5.3:1 on white) |
| `--ink` | #0F1A14 | Text |
| `--ink-2` | #2F3B34 | Secondary text, navigation |
| `--muted` | #55615A | Captions and labels (6.5:1 on white) |
| `--mist` | #F5F5F7 | The light grey of the old remo.rw: alternate section background, portrait and tag tints |
| `--line` | #DCE3D8 | Hairlines |
| `--on-dark-2` | #C9D6CC | Body text on forest |
| `--on-dark-3` | #A9BBAE | Labels on forest |

Contrast rules: text on lime is always forest (9.2:1); white is never set on lime or sky; lime text appears only on forest (6.9:1).

### Type

Manrope (headings, buttons) and Inter (text), self-hosted from `assets/fonts/` (Fontsource 5.3.0, Latin subset) and preloaded on every page. Sentence case everywhere. The one exception, taken from the old remo.rw, is the small green label with a rule above section headings on every page (`.eyebrow`). Body text is 17 px with a line height of 1.6.

### Layout and backgrounds

A 1240 px container. The recurring composition is the 4 / 8 split (`.split`): the heading and one-sentence lead on the left, the evidence on the right. White and light grey sections alternate and no two neighbouring sections share a background; forest is used at most twice per page. On grey sections the hairline colour is a shade darker so rules stay visible. Radius 12 px for tiles and images, 20 px for dialogs, a full pill for buttons only. No shadows.

### Components

Only these exist. If a page seems to need something else, reuse one of them.

1. Header (mark, six links, one button) and the full-screen mobile menu (`#site-menu`).
2. Hero: home (`.hero`, forest field, photo and the map card) and inner pages (`.page-hero`, breadcrumb, H1, one-line lead).
3. Split section (`.split`).
4. Register row (`.register`, `.reg-row`): practices, assignments. On the home and Services pages the practices are outlined service cards (`.svc-cards`, `.svc-card`) with a round icon badge, as on the old remo.rw.
5. Case tile (`.case`, in `.mosaic` or `.case-row`) with its location map.
6. Logo tile (`.logo-grid`, `.logo-tile`) and the partner popup (`#partner-dialog`).
7. Person tile (`.people`, `.person`) and the profile drawer (`#profile-dialog`).
8. Steps (`.steps`), for a real sequence only.
9. Fact column (`.fact-col`): label and value pairs.
10. Contact band (`.contact-band`) and footer.

### Motion

One orchestrated moment on arrival (the home hero: heading, text, photo, then the four countries lighting up), and otherwise motion only in answer to a visitor: hover states, the two dialogs, filter changes and page-to-page transitions (cross-document View Transitions, with the header kept still). Only `transform`, `opacity` and `clip-path` are animated. With "reduce motion" switched on, everything changes instantly. Browsers without View Transitions (Firefox at present) get CSS keyframe fallbacks.

## Showing only confirmed content

Nothing unconfirmed is on the site, and no empty field is shown: the case pages, the partner popup and the profiles leave out every field that has no value. CONTENT-NEEDED.md lists what REMO still has to supply and where each item would appear.

## Admin portal

The admin portal at `/admin` lets REMO's staff update the team, projects, clients and partners, and contact details without touching code. The wording of the other pages and the design stay with the developer. [ADMIN-GUIDE.md](ADMIN-GUIDE.md) explains it for the person who uses it.

How it works:

1. She signs in with the email and password set in Vercel. The sign-in lasts eight hours.
2. The portal loads the four data files from GitHub through `api/content.js`. Her changes stay in her browser until she publishes.
3. Publishing sends the changed data files, and any photos, logos and CVs, to `api/publish.js`. It checks and tidies everything (`api/_validate.js`), refuses the change if someone else published in the meantime, and saves it all to the production branch as one commit, using the GitHub token.
4. Vercel sees the commit and rebuilds the site. The portal watches `/assets/data/build.json` and tells her when the change is live, usually within two minutes.

Every published change is a commit, so any of them can be undone with `git revert`. Photos are cropped to 800 by 1000 and logos fitted inside 600 by 300 in her browser before they are sent.

### Set it up (once)

1. **A GitHub token.** On GitHub, signed in as the account that owns this repository (a fine-grained token cannot write to another person's repository, even for a collaborator), go to Settings, Developer settings, Personal access tokens, Fine-grained tokens, and select Generate new token. Name it "REMO website admin". Under Repository access, choose Only select repositories and pick this repository. Under Permissions, Repository permissions, set Contents to Read and write. Set an expiry date and note it: when the token expires, publishing stops until you add a new one. Copy the token. If the token has to come from a collaborator's account instead, use a classic token (Personal access tokens, Tokens (classic)) with the `public_repo` scope, or `repo` if the repository is private.
2. **The settings in Vercel.** In the Vercel project, go to Settings, Environment Variables, and add these for Production:

   | Name | Value |
   | --- | --- |
   | `ADMIN_EMAIL` | The email address she signs in with |
   | `ADMIN_PASSWORD` | Her password: at least 12 characters. Give it to her in person or by phone, not by email |
   | `GITHUB_TOKEN` | The token from step 1 |
   | `GITHUB_BRANCH` | The production branch from Settings, Environments, Production, if it is not `main` |

3. **Redeploy** (Deployments, the latest one, Redeploy), so the new settings apply.
4. Open `/admin` on the live site and sign in. Until the settings are complete, the page says which one is missing.

To change her password, change `ADMIN_PASSWORD` in Vercel and redeploy. That also signs out anyone signed in.

### Try the admin portal on your computer

The portal can run against a copy of the site instead of GitHub. Publishing then writes into the copy and rebuilds it, as Vercel would:

```bash
git worktree add /tmp/remo-copy
```

```bash
ADMIN_LOCAL_DIR=/tmp/remo-copy ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long test password' node tools/admin-dev.mjs
```

Then open <http://localhost:8787/admin>. `ADMIN_LOCAL_DIR` is ignored on Vercel.

### Changing the data by hand

The admin portal is the easy way, but the data files can also be edited directly. Run `npm run build` afterwards and commit the data and the rebuilt pages together.

- **People** (`team.json`): until `consentToPublish` is `true`, only name and role appear anywhere. With consent, the profile drawer and their page show what is filled in: `portrait` (4:5, for example `/assets/img/team/<id>.jpg`), `location`, `bio` (80 to 120 words, third person, approved by the person), `expertise`, `methods` and `sectors` (up to eight tags in all), `selectedAssignments` (up to five), `education`, `languages`, `linkedin` and `cv`. The leadership sentence on Home and About is written from the roles in the Leadership group.
- **Projects** (`projects.json`): `service` is one of the four practice slugs. `context`, `approach`, `findings` and `use` are plain text, with a blank line between paragraphs. The first three with `featured: true` are on Home and at the top of Projects; each practice page shows the first two projects of its service. A country with a map in `assets/img/maps/map-<country>.svg` gets that map on its case page (see Maps). Without `seoTitle` and `seoDescription`, the builder writes them. Publish only what the client has agreed can be public.
- **Clients and partners** (`partners.json`): when a record has `confirmed: true` and at least one assignment, its logo tile opens the popup with the work done together, marked with a green dot. Set `confirmed` only after REMO has confirmed the relationship and the permission to show the logo, and add a quote only with written permission. `showOnHome` puts the logo on Home. `logoWidth` and `logoHeight` are the pixel size of the logo file; a WebP copy next to the logo is used when it exists.
- **Contact details** (`site.json`): used in the footer, the contact bands, the Contact page and the Privacy notice.

## The logo mark

The header, menu and footer use the restored PNG mark from remo.rw, served at its display size of 40 by 40 px. The design brief includes a vector redraw of the mark; it replaces the PNG only once REMO approves it (see CONTENT-NEEDED.md). To switch, replace the `<picture>` inside each `.brand` link with an inline `<svg>` of the approved mark, sized 40 by 40.

## Consultation form

The form in `contact.html` posts to the URL in `FORM_ENDPOINT`, a constant at the top of `assets/js/main.js`, as `multipart/form-data` (so the terms of reference file is included). Any service that accepts a multipart POST and returns a 2xx status works, for example Formspree or Basin. Formspree accepts file uploads only on a paid plan.

- While the request is sending, the button shows a spinner and cannot be pressed again.
- The thank-you panel ("Thanks, we have your request. We usually reply within two working days.") appears only after the endpoint returns a 2xx status.
- If the endpoint is empty, the request fails or the network is down, the visitor sees REMO's email address and phone number, and can copy their answers.
- Without JavaScript, the form is hidden and a note gives REMO's email address instead.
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

It also prints where each label on the About page goes, as percentages of the map's width and height. The labels are HTML, so they use the site's fonts; their positions are set in the `about()` function in `build/build.mjs`.

The maps in use were made with:

| File | Command |
|---|---|
| `east-africa.svg` | `node tools/make-maps.mjs region` |
| `map-rwanda.svg` | `node tools/make-maps.mjs country 646 rwanda 27.5 -3.6 32.5 0.4` |
| `map-rwanda-kigali.svg` | `node tools/make-maps.mjs country 646 rwanda-kigali 27.5 -3.6 32.5 0.4 --pin 30.06,-1.95` |
| `map-somalia.svg` | `node tools/make-maps.mjs country 706 somalia 33.5 -9.5 59 19.5 --size 300x340 --res 50m` |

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
