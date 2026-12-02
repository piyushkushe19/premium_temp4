# Wedding Invitation — Golden Gate (Maharashtrian wedding) template

A full-screen, mobile-first wedding invitation: brass doors slide open onto a song, then
each page animates as it scrolls into view — blessing, couple names, a scratch-to-reveal
date with a countdown and a gold-and-flowers burst, the bride's and groom's families, the
haldi / mehndi / wedding / reception pages, a venue page with a live map, and a closing
thank-you with folded hands.

The design is a faithful copy of the reference invitation you sent
(`invitesdigital.com/i/sayali-and-aniket`), rebuilt as a template: **every word, date,
name, place, photo and song comes from `data/invitation.json`**. Nothing personal is
written in `index.html`.

```
Wedding-Invitation/
├── index.html              ← page shell (doors, scenes holder, music button)
├── data/
│   └── invitation.json     ← ALL the content: names, dates, events, venue, contacts…
├── js/
│   └── invitation.js       ← renders the JSON and runs the animations
├── assets/
│   ├── css/                ← design styles (do not edit unless you change the design)
│   ├── images/             ← artwork, doors, backgrounds, couple cut-outs
│   ├── music/              ← wedding.mp3 (background song)
│   ├── videos/             ← optional intro video
│   └── fonts/              ← Devanagari + English fonts used by the design
└── README.md
```

---

## 1. How to open it

The page reads `data/invitation.json` with JavaScript, so it must be served over HTTP
(opening `index.html` by double-click shows a "data could not be loaded" message —
that is a browser security rule for `file://` pages).

Any static server works. From this folder:

```bash
python -m http.server 8137
# then open http://127.0.0.1:8137/index.html
```

On a phone on the same Wi-Fi, use the computer's LAN IP and the same port. To publish,
upload the whole folder to any static host (Netlify, Vercel, Cloudflare Pages, GitHub
Pages, Hostinger…). No build step, no server code.

---

## 2. What you change for each customer

Edit **`data/invitation.json`** only. The whole file is one JSON object:

| Section | What it controls |
| --- | --- |
| `couple` | names on the first page, the word between them (`connector`), the blessing text, tagline |
| `families` | the bride's and groom's parents and the longer family/address lines on their pages |
| `wedding` | the main date, the date shown on the scratch card, the time, countdown target |
| `venue` | the venue page: title, full address, Google Maps link and embed |
| `events` | one object per ceremony → one page each (haldi, mehndi, wedding, reception, gondhal…) |
| `extras` | optional pages after the events ("Our Story", "Cherished Moments") |
| `gallery` | optional 2-column photo page |
| `thankyou` | closing message, "With warm regards", family names, contact line, thank-you word |
| `contact` | phone numbers and the WhatsApp number used by the optional RSVP button |
| `media` | background song, the couple photos, the door badge, an optional intro video |
| `labels` | the small UI words: "Scratch to reveal", "Scroll down", "View on Google Maps", Days/Hours… |
| `design` | the lettering used for the names and for the text |
| `settings` | which pages and features are on, the language, the page title/description |

### `couple`

```json
"couple": {
  "groomName": "Aniket",              // short name, first page
  "brideName": "Sayali",
  "groomFullName": "Chi. Aniket",     // the name on his own page (honorifics included)
  "brideFullName": "Chi. Sau. Kan. Sayali",
  "connector": "and",                 // the word between the two names
  "tagline": "Two souls, one journey…",
  "openingBlessing": "Line one\nLine two",   // \n starts a new line
  "welcomeMessage": "Together with our families…"
}
```

`openingBlessing` is the block above the names (the Ganesh blessing). If it is empty the
`welcomeMessage` is used instead.

### `wedding`

```json
"wedding": {
  "date": "2026-11-26",
  "displayDate": "26 November 2026",   // exactly as it should read on the scratch card
  "day": "Thursday",
  "time": "12:15 PM",
  "dateTime": "2026-11-26T12:15:00+05:30",
  "countdownEnabled": true
}
```

* `displayDate` is printed as typed (Devanagari digits stay Devanagari).
* `dateTime` is the exact moment the countdown runs to, **with its time-zone offset**.
  Leave it out and the countdown is built from `date` + `time` using
  `settings.utcOffsetMinutes` (default `330` = India).

### `events` — one page per ceremony

```json
{
  "name": "Haldi Ceremony",
  "date": "2026-11-25",
  "displayDate": "25 November 2026",
  "day": "Wednesday",            // optional: written from `date` when missing
  "month": "November",           // optional
  "dayNumber": "25",             // optional (Devanagari digits allowed)
  "year": "2026",                // optional
  "time": "6 PM onwards",
  "venue": "Chereshwar Temple Shed, Trombe Koliwada",
  "address": "",                 // added after the venue when it is different
  "googleMapsUrl": "https://www.google.com/maps/search/?api=1&query=…",
  "description": "Bathed in the auspicious glow of turmeric…",
  "image": "assets/images/section6/couple.webp",
  "theme": "haldi",
  "showMapPage": false,
  "tithi": "",                   // optional small line under the date
  "enabled": true
}
```

* `theme` picks the layout/background: `"floral"` (wedding, marigold borders and a
  mandap garland), `"haldi"` (bright mandala), `"mehndi"` (temple arch), `"reception"`
  (crescent arch), `"arch"` (plain palace arch). Anything else falls back to `floral`.
* `showMapPage: true` adds a separate venue page with the map right after that event's
  page (it uses `venue` below). Turn it on for the wedding only, normally.
* `enabled: false` keeps the event in the file but leaves the page out — handy for
  ceremonies that may or may not happen.
* `description` may use `\n` for line breaks and blank lines between paragraphs.

### `venue`

```json
"venue": {
  "name": "Vadar Bhavan",
  "address": "Vadar Bhavan, First floor,\nNear Moraj Residency, Sector 16,\nSanpada, Navi Mumbai – 400 705\n\nAll wedding rituals will be held in the hall",
  "city": "Navi Mumbai",
  "googleMapsUrl": "https://www.google.com/maps/search/?api=1&query=…",
  "mapEmbedUrl": "https://maps.google.com/maps?q=…&z=15&output=embed",
  "title": "Wedding Venue",
  "footerHeading": "",
  "footer": ""
}
```

`mapEmbedUrl` and `googleMapsUrl` are optional: leave `mapEmbedUrl` empty and the map is
built from `name` + `city`; leave `googleMapsUrl` empty and the button searches Google
Maps for the same place. `footerHeading` / `footer` are the optional closing lines at the
bottom of the venue page ("With best compliments from…").

### `media`

```json
"media": {
  "backgroundMusic": "assets/music/wedding.mp3",
  "musicStart": 0,
  "musicEnd": 0,
  "heroImage": "assets/images/entry/couple.webp",
  "groomImage": "assets/images/entry/couple.webp",
  "brideImage": "assets/images/section4/bride.webp",
  "introVideo": "",
  "doorBadge": "assets/images/entry/badge.webp",
  "invitedBadge": "assets/images/entry/invited.webp"
}
```

* The couple photos are **cut-outs** (transparent PNG/WebP) that stand at the bottom of
  the page. Use a transparent portrait so the page background shows around them.
* `introVideo` replaces the first page's cut-out with a video (autoplay, muted, loop).
  Put an `.mp4` in `assets/videos/`; leave it empty to show `heroImage`.
* `musicStart` / `musicEnd` are seconds; `0` plays the whole song on loop.
* `doorBadge` is the round plaque on the closed doors (a monogram or a photo).

### `labels`

The handful of interface words. Delete a key and the built-in word for the language is
used (Marathi, Hindi and English are already supplied):

```json
"labels": {
  "scratchHint": "Scratch to reveal the date",
  "scratchCover": "✦ Scratch Here ✦",
  "scrollDown": "Scroll down",
  "viewOnMaps": "View on Google Maps",
  "viewRoute": "View route on Google Maps",
  "days": "Days", "hours": "Hours", "mins": "Mins", "secs": "Secs",
  "married": "Happily married! 💐",
  "venueTitle": "Wedding Venue",
  "receptionVenueTitle": "Reception Venue",
  "rsvp": "RSVP on WhatsApp"
}
```

### `design` — lettering

```json
"design": {
  "namesFont": "kalam",     // kalam | yatra | rozha | amita
  "namesFontEn": "design",  // design | parisienne | pinyon | dancing
  "textFont": "design",     // design | mukta | tiro | baloo | amita
  "textFontEn": "design"    // design | cormorant | playfair | poppins
}
```

`"design"` means "the design's own lettering" (Kalam names and Gotu text in Marathi/Hindi,
Great Vibes and Klaristha in English). The alternatives are already bundled in
`assets/fonts/`.

### `settings`

```json
"settings": {
  "language": "mr",                 // mr | hi | en — sets the lettering and the digits
  "metaTitle": "…",                 // the browser tab / link preview title
  "metaDescription": "…",
  "showDoor": true,                 // the brass doors; false starts straight on page one
  "showCountdown": true,
  "scratchCard": true,              // false shows the date at once and starts the countdown
  "showEvents": true,
  "showGallery": false,
  "showMap": true,
  "showFamilyDetails": true,        // the bride's and groom's pages
  "showMusic": true,
  "showRSVP": false,                // adds a WhatsApp button on the thank-you page
  "utcOffsetMinutes": 330
}
```

---

## 3. Multilingual invitations (optional)

Any text value may be a plain string **or** an object with the languages:

```json
"brideName": { "mr": "सायली", "hi": "स्नेहा", "en": "Sneha" }
```

`settings.language` picks which one is shown; a missing language falls back to English.
You do not need objects at all for a single-language invitation — the file above is
Marathi only and is exactly what the reference shows.

---

## 4. Photos, audio and fonts

| File | Use |
| --- | --- |
| `assets/images/entry/couple.webp` | the couple cut-out on the first page (`heroImage`) |
| `assets/images/entry/badge.webp` | the round plaque on the closed doors |
| `assets/images/entry/door-left.webp`, `door-right.webp` | the two brass door halves |
| `assets/images/entry/bg.webp` | the mandap behind the doors and page one |
| `assets/images/entry/map.webp` | the background of the venue pages |
| `assets/images/entry/thankyou.webp` | the background of the last page |
| `assets/images/section1/…` | mandap garland + marigold borders (`floral` theme) |
| `assets/images/section2/back.webp` | `haldi` background |
| `assets/images/section3/1.webp` | `mehndi` side flowers |
| `assets/images/section4/back.webp` | `mehndi` background |
| `assets/images/section5/…` | `reception` background and side arch |
| `assets/images/section6/…` | `arch` background (family pages, extras) |
| `assets/music/wedding.mp3` | the background song |

To swap artwork, either overwrite a file keeping its name, or point the JSON at a new
path. Keep photos around 800–1200 px on the long side and WebP/JPG-compressed — guests
open this on mobile data.

The Devanagari and English fonts in `assets/fonts/storybook/` are under the SIL Open Font
License; the door, background and cut-out artwork belongs to the original design and is
included so this template looks like the reference you supplied — replace it with your
own artwork before reselling the design itself.

---

## 5. How the animation works (for anyone editing `js/invitation.js`)

* `index.html` contains only the doors, the empty `#scenes` holder, the celebration canvas
  and the music button. `invitation.js` builds each `<section class="sb-scene">` from the
  JSON and inserts it.
* The brass doors open on tap (or by themselves after ~3 s); then the music starts and the
  first page animates. Every other page animates when it scrolls into view
  (`.sb-scene.sb-play` + `[data-anim]` + `--i` delays, all defined in
  `assets/css/storybook-invitation.css`).
* The scratch card paints a maroon-and-gold cover on a canvas; when 45 % is scratched the
  date pops out, gold and flowers burst, and the countdown starts
  (`assets/css/template.css` holds the keyframes).
* `fitPhotos()` shrinks or lowers each page's photo so it never covers the words above it
  on short phone screens — that is why the layout holds on a 667 px iPhone SE as well as a
  844 px iPhone.
* Pages are ordered: doors → page one → bride → groom → each enabled event (+ its venue
  page) → gallery → extras → thank-you. Reorder the `events` array to change the order of
  the ceremony pages.
