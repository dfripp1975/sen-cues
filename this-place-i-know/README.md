# This Place I Know

**Discover More. Experience Everywhere.**

Frontend for a video-first, self-guided travel experience platform. Travellers buy digital walking experiences (a short film, a narrated audio story and a map at each stop) and play them in their mobile browser. It launches in London, then the UK, then internationally.

This is a **working frontend demonstration**. It is fully navigable and the demo controls work, but there is no backend yet. Everything that would need a server is clearly marked in the interface and listed below.

## Run it

Plain HTML, CSS and vanilla JavaScript. No build step, no dependencies.

```bash
cd this-place-i-know
python3 -m http.server 8000     # or: npx http-server
# open http://localhost:8000
```

Opening `index.html` straight from the file system also works. The one exception is the scroll hero film, which needs a local server (browsers block `fetch` on `file://`).

## Pages

| Page | File | Notes |
|---|---|---|
| Homepage | `index.html` | Hero, search, featured, destinations, how it works, watch/listen/explore, benefits, FAQ, newsletter, partner CTA |
| Explore | `explore.html` | Search, filters (location, theme, price, duration, distance, availability), sort, URL sync, mobile filter sheet, loading/empty/error states |
| Destinations | `destinations.html` | Available now + Coming Soon |
| Destination template | `destination.html?d=<id>` | One template for all 10 destinations; Coming Soon ones get a register-interest form |
| Tour detail template | `tour.html?t=<id>` | Hero, preview, overview, discover, numbered itinerary, map and start, distance, accessibility, features, included, FAQ, buy CTA, related |
| Tour player | `player.html?t=<id>` | Mobile-first: Watch / Listen / Map / Read, numbered stops, progress, directions, transcript, captions, challenges, safety reminder |
| How it works | `how-it-works.html` | |
| Our story | `our-story.html` | Founder details are highlighted placeholders |
| For partners | `partners.html` | Hotel guides, heritage trails, branded experiences, council/destination projects |
| Contact | `contact.html` | Accessible form; backend marked pending |
| My Tours | `account.html` | Login/registration templates + demo library |
| Admin | `admin.html` | Visual interface only (see "Admin") |
| Legal | `privacy.html`, `terms.html`, `cookies.html`, `accessibility.html`, `refunds.html` | Draft structures, marked as needing professional review |
| 404 | `404.html` | |

## Project structure

```
this-place-i-know/
  *.html                     one file per page
  assets/css/main.css        the whole design system (tokens at the top)
  assets/js/data.js          sample content: destinations, tours, stops, FAQs
  assets/js/media-manifest.js which real images/videos exist (empty = drawn placeholders)
  assets/js/core.js          header, footer, placeholder scenes, tour cards, icons, reveal, modals, demo stores
  assets/js/<page>.js        page logic (home, explore, destinations, tour, player, account, admin, forms, contact, map)
  assets/img/                favicon, logo, and Gemini images when added
  assets/video/              hero film and stop films when added
  docs/GEMINI-MEDIA-PROMPTS.md  prompts and steps for Gemini images and Veo video
```

## What is demo-only

| Feature | In this demo | What a real version needs |
|---|---|---|
| **Purchasing** | "Buy tour" opens a modal saying payments are not live, then can add the tour to a **demo library in localStorage**. Nothing is charged. | A payment provider (for example Stripe Checkout). Grant access **server-side** from a webhook, never from the browser. |
| **Accounts / login** | Sign-in and register forms validate input, then say plainly that no account was checked or created. | An auth provider (for example Supabase Auth, Auth0, Clerk). |
| **Access control** | Anyone can add any tour to the demo library. `?preview=1` opens stop 1 only. | Server-checked entitlements per user and tour. |
| **Private media** | Stop films would load from public `assets/video/`. None are included. | Protected storage with short-lived signed URLs (or a video host with token auth). |
| **Audio narration** | Uses the browser's built-in text-to-speech (Web Speech API) to read the draft story, with live transcript highlighting. Labelled as demo narration. | Professionally recorded audio files plus caption (VTT) files. |
| **Stop films** | If no film is uploaded, "Play" shows a **labelled placeholder playback** that steps through captions. | Real footage per stop. |
| **GPS / location** | **Not used, never requested.** Maps are illustrative SVG schematics labelled "not to scale". Directions open Google Maps with a place-name search. | Surveyed stop coordinates, a real map (MapLibre/Leaflet), optional location with consent. |
| **Forms** (contact, newsletter, interest) | Validated, then saved to localStorage only. The success message says it has not been sent. | An API or form service, spam protection, a mailing list provider. |
| **Admin** | Visual interface with sample data. No login, saves nothing. Shows demo form entries from the same browser. `noindex`. | See "Admin" below. |
| **Imagery** | Drawn gold-line placeholder scenes. | Your own footage and stills, or Gemini images (see docs). |
| **Legal pages** | Draft structures with placeholders. | Professional review before launch. |

## Content honesty rules (keep these)

- No invented walking distances: `distanceKm` stays `null` until a route is walked and measured. The UI shows "Distance not yet verified", and the distance filter explains why it returns nothing.
- No invented durations, opening hours, historical claims, awards, reviews or testimonials. Unknown values show as "TBC".
- Stop narration is clearly labelled draft until researched and fact-checked.
- Accessibility details say "pending" until a route survey is done.
- Coming Soon tours and destinations cannot be bought or played.

## Admin

`admin.html` must **not** be deployed publicly until real security exists. It shows a warning gate, and an extra warning when served from anything other than localhost. A real admin needs:

1. Server-side authentication with an admin role (checked on every API call, not just in the UI).
2. An API and database for tours, stops, media, prices, orders and enquiries.
3. Signed uploads to protected storage.
4. Audit logging.

Easiest path: exclude `admin.html` and `assets/js/admin.js` from the public deploy.

## Extending into the real platform

Suggested order:

1. **Data**: move `data.js` into a database (for example Supabase Postgres). Keep the same field names so the page scripts barely change.
2. **Auth + entitlements**: replace `TPIKUI.library` (in `core.js`) with calls that check the signed-in user's purchases.
3. **Payments**: Stripe Checkout + webhook that writes the entitlement.
4. **Media**: signed URLs for stop films and audio; real VTT captions.
5. **Forms**: replace `submitDemo()` in `forms.js` with a real endpoint.
6. **Maps**: real coordinates and a map library once routes are surveyed.
7. If the site grows, porting to a framework (Next.js, Astro) is straightforward: each page's markup and each `assets/js/<page>.js` maps to a route and component.

## Before going live

- Replace `thisplaceiknow.example` in every page's canonical and `og:` tags with the real domain (search for `DEPLOY STEP`).
- Add `assets/img/og-image.jpg` (1200x630).
- Replace the placeholder pin logo: `assets/img/logo.svg`, `assets/img/favicon.svg`, and the `LOGO` constant in `core.js`.
- Fill in the founder details, contact email and legal pages.
- Have a professional review the legal pages.
- Remove `admin.html` from the public deploy.

## Design system

- Colours: charcoal `#111318`, warm gold `#D4AB5D`, white, warm off-white `#F7F5F0`. A darker gold (`#7A5C22`) is used for gold text on light backgrounds so it passes contrast.
- Type: Instrument Serif (display), Manrope (body), JetBrains Mono (labels).
- Signature: the gold dotted walking route with numbered stop pins, which draws itself as you scroll (homepage and partner steps) and repeats in the itinerary, maps and player.
- Motion: entrances ease in, nothing snaps; `prefers-reduced-motion` is fully honoured (no hero video download, no animation).

## Verified

Checked in headless Chromium at 1440x900 and 375x812 on every page: no console errors, no sideways scroll. Click-through tests pass for explore filters/search/sort/URL sync, buy to demo library to player, player modes and stop navigation, map pin navigation, contact validation and success, admin enquiries, and the My Tours library. The scroll hero was tested with a synthetic video (scrubs forward and back, and is skipped with reduced motion).
