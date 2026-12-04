# Research Moguls (REMO): website

A static, multi-page website for Research Moguls (REMO), a research, monitoring and evaluation, and advisory consultancy based in Kigali and working across Rwanda, Uganda, Kenya and Burundi.

It is plain HTML, CSS and JavaScript. There is no framework, no build step and no package dependencies.

## Structure

```
index.html                  Home
about.html                  Who we are (vision, mission, presence, team)
services.html               Services (four practice areas)
projects.html               Projects
partners.html               Partners (51 organisations in 6 categories)
news.html                   News & insights
news-why-me-matters.html    Article: why M&E matters
contact.html                Contact details, consultation form, office map
assets/css/styles.css       Shared stylesheet (design tokens at the top)
assets/js/main.js           Shared script (progressive enhancement only)
assets/fonts/               Self-hosted Schibsted Grotesk + Source Serif 4 (SIL OFL 1.1)
assets/img/east-africa-dots.svg   Dot-matrix map of East Africa
```

## Run locally

Serve the folder over HTTP from the project root:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

Opening the files directly (`file://`) mostly works, but browsers block the self-hosted web fonts over `file://`, so the pages fall back to system fonts. Use a local server to see the real typography.

## Deploying

The site is ready for any static host: upload the whole folder with `index.html` at the web root and keep `assets/` beside the HTML files. There is nothing to build.

**Current status.** No hosting provider or deployment workflow is configured in this repository. There is no Netlify, Vercel or GitHub Pages configuration, and no CI. The work is pushed to GitHub, but it is not published anywhere. Decide the items below before this replaces anything live.

### Before going live: decisions for the site owner

1. **The live domain runs WordPress.** Canonical URLs, Open Graph URLs and structured data point to `https://remo.rw/…` using WordPress-style paths (for example `/who-we-are/`, `/services/`). This package uses file names (`about.html`, `services.html`). If this static site replaces the WordPress site at remo.rw, do one of the following:
   - configure the host to serve these files at the existing paths (rewrites or redirects from `/who-we-are/` to `about.html`, and so on), **or**
   - update every `<link rel="canonical">`, `og:url` and JSON-LD `url` to the new addresses.

   Do not deploy over the WordPress installation until this is settled.
2. **Images, logos and favicons are hotlinked from the WordPress media library** (`https://remo.rw/wp-content/uploads/…`). If WordPress is removed, they will disappear. Download them into `assets/img/` and update the `src` attributes first. The site degrades gracefully if they fail to load (see below), but it should not ship that way.
3. **Two articles live only on WordPress.** On the home and news pages, "Building Stronger Institutions…" and "The Power of Evidence-Based Research…" link to remo.rw and are labelled "Read on remo.rw". Port them, or keep WordPress reachable for them.
4. **The contact form has no backend** (see the next section).
5. **Sitemap and robots.txt** are not included, because the final URL structure depends on decision 1. Add them once the URLs are final.

## Contact form

There is no server, so the form does not send anything by itself. After validation it opens the visitor's own email app with a pre-filled message to `info@researchmogulsea.com`. The visitor still has to press Send. The page says this before and after submitting, and offers "Open email again", "Copy message" and "Start over". Without JavaScript, a note shows the email address and phone number instead.

To receive submissions directly, connect a form service or endpoint (for example Formspree, Netlify Forms or your own API). Then:

1. Add `action` and `method` to the `<form>` elements in `index.html` and `contact.html`.
2. In `assets/js/main.js`, in the "Consultation forms" block, replace the `mailto:` hand-off with a `fetch()` POST.
3. Change the success text to a real "Request sent" confirmation only after the endpoint has been tested.

## How the front end works

- **Design tokens** (colour, type, spacing, radii, motion) are the CSS custom properties at the top of `styles.css`.
- **Typography:** Source Serif 4 for headings and long-form reading, and Schibsted Grotesk for interface and body text. Both are self-hosted and preloaded, with metric-adjusted fallbacks to limit layout shift.
- **Motion:**
  - Elements marked `data-reveal` fade and rise into view once, triggered by an `IntersectionObserver`. `data-reveal="media"` lifts a curtain off an image.
  - `data-reveal-group` staggers the children of an element.
  - Content is only hidden once JavaScript has loaded (`html.js`). An inline guard un-hides everything if `main.js` fails.
  - With `prefers-reduced-motion: reduce`, nothing is hidden, animated or auto-advanced.
- **Home slideshow:** advances every 7 seconds with a single timer. It pauses when the tab is hidden or the hero is off-screen, and has a visible pause/play button.
- **In-page navigation:** `data-spy` on a `.jump` nav (services, partners) highlights the section in view. The article table of contents works the same way.
- **Image fallbacks:** a remote image that fails is hidden. Its frame shows the brand dot-map surface, and partner logos show the organisation name.

## Content notes

- Team photos are not available, so monograms stand in. Replace them with portraits when they exist.
- Several partner logo entries carry `<!-- VERIFY -->` comments inherited from the source. Confirm the logo files and organisation names.
- Testimonials on the old site were placeholder text and are intentionally not reproduced.
