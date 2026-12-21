# Changelog

## Project cards with photos, and the Projects page scrolls again

- Fixed: on screens wider than 720 px the Projects page could not be scrolled. A rule meant to stop the page scrolling behind an open popup also caught the filter panel, which sits open in the page on those screens. The rule now applies only while a popup (menu, partner, profile or the phone filter sheet) is actually open.
- The featured project cards on Home and Projects now show the project's image behind the green, with the country map still on top.
- Projects lists all 31 assignments as cards in the same style, two to a row on wide screens and one on phones and tablets. The Service and Country filters work on the cards as they did on the list, and the "Show all" button is no longer needed.

## Header images on project pages

- Each of the 31 project pages now opens with a wide image of a place that fits the assignment, for example tea hills for the Kibeho-Munini resettlement studies and an irrigation canal for the Ndego baseline. The images were generated with Canva's image tool, show no people, and carry the caption "Illustration, not a photo from this assignment".
- The image is also used as the preview when a project page is shared.
- Alt text for each image is in `assets/data/project-images.json`. To replace an image with a real photo, save it over the four files in `assets/img/projects/` (1600 by 800 and 800 by 400, JPEG and WebP) and update the caption in `build/build.mjs`.

## Design refinement and motion

- The contact form now sends with a real POST to the address in `FORM_ENDPOINT` (top of `assets/js/main.js`), including the terms of reference file. The button shows a spinner while it sends, a thank-you panel with a drawn tick replaces the form on success, and an inline message appears if sending fails. Fields that need attention shake once.
- The file and date fields match the other fields, and the chosen file name and size show under the file field.
- "Get directions" opens a Google Maps search for KG 5, Kimihurura, Kigali in a new tab.
- Contact is now in the desktop menu and the footer Company column, so all three menus match.
- The blue hero button is now a white outline button. Blue is no longer used for buttons.
- The email address is set in one place (`site.json`, read by `build/build.mjs`), with a note on switching it to info@remo.rw.
- The hero no longer has the map card, and the photo has less green over it. A strip under the hero shows the year REMO was founded and the number of assignments, clients and partners, and consultants, taken from the site data.
- Section labels above headings now appear only on three home page sections.
- Service icons sit above each title in forest green instead of in a badge on the card edge.
- The VIBE card lists its methods and has its map in the bottom right corner.
- The Somalia map now shows the whole country.
- Team photos share one crop and background.
- Partner logos are grey until hovered or focused, are sized to look equally heavy, and show the number of assignments under each linked logo. Logos without linked work do not react to the pointer.
- The lines above Years and Assignments in the partner popup are gone.
- Project rows show client, country and year in one format.
- On phones the project filters open from a Filter button as a sheet from the bottom of the screen, with an Apply button and a count of active filters.
- About lists the number of assignments in each country.
- Motion: the header shrinks a little and gains a shadow once the page scrolls; a line under the menu slides between links; the hero heading rises in line by line and the photo settles; sections and cards fade in as they come into view; the numbers in the strip count up; the line between the assignment steps draws and the step circles fill; the About map lights each country in turn; the Kigali dot on Contact pulses while on screen; project rows move into place when filters change; the partner popup and the phone menu fade and slide in. All of it is off, or a plain fade, when the device asks for reduced motion.

## Home page order, plain hero on phones and tablets

- The home page now runs: hero, What we do, Clients and partners, then the rest as before, on every screen size.
- On phones and tablets (1080 px wide and under) the hero has no photo: the text, buttons and map sit on plain green. The photo is not downloaded there either, so the page loads faster. On larger screens the hero is unchanged.

## New home hero photo

- The home page hero now uses the photo of a speaker addressing a room of participants (office-04, 2000 by 1125 px). On wide screens the photo is drawn larger and anchored left, so the speaker stands just past the middle, clear of the heading, with the participants to the right. On tablets and phones it is zoomed in on the speaker and the front tables.
- The meeting room photo stays on the Services page.

## Partner logos

- 42 client and partner logos, from the files REMO sent, now show on the Clients and partners page, on the home page and in the popups. Each is trimmed, fitted inside 600 by 300 px and saved as a small PNG, with a WebP copy where that is smaller. SVG files were turned into PNG, so nothing from them runs on the site.
- Light backgrounds around the AFR, NAEB, NEC, RGB and PSF logos are now transparent, so no pale box shows when a tile is highlighted. The same was done for the Mastercard Foundation logo added through the admin portal, which had a checkerboard pattern saved into the image.
- Upright and square logos, such as UNDP and the coat of arms, may now be a little taller (80 px instead of 64 px), so they no longer look smaller than the wide ones.
- Still without a logo, and shown by name: FCDO, Global Affairs Canada, the Swiss Agency for Development and Cooperation, BDF, Ejo Heza, PARIS21, Norwegian People’s Aid, Kvinna till Kvinna Foundation and FCG.

## Clearer publishing errors

- When GitHub refuses the token, the admin portal now says why: the token is not valid or has expired, or it can read the website but not save to it. Before, both showed only "Publishing failed".
- The setup steps in the README now say the fine-grained token must come from the account that owns the repository, with a classic token as the alternative.

## Home hero photo

- The home page hero now uses the meeting room photo as a full background. A green field covers the left half under the heading and fades out past the middle, and the East Africa map card sits where the green meets the photo.
- On tablets and phones the text sits on green and the full photo shows below it, faded in at the top, so the presenter and the room stay in view.
- Between 1081 and 1359 px wide the map card moves to the bottom right, so it no longer covers the end of the introduction.

## Links to each service's assignments, shorter case pages

- Each service page now links to the Projects page already filtered to that service ("All 14 assignments" on Monitoring and evaluation), instead of the full list. A link such as /projects?service=market-research opens the list filtered.
- Case pages list four related assignments instead of six, in compact rows, and the link under them opens all the assignments of the same service.
- On phones, a case page's facts sit in two columns and the country map is left out (the country is in the facts), so the story starts sooner.

## Shorter project lists and photo crops

- The Projects page lists the first eight assignments, with a button to show all 31. Choosing a service or country filter still searches every assignment. Without JavaScript the full list shows.
- The Year filter is removed: most years had one or two assignments, and the 17 buttons made the filters hard to read.
- Project tiles on the Home and Projects pages show the client, the country and the period. The funder, REMO's role and the method stay on the case page.
- A client or partner with more than five assignments shows the first five in its popup, with a button to show the rest.
- When a client or partner logo file is missing, its popup now shows the name in the logo box instead of a broken image.
- About: the team photo now sits under "Who we are", in the empty left column, cropped square. On phones it shows under the mission.
- Services: the meeting room photo is cropped to a shorter band (3:1) on wide screens and 16:10 on phones.

## Logo and photos

- The REMO mark, cut from the logo REMO sent, now shows in the header, the menu and the footer, and is the favicon and the phone icon. The full logo with the name is kept at assets/img/brand/remo-logo.png.
- The two office photos are replaced by the full-size copies REMO sent (1600 px wide), and now appear on the pages: the team around a table on About, under the mission, and the meeting room with a presenter on Services, under the four practices. Each page's sharing image is its own photo.
- The two new photos REMO sent were small previews (under 200 px wide), too small to show; they will go in when the full-size files arrive.

## Page builder in Node

- The pages are now built by build/build.mjs, in Node, instead of the Python builder (build/common.py and build/pages.py, removed). Vercel always has Node, so every deploy and every change published from the admin portal now rebuilds the pages. Before, a build machine without Python published the old pages, and an update would not have gone live.
- The Node builder makes the same pages, byte for byte, as the Python one. This was checked on the current content and on test content with unusual characters, spacing, line endings, long titles and logo sizes.
- Two small fixes: a role written as an abbreviation now takes the right article ("an M&E lead"), and a Google Maps link made from an address containing "&" or quotes is no longer escaped twice. Neither changes the current pages.

## Team profiles and projects from the CVs

- Full profiles for Arthur Byabagambi, Emmanuel Niyonsaba, Benon Karara and Nthati Rose Lesaoana, written from their CVs: biography, expertise, education, languages and selected assignments. Their profiles are now shown in full (consentToPublish), on the Team page popup and on their own pages.
- Arthur's surname is now spelt Byabagambi, as in all four CVs, and his page moved to /team/arthur-byabagambi.
- 27 new case pages from the assignments in Arthur's CV since he joined REMO in June 2013, and the four existing cases filled in with client, funder, period, role and what was done. Three are featured: VIBE, the UN cooperation framework for Rwanda and Somalia's Centennial Vision 2060.
- 42 clients and partners now open "Work we did together", with the assignments from the CV, their years and links to the case pages. Assignments from before June 2013 are left out.
- A case page now lists related assignments (six at first, now four), those of the same service first, with a link to all projects, instead of every other project.
- The CV files themselves are not published: they hold personal phone numbers, email addresses and referees' contact details.

## Admin portal

- New admin portal at /admin. One person signs in with an email and password and can add, edit, reorder or remove team members, projects, and clients and partners, upload photos, logos and CVs, and change the contact details. Changes stay in the browser until she publishes; then the site rebuilds and the portal says when the change is live.
- Publishing saves the change to GitHub as one commit through a token kept in Vercel's settings (api/). The server checks every field, tidies dashes and spaces, accepts uploads only into the photo, logo and CV folders, and refuses a change if someone else published in the meantime.
- The pages are now built from the data by the builder in build/ (npm run build), which Vercel runs on every deploy. Projects and contact details moved out of the code into assets/data/projects.json and site.json, and partners.json gained showOnHome for the home page logos.
- Text that depended on the content is now written from it: the leadership sentence on Home and About, the number of associate consultants, the projects on each practice page (the first two of that service) and the search titles of new case pages. The project lead on Projects and Home, and the Projects search description, are now general so they stay true as projects change.
- Logos use their WebP copy only when it exists. The Team page's person names are now level 3 headings, after its level 2 group headings.
- ADMIN-GUIDE.md explains the portal for the person who uses it; the README explains the setup.

## Menu and team page

- The menu reads Home, About, Services, Projects, Team, Clients and partners, in that order, with the contact button at the end.
- Team has its own page at /team, with leadership and the associate consultants. It used to jump to the bottom of About, so the two menu links went to the same page.
- About keeps a short leadership section with a link to the full team. Each person's page now sits under Team in the breadcrumb and the menu.
- Old links to a person on About (/about#team=<id>) open their profile on the Team page.

## Old remo.rw pieces on every page

- Section labels with a rule now sit above the section headings on every page, not only Home.
- The Services page lists the four practices as outlined service cards with round icon badges, with the typical work under each description.
- The buttons in the contact bands at the foot of each page are lime, to match the header button.

## Colours and pieces from the old remo.rw (branch design/old-site-colours)

- Colours from the old site: its deep green (#094D1C) for the hero and dark bands, a darker shade for the footer and map cards, its light grey (#F5F5F7) in place of the sage sections, and its icon green (#006C48) for labels and icons. The maps are redrawn in the new greens.
- The header button is now lime, as on the old site, and the home hero's second button is the logo blue.
- Home: the practices are outlined service cards with a round icon badge on the top edge, using the old site's icons. Small green labels with a rule sit above the home section headings.
- The current menu link is green and underlined.
- Everything else stays as it was: layout, pages, copy, dialogs, filters, maps, form and photos.

## Real maps and fresh files

- The dot maps are replaced by vector outline maps with real country borders and lakes, from Natural Earth. Rwanda, Uganda, Kenya and Burundi are lit in lime, and the Kigali office is marked. The About map names the four countries and their neighbours.
- Stylesheet and script links carry a version, so browsers load new files after each change (`tools/stamp-assets.mjs`).
- Light sections alternate between white and a fresh sage green (#EAF2E3), which replaces the old grey mist.
- The three office photographs are in place, taken from the design brief pack (1456 px wide). The originals from remo.rw will be sharper.

## Counted in the field (branch design/counted-in-the-field)

This replaces the "REMO brand restored" design, following the design brief of 5 December 2026.

### Foundations
- Design tokens in `assets/css/tokens.css`, loaded before the stylesheet: forest, REMO green, lime, mist, ink and muted, with the motion timings. Lime is used only for primary buttons, the lit countries on the maps and focus rings on forest.
- Manrope for headings and Inter for text, self-hosted from Fontsource 5.3.0 and preloaded. Open Sans is removed with its licence.
- The dot maps are generated from Natural Earth boundaries by `tools/make-maps.mjs`: East Africa with Rwanda, Burundi, Uganda and Kenya lit, Rwanda, Rwanda with Kigali marked, and Somalia. The old hand-made map is removed.
- Cross-document page transitions: the page cross-fades while the header stays still.

### Components
- A new stylesheet built from the component kit only: header and full-screen mobile menu, home and inner page heroes, the 4 / 8 split, register rows with a circular arrow that fills lime on hover, case tiles with location maps, logo tiles, person tiles, numbered steps, fact columns, the contact band and the footer with the footprint map.
- Removed: eyebrows above headings, tick lists, proof cards, the vision quote, the jump bars, scroll reveals and the dropdown menus.

### Pages
- Home: split hero with the office photograph and the map card, whose four countries light up one after another on arrival; clients and partners; what we do; selected work in a forest mosaic; how an assignment runs; the people who lead the work; contact band.
- About: who we are with the vision and mission, where we work on a large labelled map, and the whole team as person tiles. "How an assignment runs" moved to Home.
- Each person has a page at `/team/<id>`, made from `team.json` by `tools/build-team.mjs`.
- Each practice has its own page at `/services/<practice>` with the questions clients bring, the methods and, where confirmed, its assignments. Old links to `/services#<practice>` and the old article addresses go to these pages.
- Projects: a featured mosaic, then all assignments with service and country filters that work in place.
- Case pages: a fact column with the location map, and the other assignments.
- Clients and partners: category filters and full-colour logo tiles.
- Contact: the form beside the office details and a map of Rwanda with Kigali marked.
- A 404 page with the map and links to Home, Projects and Contact.

### Interactions
- Partner popup: an organisation with confirmed work opens a dialog listing it, with previous and next inside the current filter. The logo travels from the tile into the dialog. None is live yet, because no relationship has been confirmed.
- Profile drawer: a person tile opens a drawer from the right with the portrait travelling into it. Until a person consents, it shows only their name, role and a link to their page.
- Both dialogs use the native `<dialog>` element, close with Escape, the close button or the backdrop, return focus to the tile, keep the page behind still and open from links such as `/partners#partner=undp` and `/about#team=<id>`. On phones the popup is a bottom sheet and the drawer fills the screen.
- With reduced motion set, nothing moves and everything still works. Without View Transitions, CSS keyframes are used instead.

### Still missing
- The photographs, logos, the REMO mark and the favicon: remo.rw could not be reached from the environment used for this work, so `tools/fetch-images.py` has not been run. It now also fits image sizes on the new pages and in `partners.json`.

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
