# Content needed from REMO

This file lists facts, files and permissions the website needs and does not yet have. Nothing here is shown on the site until REMO supplies it. Sections that need these facts have been left out of the pages altogether, not hidden. Partner popups and full team profiles switch on from the data files in `assets/data/` (see README.md, "Showing only confirmed content").

Status values: **Needed** (not yet supplied), **Supplied** (received, not yet on the site), **Published** (on the site). Within each table, the newest items are first.

## Site-wide

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Typefaces | All pages | Approve Manrope for headings and Inter for text, as the design brief proposes. Both are open-source (SIL Open Font License) and self-hosted. | They replace Open Sans across the site. | Needed |
| Image files | All pages | Done in December 2026: the REMO mark in the header, menu and footer, the favicon and the phone icons, all cut from the logo REMO sent; and the two office photos used on About and Services, now at full size (1600 px). Still needed: the original of the home page photo (office-01, now 1456 px wide), full-size copies of the two new photos REMO sent as small previews (a room of people at laptops, and three people at laptops by a window), and the logos of nine organisations: FCDO, Global Affairs Canada, the Swiss Agency for Development and Cooperation, BDF, Ejo Heza, PARIS21, Norwegian People’s Aid, Kvinna till Kvinna Foundation and FCG (42 logos REMO sent in December 2026 are in). Alternatively run `python3 tools/fetch-images.py` on a machine that can reach remo.rw. | Until then those nine organisations show as names. | Partly done |
| Founding year | About hero, Home, structured data | Confirm that REMO was founded in 2007, ideally with the registration date. | The year appears in several places and underpins the "since 2007" statements. | Needed |
| Countries of operation | About, Where we work; Home | Confirm that REMO has carried out assignments in Uganda, Kenya and Burundi, with one example for each. Say whether REMO has an office or registered entity in any of them. The site now says "has carried out assignments in", not "has operations in". | "Operations" suggests offices. A reviewer may check. | Needed |
| Email domain | All pages, Contact, form fallback | Decide on the public address. The site uses info@researchmogulsea.com, which does not match the remo.rw domain. We recommend an address such as info@remo.rw, with the old address forwarding to it. | A mismatched domain looks like a different organisation and can trip spam filters. | Needed |
| Logo mark: approve the vector redraw | Header, menu and footer | Approve the vector redraw of the REMO mark in the design brief (`prototype/index.html`, symbol `remo-mark`: four bars inside an elliptical lens with a handle), or send the original artwork from REMO's designer. Until one of these arrives the site keeps the restored PNG mark from remo.rw, served at its display size (40 by 40 px). | The only logo file on remo.rw is a blurred 512 by 512 photograph of printed artwork. A vector mark stays sharp at every size. | Needed |
| Wordmark as SVG | Header and footer | The REMO logo as an SVG file (not redrawn: the original artwork from the designer). The header and footer are ready to take it: README.md, "Replace the logo with the SVG wordmark", gives the steps. | A vector logo stays sharp at every size and loads faster than a PNG. | Needed |
| Testimonials | Home | Two or three short quotes from named clients, with written permission to publish the name, title and organisation. The old site's testimonials were placeholder text and have been removed. | Third-party statements carry more weight than REMO's own claims. | Needed |
| Photo descriptions and captions | Home, hero | Confirm what the office photo shows and that the caption "REMO office, Kigali" is right, so that the alt text ("REMO consultants working at a shared table in the office") and caption are accurate. | Screen-reader users rely on the description, and a caption is a statement of fact. | Needed |
| Search engine indexing | All pages | At launch, remove the `X-Robots-Tag: noindex` header from `vercel.json`. Lighthouse SEO scores 69 with it and 100 without it. | Until then search engines will not list the site. | Needed |

## Home

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Vision statement | Home, former "Our vision" quote | Removed from Home. The vision now appears on About only. | The same statement was repeated on two pages. | Published |
| Fieldwork photography | Home, Selected work; Projects; case pages | REMO's own photographs of fieldwork, workshops or the team, cleared for publication. The design brief asks for one per case page. Until they arrive, case tiles use location maps, and the FSDS tile uses a plain forest panel because its country is not confirmed. | Stock images of strangers undermine a firm whose product is first-hand evidence. | Needed |

## About

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Vision and mission wording | About, Vision and mission | Approve the rewritten vision and mission, or supply REMO's preferred wording without the phrases the copy standard rules out. | These are REMO's own statements of purpose. | Needed |
| How we assure quality | About, left out | A short description of what REMO actually does: field supervision and spot checks, back-checks (for example the share of interviews re-contacted), data checks during collection, review of reports before delivery, ethics approval, and data protection. | Procurement panels score quality assurance. It must describe real practice, so it has not been written for you. | Needed |
| History | About, left out | A short history of about 120 words with dated milestones: founding, first assignments outside Rwanda, notable contracts, changes of name or structure. | A timeline shows continuity and track record. | Needed |
| Company details | About, left out; footer | Legal name, RDB registration number, TIN and registered office. | Procurement teams check these before contracting. | Needed |
| Team details and consent | About, Team; profile drawer; `/team/<id>` pages | For each person: written consent to publish (`consentToPublish` in `assets/data/team.json`), their correct title, a biography of 60 to 90 words, areas of expertise, methods, sectors, education, languages, location, up to five selected assignments with their role and year, and LinkedIn or CV links if wanted. Confirm that each associate is still working with REMO. Until consent is recorded, the drawer and the person's page show only name and role. | Names were carried over from the old site. Publishing a person's details needs their consent. | Needed |
| Team portraits | About, Team; Home, The people who lead the work | Head-and-shoulders photographs of each person (4:5, at least 800 by 1000 px), with consent. Monograms stand in until then. | Named experts with faces are more credible than initials. | Needed |

## Services

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Practice leads | Each practice page, left out | The name of the person who leads each practice. | Clients want to know who will be responsible for their work. | Needed |
| Example assignments | Practice pages for Market research and Programme design and management | Two confirmed assignments for each, with permission to name the client. Monitoring and evaluation shows one (Volcanoes National Park). Consultancy and advisory shows two (FSDS and Rwanda ACE). Confirm that these belong to those practices. | Examples are the strongest evidence that a service is real. | Needed |
| Sectors | Services, every practice | The sectors REMO has worked in for each practice (for example health, agriculture, governance, finance), backed by assignments. Not shown until confirmed. | Clients look for experience in their own sector. | Needed |
| Policy, strategy and economic analysis | Services | Confirm whether REMO offers this as a practice. The FSDS, Somalia and ACE assignments suggest it does. Not added until confirmed. | It may be REMO's strongest practice and is currently hidden inside "Consultancy and advisory". | Needed |
| Programme design scope | Services, Programme design and management | Confirm that REMO provides theory of change, results frameworks and workplans, as the consultancy findings recommended. | The practice has been rewritten from "Project planning and management" on that basis. | Needed |

## Projects and case pages

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Case details | Each case page | For each of the four assignments: client, funder, location, period, REMO's role (lead, partner or subcontractor), the question the study answered, methods and sample, deliverables, how the findings were used, and the practice lead. Also permission from the client to publish. | The case pages currently show only the title, type of work and location. | Needed |
| Assignment periods | Home, Projects and case pages | Start and end year for each assignment, for example "2024 to 2025". The previous dates (21 and 22 December 2025) were WordPress publishing dates, not assignment dates, and have been removed. | Readers judge relevance by how recent the work is. | Needed |
| FSDS location and client | Projects, Financial Sector Development Strategy | The country and the client (for example the ministry that commissioned it). The location cell is empty until then. | The site does not say which country's strategy this is. | Needed |
| Somalia assignment | Projects, Shaping Somalia's Long-Term Development Vision | Confirm REMO's role in this assignment, who the client was, and that it may be published. | It is the only assignment outside the four countries REMO lists, so readers will ask about it. | Needed |
| Volcanoes National Park image | Home and Projects | A photograph from the assignment itself, cleared for publication, if one exists. The stock globe image has been removed. | The stock image did not show the park or the work. | Needed |

## Clients and partners

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Relationship and work for each organisation | Clients and partners; Home; partner popup | For each of the 51 organisations: was it a client (REMO was contracted by it), a consortium partner, or a firm REMO subcontracted to; the years of the relationship; the assignments done together; and, if wanted, a quoted statement with the speaker's name and written permission. Record them in `assets/data/partners.json` and set `confirmed` to true. A logo opens its popup only once it is confirmed: none does yet. | Listing a consortium partner as a client overstates REMO's track record. | Needed |
| Logo permissions | Clients and partners; Home, Selected clients and partners | Confirmation that REMO may show each organisation's logo. Some organisations, particularly UN agencies and government bodies, restrict logo use. Where permission is not given, the name can be shown instead. | Unapproved logo use can breach the organisation's brand rules. | Needed |
| Trócaire | Clients and partners, International NGOs and foundations | Confirm that the logo file `new_logo_b` is Trócaire and that REMO has worked with Trócaire. It was unlabelled on the old site. | An unlabelled logo cannot be verified. | Done: REMO sent the logo files in December 2026 |
| Jali | Clients and partners, Private sector | Confirm the organisation's full name and sector, and that the file `images-9-1.png` exists in the WordPress media library. | The name was not labelled on the old site and the file name was inferred. | Needed |
| CIDT | Clients and partners, Research and consulting firms | Confirm the organisation's full name. | The name was not labelled on the old site. | Needed |
| Swiss Agency for Development and Cooperation | Clients and partners, Donors and development agencies | Confirm that `images-6.png` is the SDC logo. | The name was not labelled on the old site. | Needed |
| Logo files inferred from the saved page | Clients and partners | Confirm these files exist in the WordPress media library: `UNFPA_logo.svg`, `International_Organization_for_Migration_logo.svg`, `DFAT.gif`, `African_Wildlife_Foundation_logo.svg`, `rgb_logo.jpg`, `images-9-1.png`. | If a file does not exist, the page shows the organisation's name instead of the logo. | Done: REMO sent the logo files in December 2026 |

## Articles

The News page and its one article have been taken down. Their addresses redirect to Home and to the monitoring and evaluation section of Services. The article text is in the git history (`news-why-me-matters.html` before the commit "Rewrite site copy and unpublish the unsigned article").

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Author for "Why monitoring and evaluation matters" | Article, unpublished | A named REMO practitioner willing to sign it, who rewrites it from their own work: one assignment (with the client's permission), what was measured, what was found and what changed. Without an author it stays unpublished. | An unsigned general article adds nothing a procurement reviewer can check. A signed practitioner piece shows who REMO's experts are. | Needed |
| "Real impact stories" claims | Article, removed section | To restore them, confirm each assignment, its year and REMO's role, and get the client's permission: Rwanda Governance Board (evaluation of decentralisation frameworks); UNICEF and WHO (child protection and community health programmes); MINAGRI (agricultural extension and value chain research). Confirmed items can become case pages instead. | Unsourced client claims are the first thing a procurement reviewer checks. | Needed |
| Two WordPress-only articles | Former News page | The full text of "Building Stronger Institutions Through Monitoring & Evaluation (M&E)" and "The Power of Evidence-Based Research in Driving Sustainable Development in East Africa", with an author, if they should be kept. Their old addresses now redirect to the monitoring and evaluation section of Services. | Links to pages that will stop existing when WordPress is retired. | Needed |

## Contact

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Form endpoint | Contact, consultation form | Choose a form-handling service (for example Formspree, Basin or REMO's own server) and put its endpoint URL in `FORM_ENDPOINT` at the top of `assets/js/main.js`. It must accept multipart uploads up to 5 MB and return a 2xx status on success. Until it is set, the form tells visitors it could not send their request and gives the email address and phone number. | Without it the form cannot deliver anything. | Needed |
| Location maps for new projects | Projects and case pages | For each new assignment, the country and, if it should be marked, the place. A map is generated with `tools/make-maps.mjs` (README.md, "Maps"). | Case tiles use the map in place of a photograph. | Needed |
| Office map pin | Contact, Office | The exact Google Maps pin (share link or coordinates) for the office. The map embed has been removed because it searched for the street rather than showing the office. The address and a directions link remain. | A map pointing at the wrong building costs visitors time. | Needed |

## Privacy notice

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Retention and handling | Privacy notice, all sections | Confirm that the notice describes REMO's practice: who reads enquiries, how long they are kept, and that no mailing list is used. Name the form-handling service once it is chosen. | The notice is a statement REMO must be able to stand behind. | Needed |

## Footer

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Capability statement | Footer, all pages | A capability statement as a PDF, if REMO has one. It will be linked from the footer. | Procurement teams often ask for one before shortlisting. | Needed |
| Registration line | Footer, all pages | Legal name and RDB registration number (see About, Company details). They will appear in the footer once confirmed. | Shows the firm is registered. | Needed |
| Social profiles | Footer, all pages | The exact URL of REMO's LinkedIn company page, and of any other profile REMO keeps up to date. The old site linked every icon to "#". | Broken social links suggest an inactive firm. | Needed |
