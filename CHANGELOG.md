# Changelog

## Consultancy findings (branch improvements/consultancy-findings)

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
