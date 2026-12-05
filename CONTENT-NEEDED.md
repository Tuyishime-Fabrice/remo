# Content needed from REMO

This file lists facts, files and permissions the website needs and does not yet have. Nothing here is shown on the site until REMO supplies it. Many items already have a hidden slot in the HTML (see "Hidden slots" in README.md).

Status values: **Needed** (not yet supplied), **Supplied** (received, not yet on the site), **Published** (on the site). Within each table, the newest items are first.

## Site-wide

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Image files | All pages | Run `python3 tools/fetch-images.py` on a machine that can reach remo.rw, then commit `assets/img/` and `favicon.ico`. This environment could not reach remo.rw. Alternatively, send the original files: the three office photos (PXL_20260205_091442690, _122322079 and _091512281), the REMO mark, the square icon and the 51 partner logos. | Until then every photo and logo is missing and the favicon returns 404. | Needed |
| Founding year | About hero, Home, structured data | Confirm that REMO was founded in 2007, ideally with the registration date. | The year appears in several places and underpins the "since 2007" statements. | Needed |
| Countries of operation | About, Where we work; Home | Confirm that REMO has carried out assignments in Uganda, Kenya and Burundi, with one example for each. Say whether REMO has an office or registered entity in any of them. The site now says "has carried out assignments in", not "has operations in". | "Operations" suggests offices. A reviewer may check. | Needed |
| Email domain | All pages, Contact, form fallback | Decide on the public address. The site uses info@researchmogulsea.com, which does not match the remo.rw domain. We recommend an address such as info@remo.rw, with the old address forwarding to it. | A mismatched domain looks like a different organisation and can trip spam filters. | Needed |
| Logo mark: approve the vector redraw | Header, menu and footer | Approve the vector redraw of the REMO mark in the design brief (`prototype/index.html`, symbol `remo-mark`: four bars inside an elliptical lens with a handle), or send the original artwork from REMO's designer. Until one of these arrives the site keeps the restored PNG mark from remo.rw, served at its display size (40 by 40 px). | The only logo file on remo.rw is a blurred 512 by 512 photograph of printed artwork. A vector mark stays sharp at every size. | Needed |
| Wordmark as SVG | Header and footer | The REMO logo as an SVG file (not redrawn: the original artwork from the designer). The header and footer are ready to take it: README.md, "Replace the logo with the SVG wordmark", gives the steps. | A vector logo stays sharp at every size and loads faster than a PNG. | Needed |
| Testimonials | Home | Two or three short quotes from named clients, with written permission to publish the name, title and organisation. The old site's testimonials were placeholder text and have been removed. | Third-party statements carry more weight than REMO's own claims. | Needed |
| Photo descriptions | Home, hero and Why REMO | Confirm what each office photo shows, so that the alt text describes it accurately. The current text, "REMO consultants working together" and "REMO team members during a working session", was carried over from the supplied site. | Screen-reader users rely on the description. | Needed |

## Home

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| "Why REMO" statements | Home, Why REMO | Each statement rests on a fact listed elsewhere in this file: the founding year (Site-wide), the client and partner relationships (Clients and partners) and the team consent (About). If any of these changes, change the statement too. | A claim on Home must hold up when a reader checks it. | Needed |
| Vision statement | Home, former "Our vision" quote | Removed from Home. The vision now appears on About only. | The same statement was repeated on two pages. | Published |
| Photography for assignments | Home, Recent assignments; Projects | REMO's own photographs of fieldwork, workshops or the team, if image-led listings are wanted. Stock photos have been removed and the listings are text-only. | Stock images of strangers undermine a firm whose product is first-hand evidence. | Needed |

## About

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Vision and mission wording | About, Vision and mission | Approve the rewritten vision and mission, or supply REMO's preferred wording without the phrases the copy standard rules out. | These are REMO's own statements of purpose. | Needed |
| How we assure quality | About, hidden section "How we assure quality" | A short description of what REMO actually does: field supervision and spot checks, back-checks (for example the share of interviews re-contacted), data checks during collection, review of reports before delivery, ethics approval, and data protection. | Procurement panels score quality assurance. It must describe real practice, so it has not been written for you. | Needed |
| History | About, hidden section "History" | Dated milestones: founding, first assignments outside Rwanda, notable contracts, changes of name or structure. 2007 is already in place. | A timeline shows continuity and track record. | Needed |
| Company details | About, hidden section "Company details"; footer | Legal name, RDB registration number, TIN and registered office. | Procurement teams check these before contracting. | Needed |
| Team details and consent | About, Team | For each person: written consent to be listed, their correct title, areas of expertise, highest qualification and languages. Confirm that each associate is still working with REMO. | Names were carried over from the old site. Publishing a person's details needs their consent. | Needed |
| Team portraits | About, Team | Head-and-shoulders photographs of each person, with consent. Monograms stand in until then. | Named experts with faces are more credible than initials. | Needed |

## Services

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Practice leads | Services, every practice (hidden slot) | The name of the person who leads each practice. | Clients want to know who will be responsible for their work. | Needed |
| Example assignments | Services, Market research and Programme design and management (hidden slots) | Two confirmed assignments for each, with permission to name the client. Monitoring and evaluation shows one (Volcanoes National Park). Consultancy and advisory shows two (FSDS and Rwanda ACE). Confirm that these belong to those practices. | Examples are the strongest evidence that a service is real. | Needed |
| Sectors | Services, every practice | The sectors REMO has worked in for each practice (for example health, agriculture, governance, finance), backed by assignments. Not shown until confirmed. | Clients look for experience in their own sector. | Needed |
| Policy, strategy and economic analysis | Services | Confirm whether REMO offers this as a practice. The FSDS, Somalia and ACE assignments suggest it does. Not added until confirmed. | It may be REMO's strongest practice and is currently hidden inside "Consultancy and advisory". | Needed |
| Programme design scope | Services, Programme design and management | Confirm that REMO provides theory of change, results frameworks and workplans, as the consultancy findings recommended. | The practice has been rewritten from "Project planning and management" on that basis. | Needed |

## Projects and case pages

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Case details | Each case page (hidden slots) | For each of the four assignments: client, funder, location, period, REMO's role (lead, partner or subcontractor), the question the study answered, methods and sample, deliverables, how the findings were used, and the practice lead. Also permission from the client to publish. | The case pages currently show only the title, type of work and location. | Needed |
| Assignment periods | Home, Projects and case pages | Start and end year for each assignment, for example "2024 to 2025". The previous dates (21 and 22 December 2025) were WordPress publishing dates, not assignment dates, and have been removed. | Readers judge relevance by how recent the work is. | Needed |
| FSDS location and client | Projects, Financial Sector Development Strategy | The country and the client (for example the ministry that commissioned it). The location cell is empty until then. | The site does not say which country's strategy this is. | Needed |
| Somalia assignment | Projects, Shaping Somalia's Long-Term Development Vision | Confirm REMO's role in this assignment, who the client was, and that it may be published. | It is the only assignment outside the four countries REMO lists, so readers will ask about it. | Needed |
| Volcanoes National Park image | Home and Projects | A photograph from the assignment itself, cleared for publication, if one exists. The stock globe image has been removed. | The stock image did not show the park or the work. | Needed |

## Clients and partners

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Relationship for each organisation | Clients and partners, all groups | For each of the 51 organisations: was it a client (REMO was contracted by it), a consortium partner, or a firm REMO subcontracted to? The page now splits clients from consortium and subcontracting partners. Research and consulting firms have been placed with partners. Confirm or correct each placement. | Listing a consortium partner as a client overstates REMO's track record. | Needed |
| Logo permissions | Clients and partners; Home, Selected clients and partners | Confirmation that REMO may show each organisation's logo. Some organisations, particularly UN agencies and government bodies, restrict logo use. Where permission is not given, the name can be shown instead. | Unapproved logo use can breach the organisation's brand rules. | Needed |
| Trócaire | Clients and partners, International NGOs and foundations | Confirm that the logo file `new_logo_b` is Trócaire and that REMO has worked with Trócaire. It was unlabelled on the old site. | An unlabelled logo cannot be verified. | Needed |
| Jali | Clients and partners, Private sector | Confirm the organisation's full name and sector, and that the file `images-9-1.png` exists in the WordPress media library. | The name was not labelled on the old site and the file name was inferred. | Needed |
| CIDT | Clients and partners, Research and consulting firms | Confirm the organisation's full name. | The name was not labelled on the old site. | Needed |
| Swiss Agency for Development and Cooperation | Clients and partners, Donors and development agencies | Confirm that `images-6.png` is the SDC logo. | The name was not labelled on the old site. | Needed |
| Logo files inferred from the saved page | Clients and partners | Confirm these files exist in the WordPress media library: `UNFPA_logo.svg`, `International_Organization_for_Migration_logo.svg`, `DFAT.gif`, `African_Wildlife_Foundation_logo.svg`, `rgb_logo.jpg`, `images-9-1.png`. | If a file does not exist, the page shows the organisation's name instead of the logo. | Needed |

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
| Form endpoint | Contact, consultation form | Choose a form-handling service (for example Formspree, Basin or REMO's own server) and put its endpoint URL in the form's `data-endpoint` attribute. It must accept multipart uploads up to 5 MB and return a 2xx status on success. Until it is set, the form tells visitors it could not send their request and gives the email address and phone number. | Without it the form cannot deliver anything. | Needed |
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
