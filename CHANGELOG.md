# Changelog

## REMO brand restored (branch design/restore-remo-brand)

- Colours now follow remo.rw: deep green #0B4E1A, lime #88CD2C and blue #2DA0F3, on white and light grey. The beige page, the dark forest green and the pale lime are gone. Lime buttons carry deep green text, and blue is not used for text.
- Headings use Open Sans and text uses Inter, self-hosted. Source Serif 4 and Schibsted Grotesk are removed, with their files and licences. Line heights are 1.15 or more for headings and 1.6 for text.
- Sections alternate white and light grey, with one deep green band on Home and About, and a light green block for the Home contact prompt and the Contact form. The About quality section, still hidden, is set to light green too.
- The Home hero is a full-width office photograph with a deep green gradient behind the text. On narrow screens the green covers the whole photograph so the text stays readable.
- Home has a contact prompt at the end and short labels above three section titles.
- Inner page heroes, the header and the footer use deep green, white and lime. The active navigation item has a lime underline.
- Buttons are pill-shaped. Project rows, team profiles and logo tiles are white cards with 16 px corners and no shadow. Logos are shown in colour and sized by their proportions.
- Form fields have 10 px corners and a lime focus ring.
- The East Africa map uses the new lime.
- The photographs, logos and icons are still missing: remo.rw could not be reached from the environment used for this work, so `tools/fetch-images.py` has not been run.

## Consultancy findings (branch improvements/consultancy-findings)

### Design
- Home has one still photograph beside the headline instead of a three-image slideshow with a dark overlay. The headline, text and buttons sit on the page colour and appear at once, without animation. The map card and the row of practice links under the hero are gone; "What we do" lists the practices.
- Inner page heroes are about half their previous height. The background lines and the corner map are gone, and the facts on About, Partners and the case pages sit in one row.
- Primary buttons are forest green. Lime is kept for small accents on dark backgrounds (the eyebrow on case pages, links and focus rings in dark areas, the arrow in a forest button). The call to action at the foot of each page is a ruled band on the page colour instead of a lime panel with a map.
- The dot map appears on About and on Contact only. On Contact it is hidden below 900 px wide.
- Removed the staggered reveals on the contact details and the curtain reveal on the Home photograph. Sections still fade in once as they scroll into view, except when reduced motion is set.
- Removed the shadows under the header and the dropdown menus; a hairline rule remains.
- Images that fail to load leave a plain panel instead of the map pattern.
- Added styles for an SVG wordmark in the header and footer. README.md explains how to swap it in.
- Removed about 170 unused selectors from the stylesheet, and the slideshow script.

### Copy
- Rewrote the copy on every page in British English, without the phrases the copy standard rules out and without dashes.
- Home opens with what REMO does, for whom, where and since when. Its two buttons are "Discuss an assignment" and "See our work".
- "Why REMO" on Home is three statements, each tied to a fact on the site: the founding year, the 51 organisations on the clients and partners page, and the named team on About.
- Each page ends with its own call to action. Projects and the case pages ask for terms of reference.
- "Request a consultation" appears only in the header. Each page has one other contact link at most.
- Unpublished the article "Why monitoring and evaluation matters". It had no author. Removed the News page and the News link from the menu and footer. Their addresses redirect to Home and to the monitoring and evaluation section of Services.
- The page heroes on Contact and the privacy notice use the same layout as the other inner pages.

### Structure
- Each project has a case page under `/projects/`, with slots for client, funder, location, period, role, question, methods, deliverables, use of findings and practice lead. Only confirmed fields are shown.
- Projects is now an assignment table that links to the case pages.
- Clients are separated from consortium and subcontracting partners and regrouped. World Vision, VSO and Norwegian People's Aid sit with international NGOs, Unilever with the private sector, and AFR with Rwandan organisations.
- Services list, for each practice, the questions clients bring, the methods and example assignments. Baselines, midlines and endlines have their own section. Project planning has become programme design and management (theory of change, results frameworks, workplans).
- About carries the rewritten vision and mission and the one copy of "How an assignment runs". The copies on Home, Services and Projects are gone. History, quality assurance and company details are in place but hidden until REMO supplies them.
- Team members use a profile layout with monograms and hidden slots for expertise, qualifications and languages.
- The footer drops the slogan and the second call to action, and links to the privacy notice.
- `.vercelignore` keeps the tools and the Markdown notes off the public site.

### Launch foundations
- Pages are served at clean addresses (`/about`, `/services`) and `vercel.json` redirects the old WordPress addresses to them.
- Canonical URLs, Open Graph URLs, structured data and share links use `https://remo.rw`. Every page carries `noindex` until launch.
- Added `robots.txt`, `sitemap.xml` and a favicon link.
- Images now load from `assets/img/` (photos, logos, brand, maps), with WebP and a JPEG or PNG fallback. `tools/fetch-images.py` copies them from the WordPress media library and corrects their dimensions. The photos are declared at their real 1600 × 900 size.
- Titles are under 60 characters and lead with the key term. Descriptions are 150 to 160 characters. About and Services each use a different office photo as their share image.
- Fixed the heading levels of the method steps on Projects.
- Added `.htmlvalidate.json` and `.stylelintrc.json` so the checks can be repeated.

### Consultation form
- The form posts to the address in `data-endpoint`. It thanks the visitor only after the endpoint confirms receipt. If sending fails, it shows the email address and phone number. Without JavaScript it falls back to email.
- Added optional fields for a deadline and a terms of reference file (PDF or Word, up to 5 MB).
- Service links preselect the service in the form.
- Added a privacy notice, linked under the form and in the footer.
- Removed the Google Maps embed, which searched for the street rather than the office. The address and a directions link remain.
- The Home page now has a contact band instead of a second copy of the form.

### Credibility
- Removed stock photographs, including the globe image used for the Volcanoes National Park study. Article cards are now text-only.
- Removed the 21 and 22 December 2025 dates from the projects. They were WordPress publishing dates, not project dates. A hidden slot shows the real period once it is supplied.
- Removed the "Real impact stories" from the article, the two articles that only exist on WordPress, and the vision quote and commitments block from Home.
- Labelled the Trócaire logo and listed every unconfirmed logo in CONTENT-NEEDED.md.

## Earlier work

- **Redesign (branch claude/peaceful-gauss-halk4w).**
  - Editorial layout with a serif display face, self-hosted fonts and a token-based colour palette.
  - Restrained scroll motion that respects reduced-motion settings.
  - Accessibility fixes: skip link, labelled fields, focus management, contrast and honest form wording.
- **Baseline.** The site as supplied, committed unchanged.
