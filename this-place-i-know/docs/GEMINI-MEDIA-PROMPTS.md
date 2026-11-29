# Media prompts for Google Gemini

The site ships with drawn placeholder scenes (gold line art on charcoal) so it looks finished without any photos. Replace them with real imagery whenever you are ready. These prompts are written for Gemini's image model (Imagen, via the Gemini app or AI Studio) and Gemini's video model (Veo).

**Long term, your own original 4K footage is the product.** Use AI images for marketing placeholders only, and never present an AI image as a real photo of a tour stop. If you keep any AI imagery at launch, decide whether to label it.

## The house look (paste into every prompt)

> Cinematic travel photography, dusk or blue hour, warm gold street light against deep charcoal shadows, soft haze, gentle film grain, rich but natural colour, shallow depth of field. No text, no logos, no lettering, no signs with readable words, no recognisable faces.

The "no text, no logos" line matters: image models love to invent shop signs and brand marks, and any real trademark in a hero image is a problem.

## How to add an image

1. Generate at **16:9, highest resolution**.
2. Check it yourself: no invented logos or readable signs, no warped people, no wrong landmarks.
3. Export as JPG at about 2000px wide, quality around 80 (aim under 400 KB). Free tool: squoosh.app.
4. Save as `assets/img/<key>.jpg` using the key from the table.
5. Add the key to `images: [...]` in `assets/js/media-manifest.js`.

## Image prompts

| Key | Where it shows | Prompt (add the house look) |
|---|---|---|
| `hero` | Homepage hero (static) | A wide view across a London street at blue hour, warm windows glowing, the city skyline soft in the distance on the right, open calm sky on the left third of the frame for a headline, wet pavement reflecting gold light. |
| `secrets-of-soho` | Soho tour card and hero | A narrow Soho-style London side street at dusk, warm light spilling from doorways, Georgian brick facades, a lone figure walking away in soft focus. |
| `hidden-greenwich` | Greenwich tour | A riverside path in Greenwich at golden hour, the Thames calm and reflective, classical stone architecture soft in the background, trees and open green space. |
| `westminster-uncovered` | Westminster tour | Grand stone Westminster architecture at blue hour seen from a quiet side angle, warm lamplight, river glimmer, no crowds. |
| `canterbury-through-time` | Canterbury (coming soon) | A medieval cathedral city lane at dusk, timber-framed buildings, a cathedral tower rising softly above rooftops. |
| `oxfords-hidden-stories` | Oxford (coming soon) | A quiet honey-stone college lane in Oxford at dusk, spires behind, warm lamplight, ivy on old walls. |
| `dest-london` ... `dest-brighton` | Destination tiles (3:4 crop) | One per destination: "[City] at dusk, a characteristic but quiet street or skyline view, vertical composition with the subject in the upper half." Keys: `dest-london`, `dest-greenwich`, `dest-canterbury`, `dest-oxford`, `dest-bath`, `dest-york`, `dest-edinburgh`, `dest-liverpool`, `dest-cambridge`, `dest-brighton`. |
| `mode-watch`, `mode-listen`, `mode-explore` | Homepage Watch / Listen / Explore panel (4:5 crop) | Watch: a person holding a phone at a street corner, screen glow, face out of frame. Listen: a person walking a riverside path wearing headphones, seen from behind. Explore: a top-down view of a hand holding a phone over old cobbles. |
| `newsletter` | Newsletter band | A sweeping crescent of Georgian townhouses at dusk, warm windows, long shadows. |
| `og-image` | Social share preview (1200x630) | The `hero` image with generous space; save as `assets/img/og-image.jpg` (not listed in the manifest). |

## The scroll hero film (Gemini Veo)

The homepage hero can play a short film that moves forward as visitors scroll down and backward as they scroll up. It only plays on laptops and desktops; phones and reduced-motion users always get the still hero.

**Step 1: the starting frame (Imagen, 16:9).**

> A London street at blue hour, seen from just above head height, looking along the street towards a warm glowing horizon. The street fills the frame edge to edge; the left third is calm shadowed facades with soft warm windows. This is the first moment of a slow forward glide down the middle of the street. [house look]

**Step 2: animate it (Veo, image-to-video, 1080p, about 6 to 8 seconds, no audio).**

> One continuous shot, no cuts. The camera glides slowly forward down the centre of the street at walking pace, steady and smooth. The scene stays alive: soft haze drifting, warm windows flickering gently, light reflections shifting on the wet road. The shot ends at rest: the camera settles at a quiet open square with warm light, the sky calm and open in the upper left of the frame. No text or lettering anywhere.

Why this shot: forward motion feels like "going somewhere" as you scroll down; it keeps people distant (AI video struggles with close faces and hands); and the calm upper-left area keeps the headline readable.

**Step 3: check it.** Watch the whole clip. Look for warped buildings, invented signs or logos, and whether the last second truly rests. If it drifts at the end, trim it (below) rather than paying for a new one.

**Step 4: encode it for scrubbing** (needs ffmpeg). The short keyframe interval is what makes scrubbing smooth:

```bash
ffmpeg -i raw.mp4 -c:v libx264 -crf 20 -preset slow -g 8 -keyint_min 8 -pix_fmt yuv420p -movflags +faststart -an assets/video/hero-scrub.mp4
ffmpeg -i assets/video/hero-scrub.mp4 -frames:v 1 -q:v 2 assets/img/hero-poster.jpg
```

Add `-t 5.5` after `-i raw.mp4` to cut the end early. Aim for 4 to 8 MB.

**Step 5: switch it on** in `assets/js/media-manifest.js`:

```js
heroVideo: { src: 'assets/video/hero-scrub.mp4', poster: 'assets/img/hero-poster.jpg', bytes: 6500000 }
```

(`bytes` is the file size, used for the loading ring if the host does not report it.)

The hero is sized for a 6 to 8 second clip. For a longer, chained journey, raise `.hero.scrub-on .hero-pin { height: 340vh }` in `main.css`.

## Stop films for the tour player

When your real footage is ready, save each stop's film as `assets/video/<tour-id>-<stop number>.mp4` (for example `secrets-of-soho-1.mp4`) and add the key (`'secrets-of-soho-1'`) to `stopVideos` in the manifest. The player and the tour page preview will use it automatically. Before launch these must move to protected storage (see README).
