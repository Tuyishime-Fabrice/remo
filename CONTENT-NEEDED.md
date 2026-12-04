# Content needed from REMO

This file lists facts, files and permissions the website needs and does not yet have. Nothing here is shown on the site until REMO supplies it. When an item arrives, change its status to **Supplied**; once it is on a page, change it to **Published**.

Status values: Needed, Supplied, Published.

## Site-wide

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Image files | All pages | Run `python3 tools/fetch-images.py` on a machine that can reach remo.rw (this environment could not), then commit `assets/img/` and `favicon.ico`. Alternatively, send the original files: the three office photos (PXL_20260205_091442690, _122322079, _091512281), the REMO mark, the square icon and the 51 partner logos. | Until then every photo and logo is missing and the favicon returns 404. | Needed |
| Photo descriptions | Home hero and About photo | Confirm what each office photo shows, so the alt text can describe it accurately. Current text: "REMO consultants working together" and "REMO team members during a working session", carried over from the supplied site. | Screen-reader users rely on the description. | Needed |
| Testimonials | Home | Two or three short quotes from named clients, with written permission to publish the name, title and organisation. The old site's testimonials were placeholder text and have been removed. | Third-party statements carry more weight than our own claims. | Needed |

## Contact

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Form endpoint | Contact, consultation form | A decision on the form-handling service (for example Formspree, Basin or REMO's own server) and its endpoint URL, which goes in the form's `data-endpoint` attribute. It must accept multipart uploads up to 5 MB and return a 2xx status on success. Until it is set, the form tells visitors it could not send their request and gives the email address and phone number. | Without it the form cannot deliver anything. | Needed |
| Office map pin | Contact, Office | The exact Google Maps pin (share link or coordinates) for the office. The map embed has been removed because it searched for the street rather than showing the office; the address and a directions link remain. | A map pointing at the wrong building costs visitors time. | Needed |

## Privacy notice

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Retention and handling | Privacy notice, all sections | Confirm that the notice describes REMO's practice: who reads enquiries, how long they are kept, and that no mailing list is used. Name the form-handling service once it is chosen. | The notice is a statement REMO must be able to stand behind. | Needed |

## About

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Team portraits | About, Our team | Professional head-and-shoulders photographs of each team member, with their consent to publish. Monograms stand in until then. | Named experts with faces are more credible than initials. | Needed |

## Footer

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Social profiles | Footer, all pages | The exact URL of REMO's LinkedIn company page (and any other profile REMO maintains). The old site linked every icon to "#". | Broken social links suggest an inactive firm. | Needed |

## Home

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Vision statement | Home, former "Our vision" quote | Removed from Home. The vision will live on About only (see About). | The same statement was repeated on two pages. | Published |
| Photography for article and service cards | Home, News and insights; Services, Market research | REMO's own photographs of fieldwork, workshops or the team, if image-led cards are wanted. Stock photos have been removed and the cards are now text-only. | Stock images of strangers undermine a firm whose product is first-hand evidence. | Needed |

## Projects

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Assignment periods | Home, Recent assignments; Projects, all four entries | Start and end year (for example "2024 to 2025") for each assignment. The page holds a hidden slot for this; it appears once filled in. The previous dates (21 and 22 December 2025) were WordPress publishing dates, not assignment dates, and have been removed. | Readers judge relevance by how recent the work is. Publishing dates presented as project dates were misleading. | Needed |
| Volcanoes National Park image | Home and Projects, featured project | A photograph from the assignment itself, cleared for publication, if one exists. The stock globe image has been removed and replaced with a typographic card. | The stock image did not show the park or the work. | Needed |

## Partners

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| Trócaire | Partners, Local foundations and civil society | Confirm that the logo file `new_logo_b` is Trócaire and that REMO has worked with Trócaire. It was unlabelled ("Partner organisation") on the old site. | An unlabelled logo cannot be verified by the reader. | Needed |
| Jali | Partners, Government, public institutions and private sector | Confirm the organisation's full name and that the logo file `images-9-1.png` exists in the WordPress media library. | The name was not labelled on the old site and the file name was inferred. | Needed |
| CIDT | Partners, Research, academic and consulting partners | Confirm the organisation's full name. | The name was not labelled on the old site. | Needed |
| Swiss Agency for Development and Cooperation | Partners, Bilateral and multilateral development partners | Confirm that `images-6.png` is the SDC logo. | The name was not labelled on the old site. | Needed |
| Logo files inferred from the saved page | Partners | Confirm these files exist in the WordPress media library: `UNFPA_logo.svg`, `International_Organization_for_Migration_logo.svg`, `DFAT.gif`, `African_Wildlife_Foundation_logo.svg`, `rgb_logo.jpg`, `images-9-1.png`. | If a file does not exist, the page shows the organisation's name instead of its logo. | Needed |

## News and insights

| Item | Page and section | What is needed | Why it matters | Status |
|---|---|---|---|---|
| "Real impact stories" claims | Article: Why monitoring and evaluation matters | Removed. To restore, confirm each assignment, its year and REMO's role, and get the client's permission: Rwanda Governance Board (evaluation of decentralisation frameworks); UNICEF and WHO (child protection and community health programmes); MINAGRI (agricultural extension and value chain research). Confirmed items can become project case pages instead. | Unsourced client claims are the first thing a procurement reviewer checks. | Needed |
| Two WordPress-only articles | Home, News, article page | The full text of "Building Stronger Institutions Through Monitoring & Evaluation (M&E)" and "The Power of Evidence-Based Research in Driving Sustainable Development in East Africa", if they should be kept. The links to remo.rw have been removed because those pages will disappear when WordPress is retired. | Links to pages that will stop existing. | Needed |
