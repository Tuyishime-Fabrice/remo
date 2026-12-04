# Changelog

## 2026-12-04: Design, motion and accessibility upgrade

The baseline is the supplied static site, committed unchanged as the first commit.

### Design
- Moved to an editorial, institutional art direction: full-bleed sections with hairline rules instead of floating rounded panels; square-cornered buttons, cards and media; restrained use of lime as an accent.
- Introduced a serif display face (Source Serif 4) for headings, statements, figures and article text, paired with the existing Schibsted Grotesk for interface and body copy.
- Refined the palette into tokens: a warmer off-white page, a stone alternate band, an ink and muted text scale, and line colours. Added an input-border colour that meets 3:1 contrast.
- Home:
  - New hero with a serif headline and a numbered practice index along the bottom.
  - The bento service cards became a ruled, numbered practice index.
  - Facts became large serif figures.
  - Project, partner, commitment and insight sections were restyled.
  - Every section has a short numbered label.
- Inner pages:
  - A consistent page hero with breadcrumb and a stacked fact list.
  - Numbered service and partner sections with sticky headings.
  - A sticky in-page tab bar on Services and Partners.
  - Ruled project, team and method layouts.
  - Calmer long-form article typography.
- Added a footer statement and CTA. Removed duplicated inline styles in favour of classes.
- On the services page, the CTA no longer links to the page itself; it now points to projects.

### Motion
- Small motion system: shared durations and easings, and transform/opacity-only transitions.
- Scroll reveals use a single `IntersectionObserver` with gentle sibling staggers. Image reveals use a lifting curtain, so lazy loading is unaffected.
- Home slideshow:
  - Uses one timer, which fixes the original's timer multiplying on tab switches.
  - Pauses when the tab is hidden or the hero is scrolled away.
  - Shows a progress indicator and a pause/play button.
- Refined hover and focus states: underline draws on navigation, arrows nudge on buttons and rows, and the dropdown and mobile menu fade and slide.
- The header gains a hairline and soft shadow once the page scrolls, detected by an observer instead of a scroll listener.
- `prefers-reduced-motion` is respected everywhere. Nothing is hidden or animated, there is no smooth scrolling, and the slideshow does not auto-advance.

### Responsiveness
- Checked at 1440, 1280, 768, 390 and 360 px with no horizontal overflow.
- Full-screen mobile menu with large tap targets and a page-scroll lock; it closes on Escape, on an outside click and on breakpoint change.
- Layouts reflow deliberately at each breakpoint: hero index, practice rows, facts, team, method steps, logo walls, article layout and contact form.

### Accessibility
- **Contact form:**
  - A single polite status summary replaces many `role="alert"` regions.
  - Focus moves to the first invalid field.
  - There is a `<noscript>` fallback with email and phone.
- **Honest form outcome:** the success state no longer says "Request sent". The form opens a pre-filled email and explains that nothing is sent until the visitor presses Send.
- Copy-link now reports real success or failure (the original always claimed success) and announces the result.
- External links that open new tabs say so to screen readers. Links to articles hosted on WordPress are labelled "Read on remo.rw".
- Fixed heading order on the projects page, plus invalid markup (`address` inside `strong`) and a misused `aria-label`.
- Visible focus rings throughout, and a skip link that slides in.
- Contrast checked for all text and token pairs (AA). The hero practice bar background is strengthened.
- Broken remote images no longer show broken-image icons or alt-text boxes; frames fall back to a brand surface and partner logos to names.

### Technical
- Self-hosted fonts (SIL OFL, licence files included) with preloading and metric-matched fallbacks; the Google Fonts dependency is removed.
- Rewrote `main.js` as dependency-free progressive enhancement. A head guard keeps content visible if the script fails.
- HTML validates with html-validate (recommended preset, stylistic rules off), CSS passes stylelint-config-standard (ordering rules off), and there are no console errors on any page.
- Added `README.md` (local run, deployment status, pre-launch decisions, form backend options) and this changelog.
