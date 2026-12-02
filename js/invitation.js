/* =========================================================================
 * Golden Gate Maharashtrian Wedding — data-driven invitation
 * -------------------------------------------------------------------------
 * Everything a customer can change lives in data/invitation.json.
 * This file only renders that data and runs the motion:
 *   brass doors → entry scene → family scenes → event scenes → venue pages
 *   → extra / gallery pages → thank-you, with the scratch-to-reveal date,
 *   the countdown, the celebration burst and the background song.
 * ========================================================================= */
(() => {
  'use strict';

  const DATA_URL = 'data/invitation.json';

  const LOCALES = { mr: 'mr-IN', hi: 'hi-IN', en: 'en-IN' };

  const DEFAULT_LABELS = {
    mr: {
      scratchHint: 'तारीख पाहण्यासाठी स्क्रॅच करा',
      scratchCover: '✦ येथे स्क्रॅच करा ✦',
      scrollDown: 'खाली स्क्रोल करा',
      viewOnMaps: 'गुगल मॅप्सवर पहा',
      viewRoute: 'गुगल मॅप्सवर पहा',
      days: 'दिवस', hours: 'तास', mins: 'मिनिटे', secs: 'सेकंद',
      married: 'शुभविवाह संपन्न! 💐',
      venueTitle: 'विवाह स्थळ',
      receptionVenueTitle: 'स्वागत समारंभ स्थळ',
      rsvp: 'WhatsApp वर उपस्थिती कळवा',
      open: 'निमंत्रण उघडा',
    },
    hi: {
      scratchHint: 'तारीख देखने के लिए स्क्रैच करें',
      scratchCover: '✦ यहाँ स्क्रैच करें ✦',
      scrollDown: 'नीचे स्क्रॉल करें',
      viewOnMaps: 'गूगल मैप्स पर देखें',
      viewRoute: 'गूगल मैप्स पर रास्ता देखें',
      days: 'दिन', hours: 'घंटे', mins: 'मिनट', secs: 'सेकंड',
      married: 'शुभ विवाह संपन्न! 💐',
      venueTitle: 'विवाह स्थल',
      receptionVenueTitle: 'स्वागत समारोह स्थल',
      rsvp: 'WhatsApp पर उपस्थिति बताएं',
      open: 'निमंत्रण खोलें',
    },
    en: {
      scratchHint: 'Scratch to reveal the date',
      scratchCover: '✦ Scratch Here ✦',
      scrollDown: 'Scroll down',
      viewOnMaps: 'View on Google Maps',
      viewRoute: 'View route on Google Maps',
      days: 'Days', hours: 'Hours', mins: 'Mins', secs: 'Secs',
      married: 'Happily married! 💐',
      venueTitle: 'Wedding Venue',
      receptionVenueTitle: 'Reception Venue',
      rsvp: 'RSVP on WhatsApp',
      open: 'Open the invitation',
    },
  };

  const PIN_ICON = '<span class="pin"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg></span>';
  const NAV_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5 19.5 21 12 17.3 4.5 21Z"/></svg>';

  let D = null;
  let LANG = 'en';
  let countdownTimer = null;

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  const esc = value => String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // A field is a plain string, or {mr, hi, en} when the same invitation is
  // delivered in more than one language.
  const pick = (value, fallback = '') => {
    if (value === null || value === undefined) return fallback;
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      if (typeof value[LANG] === 'string') return value[LANG];
      if (typeof value.en === 'string') return value.en;
      const first = Object.values(value).find(item => typeof item === 'string' && item.trim());
      return first === undefined ? fallback : first;
    }
    return String(value);
  };

  const on = (value, fallback = true) => (value === undefined || value === null ? fallback : !!value);

  // The data is fetched after the page has loaded, so "load" may already have passed.
  const whenLoaded = callback => {
    if (document.readyState === 'complete') setTimeout(callback, 0);
    else window.addEventListener('load', callback, { once: true });
  };

  const plainDigits = value => String(value === null || value === undefined ? '' : value)
    .replace(/[०-९]/g, digit => String('०१२३४५६७८९'.indexOf(digit)));

  const devanagari = value => (LANG === 'en' ? String(value)
    : String(value).replace(/[0-9]/g, digit => '०१२३४५६७८९'[digit]));

  const label = key => pick(D.labels && D.labels[key], (DEFAULT_LABELS[LANG] || DEFAULT_LABELS.en)[key] || DEFAULT_LABELS.en[key] || '');

  const text = (value, cls) => '<span' + (cls ? ' class="' + cls + '"' : '') + ' data-l="' + LANG + '">' + esc(pick(value)) + '</span>';

  const mapsSearch = query => 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(String(query || '').replace(/\s+/g, ' ').trim());

  const mapsEmbed = (query, url) => url || ('https://maps.google.com/maps?q=' +
    encodeURIComponent(String(query || '').replace(/\s+/g, ' ').trim()) + '&z=15&output=embed');

  function dateParts(event) {
    const when = event.date ? new Date(event.date + 'T12:00:00') : null;
    const valid = when && !Number.isNaN(when.getTime());
    const locale = LOCALES[LANG] || 'en-IN';
    let day = pick(event.day);
    let month = pick(event.month);
    let number = pick(event.dayNumber);
    let year = pick(event.year);
    if (valid) {
      if (!day) day = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(when);
      if (!month) month = new Intl.DateTimeFormat(locale, { month: 'long' }).format(when);
      if (!number) number = String(when.getDate());
      if (!year) year = String(when.getFullYear());
    }
    return { day, month, number: devanagari(number), year: devanagari(year) };
  }

  /* ------------------------------------------------------------------ */
  /* Scene pieces                                                        */
  /* ------------------------------------------------------------------ */

  const FLORAL_IMAGES = [3, 5, 4, 2, 2].map(number => 'assets/images/section1/' + number + '.webp');

  function floralSides() {
    const column = (side, animation) => '<div class="side-images side-' + side + '">' +
      FLORAL_IMAGES.map((src, index) => '<img class="img' + (index + 1) + '" src="' + src +
        '" data-anim="' + animation + '" style="--i:' + index + '" alt="">').join('') + '</div>';
    return column('left', 'left') + column('right', 'right');
  }

  const MEHNDI_IMAGE = 'assets/images/section3/1.webp';
  const RECEPTION_IMAGE = 'assets/images/section5/2.webp';

  function mehndiSides() {
    return '<div class="side-images side-left"><img class="img1" src="' + MEHNDI_IMAGE +
      '" data-anim="left" style="--i:0" alt=""></div>' +
      '<div class="side-images side-right"><img class="img1" src="' + MEHNDI_IMAGE +
      '" data-anim="right" style="--i:0" alt=""></div>';
  }

  function receptionSides() {
    return '<div class="side-images side-left"><img class="img4" src="' + RECEPTION_IMAGE +
      '" data-anim="left" style="--i:0" alt=""></div>' +
      '<div class="side-images side-right"><img class="img4" src="' + RECEPTION_IMAGE +
      '" data-anim="right" style="--i:0" alt=""></div>';
  }

  const THEMES = {
    floral: {
      theme: 'hero1',
      content: 'main-hero-text',
      decor: () => '<img class="topimg" src="assets/images/section1/1.webp" data-anim="down" style="--i:0" alt="">' + floralSides(),
    },
    haldi: { theme: 'hero2', content: 'main-hero-text haldi-text', titleClass: 'mb-2 mt-2', decor: () => '' },
    mehndi: { theme: 'hero4', content: 'main-hero-text', decor: mehndiSides },
    reception: { theme: 'hero5', content: 'main-hero-text', decor: receptionSides },
    arch: { theme: 'hero6', content: 'main-hero-text', decor: () => '' },
  };

  function placeBlock(event) {
    const venue = pick(event.venue).trim();
    const address = pick(event.address).trim();
    // The place is written once: an address that repeats the venue's name adds nothing.
    const parts = [venue];
    if (address && address !== venue && !address.includes(venue)) parts.push(address);
    const where = parts.filter(Boolean).join(', ');
    if (!where) return '';
    return '<div class="sb-place" data-anim="up" style="--i:4.5">' +
      '<p class="sb-place-text">' + PIN_ICON + text(where) + '</p>' +
      '<a class="sb-place-btn" href="' + esc(event.googleMapsUrl || mapsSearch(where)) +
      '" target="_blank" rel="noopener">' + NAV_ICON + text(label('viewOnMaps')) + '</a></div>';
  }

  function photoBlock(id, src, animation) {
    if (!src) return '';
    return '<div class="bottom-scroll-container" data-anim="rise" style="--i:5">' +
      '<div class="sb-float"><img id="' + id + '" class="scroll-scale-img" src="' + esc(src) + '" alt=""></div></div>';
  }

  function eventScene(event, id) {
    const theme = THEMES[event.theme] ? event.theme : 'floral';
    const design = THEMES[theme];
    const parts = dateParts(event);
    const tithi = pick(event.tithi);
    return '<section id="' + id + '" class="hero-section ' + design.theme + ' sb-scene" data-seconds="7">' +
      '<div class="rotating-bg"></div>' +
      design.decor() +
      '<div class="hero-content ' + design.content + '">' +
      '<h3 class="message" data-anim="up" style="--i:.6">' + text(event.description) + '</h3>' +
      '<h1 class="title ' + (design.titleClass || '') + '" data-anim="up" style="--i:2.3">' + text(event.name) + '</h1>' +
      '<div class="datetime" data-anim="up" style="--i:4">' +
      '<p class="day">' + text(parts.day) + '</p>' +
      '<div class="grid date"><p>' + text(parts.month) + '</p><p class="day-num">' +
      text(parts.number) + '</p><p>' + text(parts.year) + '</p></div>' +
      '<p class="day">' + text(event.time) + '</p>' +
      '</div>' +
      (tithi ? '<p class="gg-tithi" data-anim="up" style="--i:4.3">' + text(tithi) + '</p>' : '') +
      placeBlock(event) +
      '</div>' +
      photoBlock(id + '-img', pick(event.image), 'rise') +
      '</section>';
  }

  function venueScene(event, id) {
    const venue = D.venue || {};
    const settings = D.settings || {};
    const isReception = /reception/i.test(String(event.theme || ''));
    const title = pick(event.venuePageTitle) || pick(venue.title) ||
      label(isReception ? 'receptionVenueTitle' : 'venueTitle');
    const address = pick(event.venuePageAddress) || pick(venue.address);
    const query = [pick(venue.name), pick(venue.city)].filter(Boolean).join(', ') || address;
    const footerHeading = pick(venue.footerHeading);
    const footer = pick(venue.footer);
    return '<section id="' + id + '-venue" class="hero-section address-section sb-scene" data-seconds="6">' +
      '<div class="rotating-bg"></div>' +
      '<div class="hero-content">' +
      '<h1 class="title" data-anim="up" style="--i:.4">' + text(title) + '</h1>' +
      '<h3 class="address-text" data-anim="up" style="--i:1.3">' + PIN_ICON + text(address) + '</h3>' +
      (on(settings.showMap, true)
        ? '<div class="map-container" data-anim="up" style="--i:2"><iframe class="sb-map-live" src="' +
          esc(mapsEmbed(query, pick(venue.mapEmbedUrl))) + '" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>' +
          '<a class="btn-directions" href="' + esc(pick(venue.googleMapsUrl) || mapsSearch(query)) +
          '" target="_blank" rel="noopener" data-anim="up" style="--i:2.6">' + text(label('viewRoute')) + '</a>'
        : '') +
      '<div class="venue-closing">' +
      '<h4 class="venue-footer-heading' + (footerHeading ? '' : ' sb-empty') + '" data-anim="up" style="--i:3.3">' + text(footerHeading) + '</h4>' +
      '<p class="venue-footer' + (footer ? '' : ' sb-empty') + '" data-anim="up" style="--i:3.6">' + text(footer) + '</p>' +
      '</div>' +
      '</div></section>';
  }

  function entryScene() {
    const couple = D.couple || {};
    const media = D.media || {};
    const wedding = D.wedding || {};
    const settings = D.settings || {};
    const scratchOn = on(settings.scratchCard, true);
    const countdownOn = on(settings.showCountdown, true) && on(wedding.countdownEnabled, true) &&
      !!pick(wedding.date) && !scratchOn;
    const dateText = pick(wedding.displayDate) || pick(wedding.date);
    const video = pick(media.introVideo);
    const hero = pick(media.heroImage);

    const boxes = [
      ['days', label('days')], ['hours', label('hours')],
      ['mins', label('mins')], ['secs', label('secs')],
    ].map(([unit, caption], index) => '<div class="gg-cd-box"><span class="gg-cd-num" data-unit="' + unit +
      '">' + devanagari('00') + '</span><span class="gg-cd-label">' + text(caption) + '</span></div>').join('');

    const photo = video
      ? '<video class="scroll-scale-img" id="entry-couple-img" src="' + esc(video) +
        '" autoplay muted loop playsinline preload="metadata"></video>'
      : (hero ? '<img id="entry-couple-img" class="scroll-scale-img" src="' + esc(hero) + '" alt="">' : '');

    return '<section id="entry" class="hero-section start-section p-0 sb-scene" data-seconds="8.5">' +
      '<div class="entry-text pb-4 mb-4">' +
      '<div class="ganesh-icon" data-anim="zoom" style="--i:0"><img src="assets/images/entry/ganesh.webp" alt=""></div>' +
      '<h3 class="opening" data-anim="up" style="--i:.6">' + text(couple.openingBlessing || couple.welcomeMessage) + '</h3>' +
      '<h3 class="couplenames" data-anim="up" style="--i:1.6">' + text(couple.brideName) +
      ' <span class="connector">' + text(couple.connector || '') + '</span> ' + text(couple.groomName) + '</h3>' +
      '<div class="gg-scratch" data-anim="up" style="--i:3">' +
      '<div class="scratch-container gg-scratch-card">' +
      '<h1 class="date-text">' + text(dateText) + '</h1>' +
      '<canvas class="scratch-cover" id="gg-scratch-canvas" aria-label="' + esc(label('scratchHint')) + '"></canvas>' +
      '</div>' +
      '<p class="gg-scratch-hint"><span class="gg-scratch-hand" aria-hidden="true">👆</span> ' + text(label('scratchHint')) + '</p>' +
      '<div class="gg-countdown' + (countdownOn ? ' show' : '') + '" aria-live="polite">' + boxes +
      '<p class="gg-cd-done">' + text(label('married')) + '</p></div>' +
      '</div>' +
      '<button type="button" class="sb-scroll-hint" data-scroll-hint data-anim="up" style="--i:3.6">' +
      '<span class="sb-scroll-hint-text">' + text(label('scrollDown')) + '</span>' +
      '<svg class="sb-scroll-hint-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' +
      '</div>' +
      (photo ? '<div class="bottom-scroll-container" data-anim="rise" style="--i:4">' +
        '<div class="sb-float">' + photo + '</div></div>' : '') +
      '<svg class="arrows" data-anim="up" style="--i:5" aria-hidden="true"><path class="a1" d="M0 0 L30 32 L60 0"></path><path class="a2" d="M0 20 L30 52 L60 20"></path><path class="a3" d="M0 40 L30 72 L60 40"></path></svg>' +
      '</section>';
  }

  function personScene(kind) {
    const couple = D.couple || {};
    const families = D.families || {};
    const media = D.media || {};
    const bride = kind === 'bride';
    const name = bride ? (pick(couple.brideFullName) || pick(couple.brideName))
      : (pick(couple.groomFullName) || pick(couple.groomName));
    const details = bride ? (pick(families.brideDetails) || pick(families.brideParents))
      : (pick(families.groomDetails) || pick(families.groomParents));
    const image = bride ? pick(media.brideImage) : pick(media.groomImage);
    return '<section id="' + kind + '-info" class="hero-section hero6 person-section sb-scene" data-seconds="6">' +
      '<div class="rotating-bg"></div>' +
      '<div class="hero-content main-hero-text">' +
      '<div class="gg-person" data-person="' + kind + '">' +
      '<div class="divider-line gg-person-divider" data-anim="unfold" style="--i:calc(.2 + var(--gg-shift, 0))"></div>' +
      '<h1 class="title person-name" data-anim="up" style="--i:calc(.8 + var(--gg-shift, 0))">' + text(name) + '</h1>' +
      '<h3 class="person-details" data-anim="up" style="--i:calc(1.8 + var(--gg-shift, 0))">' + text(details) + '</h3>' +
      '</div></div>' +
      '<div class="bottom-scroll-container gg-person-photos">' +
      '<div class="gg-person-photo" data-person="' + kind + '" data-anim="rise" style="--i:3">' +
      '<div class="sb-float"><img id="' + kind + '-img" class="scroll-scale-img" src="' + esc(image) + '" alt=""></div>' +
      '</div></div></section>';
  }

  function extraScene(extra, index) {
    const framed = extra.layout === 'frame';
    const image = pick(extra.image);
    return '<section id="extra-' + (index + 1) + '" class="hero-section hero6 extra-section' +
      (framed ? '' : ' extra-cutout') + ' sb-scene" data-seconds="7">' +
      '<div class="rotating-bg"></div>' +
      '<div class="hero-content extra-content">' +
      '<h1 class="title extra-title" data-anim="up" style="--i:.4">' + text(extra.title) + '</h1>' +
      '<div class="divider-line" data-anim="unfold" style="--i:1"></div>' +
      '<p class="extra-text" data-anim="up" style="--i:1.4">' + text(extra.message) + '</p>' +
      (framed && image
        ? '<div class="extra-photo" data-anim="rise" style="--i:2.6"><img src="' + esc(image) + '" alt=""></div>'
        : '') +
      '</div>' +
      (!framed && image
        ? '<div class="bottom-scroll-container" data-anim="rise" style="--i:2.6"><div class="sb-float">' +
          '<img class="scroll-scale-img" src="' + esc(image) + '" alt=""></div></div>'
        : '') +
      '</section>';
  }

  function galleryScene() {
    const gallery = D.gallery || {};
    const images = (gallery.images || []).filter(Boolean);
    return '<section id="gallery" class="hero-section hero6 extra-section sb-scene" data-seconds="9">' +
      '<div class="rotating-bg"></div>' +
      '<div class="hero-content extra-content">' +
      '<h1 class="title extra-title" data-anim="up" style="--i:.4">' + text(gallery.title) + '</h1>' +
      '<div class="divider-line" data-anim="unfold" style="--i:1"></div>' +
      '<div class="gg-gallery" data-anim="rise" style="--i:1.6">' +
      images.map((src, index) => '<img src="' + esc(src) + '" alt="" style="--i:' + index + '">').join('') +
      '</div></div></section>';
  }

  function thankyouScene() {
    const thanks = D.thankyou || {};
    const contact = D.contact || {};
    const settings = D.settings || {};
    const people = Array.isArray(contact.contacts) ? contact.contacts : [];
    const lines = people.length
      ? people.map(person => [person.name, person.phone].filter(Boolean).join(' : ')).join('\n')
      : [contact.bridePhone, contact.groomPhone].filter(Boolean).join(' / ');
    const whatsapp = String(contact.whatsappNumber || '').replace(/[^0-9]/g, '');
    const rsvp = on(settings.showRSVP, false) && whatsapp
      ? '<a class="btn-directions" href="https://wa.me/' + whatsapp + '" target="_blank" rel="noopener" data-anim="up" style="--i:3.1">' +
        text(label('rsvp')) + '</a>'
      : '';
    return '<section id="thankyou" class="hero-section thankyou-section sb-scene" data-seconds="7">' +
      '<div class="rotating-bg"></div>' +
      '<div class="hero-content">' +
      '<p class="thank-text" data-anim="up" style="--i:0">' + text(thanks.message) + '</p>' +
      '<div class="divider-line" data-anim="unfold" style="--i:1"></div>' +
      '<h1 class="title" data-anim="up" style="--i:1.4">' + text(thanks.heading) + '</h1>' +
      '<h3 class="names" data-anim="up" style="--i:2; --size:1"><span class="gg-names-col">' + text(thanks.names) + '</span></h3>' +
      (rsvp ? '<br>' + rsvp : '') +
      '<br>' +
      '<p class="contact" data-anim="up" style="--i:2.6">' + text(thanks.contactLabel || '') +
      (lines ? '<br>' + text(lines) : '') + '</p>' +
      '<div class="namaskar" data-anim="zoom" style="--i:3.4">' +
      '<span class="namaskar-hands" role="img" aria-label="🙏">🙏</span>' +
      '<p class="namaskar-text">' + text(thanks.closing) + '</p></div>' +
      '</div></section>';
  }

  /* ------------------------------------------------------------------ */
  /* Build the page                                                      */
  /* ------------------------------------------------------------------ */

  function build() {
    const settings = D.settings || {};
    const design = D.design || {};
    const body = document.body;

    LANG = pick(settings.language) || 'en';
    document.documentElement.lang = LANG;
    body.dataset.lang = LANG;
    if (design.namesFont) body.dataset.namesFont = design.namesFont;
    if (design.namesFontEn) body.dataset.namesFontEn = design.namesFontEn;
    if (design.textFont) body.dataset.textFont = design.textFont;
    if (design.textFontEn) body.dataset.textFontEn = design.textFontEn;
    body.dataset.scratch = on(settings.scratchCard, true) ? 'on' : 'off';
    body.classList.toggle('no-music', !on(settings.showMusic, true) || !pick((D.media || {}).backgroundMusic));

    if (settings.metaTitle) document.title = pick(settings.metaTitle);
    if (settings.metaDescription) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = pick(settings.metaDescription);
    }

    const scenes = [];
    scenes.push(entryScene());
    if (on(settings.showFamilyDetails, true)) {
      scenes.push(personScene('bride'));
      scenes.push(personScene('groom'));
    }
    if (on(settings.showEvents, true)) {
      let eventNumber = 0;
      (D.events || []).filter(event => on(event.enabled, true)).forEach(event => {
        eventNumber++;
        const id = 'event-' + eventNumber;
        scenes.push(eventScene(event, id));
        if (on(event.showMapPage, false)) scenes.push(venueScene(event, id));
      });
    }
    if (on(settings.showGallery, false) && ((D.gallery || {}).images || []).length) scenes.push(galleryScene());
    (D.extras || []).filter(extra => on(extra.enabled, false)).forEach((extra, index) => scenes.push(extraScene(extra, index)));
    scenes.push(thankyouScene());

    const holder = document.getElementById('scenes');
    holder.innerHTML = scenes.join('\n');

    const badge = document.getElementById('door-badge-img');
    const doorBadge = pick((D.media || {}).doorBadge);
    if (badge && doorBadge) badge.src = doorBadge;
    const invited = document.getElementById('invited-badge-img');
    const invitedBadge = pick((D.media || {}).invitedBadge);
    if (invited && invitedBadge) invited.src = invitedBadge;
  }

  /* ------------------------------------------------------------------ */
  /* Doors + scenes                                                      */
  /* ------------------------------------------------------------------ */

  const CONFIG = {
    doorCloseMs: 1700,   // when the opened overlay is removed
    entryDelayMs: 700,   // when the first scene starts animating
    autoOpenMs: 3200,    // the doors open by themselves if nobody taps
  };

  const scenes = () => [...document.querySelectorAll('.sb-scene')];
  const visibleScenes = () => scenes().filter(scene => scene.style.display !== 'none');
  const play = scene => scene && scene.classList.add('sb-play');

  let opened = false;
  let opening = false;
  let playing = false;
  let userPaused = false;
  let autoOpenTimer = null;
  let observer = null;

  function audioElement() { return document.getElementById('bg-audio'); }
  function audioButton() { return document.getElementById('audio-controls'); }

  function startObserver() {
    if (!('IntersectionObserver' in window)) {
      scenes().forEach(play);
      return;
    }
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        play(entry.target);
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.28 });
  }

  function setPlaying(value) {
    playing = value;
    const button = audioButton();
    if (button) button.classList.toggle('is-muted', !value);
  }

  function playAudio() {
    const audio = audioElement();
    if (!audio || !audio.getAttribute('src')) return;
    audio.muted = false;
    const button = audioButton();
    if (button) button.style.display = 'flex';
    audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }

  function openDoors() {
    clearTimeout(autoOpenTimer);
    if (opened || opening) return;
    opening = true;
    const overlay = document.getElementById('door-overlay');
    const settings = D.settings || {};
    if (overlay) overlay.classList.add('open');
    opened = true;
    playAudio();
    const first = visibleScenes()[0];
    setTimeout(() => play(first), CONFIG.entryDelayMs);
    setTimeout(() => {
      if (overlay) overlay.style.display = 'none';
      document.body.classList.remove('doors-locked');
      if (observer) visibleScenes().forEach(scene => { if (scene !== first) observer.observe(scene); });
      else visibleScenes().forEach(play);
      if (!on(settings.scratchCard, true)) startCountdown();
      fitPhotos();
    }, CONFIG.doorCloseMs);
  }

  function setupDoors() {
    const settings = D.settings || {};
    const overlay = document.getElementById('door-overlay');
    if (!overlay) return;
    if (!on(settings.showDoor, true)) {
      overlay.remove();
      document.body.classList.remove('doors-locked');
      play(visibleScenes()[0]);
      visibleScenes().forEach(play);
      if (!on(settings.scratchCard, true)) startCountdown();
      return;
    }
    overlay.setAttribute('aria-label', label('open'));
    overlay.addEventListener('click', openDoors);
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openDoors();
      }
    });
    whenLoaded(() => {
      if (!opened) autoOpenTimer = setTimeout(openDoors, CONFIG.autoOpenMs);
    });
    // Browsers only allow sound after a tap: the first touch anywhere starts the song.
    const resume = event => {
      if (event.target && event.target.closest && event.target.closest('#audio-controls')) return;
      if (opened && !playing && !userPaused) playAudio();
    };
    ['pointerdown', 'touchend', 'keydown'].forEach(type =>
      document.addEventListener(type, resume, { passive: true }));
  }

  function setupScrollHint() {
    const hint = document.querySelector('[data-scroll-hint]');
    if (!hint) return;
    hint.addEventListener('click', event => {
      event.stopPropagation();
      const next = visibleScenes().find(scene => scene.getBoundingClientRect().top > 20);
      if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Music                                                              */
  /* ------------------------------------------------------------------ */

  function setupMusic() {
    const media = D.media || {};
    const settings = D.settings || {};
    const audio = audioElement();
    const button = audioButton();
    const src = pick(media.backgroundMusic);
    if (!audio) return;
    if (!on(settings.showMusic, true) || !src) {
      audio.removeAttribute('src');
      document.body.classList.add('no-music');
      return;
    }
    audio.src = src;
    const start = Math.max(0, Number(media.musicStart) || 0);
    const end = Number(media.musicEnd) || 0;
    audio.loop = !start && !(end > start);
    const jump = () => {
      if (start && audio.currentTime < start - 0.25) {
        try { audio.currentTime = start; } catch (error) { /* applied once the song loads */ }
      }
    };
    audio.addEventListener('play', jump);
    audio.addEventListener('loadedmetadata', jump);
    audio.addEventListener('playing', jump);
    audio.addEventListener('ended', () => {
      if (start || end > start) {
        audio.currentTime = start;
        audio.play().catch(() => {});
      }
    });
    audio.addEventListener('timeupdate', () => {
      if (end > start && audio.currentTime >= end) audio.currentTime = start;
    });
    if (button) {
      button.addEventListener('click', event => {
        event.stopPropagation();
        if (playing) {
          audio.pause();
          userPaused = true;
          setPlaying(false);
        } else {
          userPaused = false;
          playAudio();
        }
      });
    }
    audio.addEventListener('play', () => setPlaying(true));
    audio.addEventListener('pause', () => setPlaying(false));
  }

  /* ------------------------------------------------------------------ */
  /* The wedding moment + countdown                                      */
  /* ------------------------------------------------------------------ */

  function weddingMoment() {
    const wedding = D.wedding || {};
    const settings = D.settings || {};
    if (wedding.dateTime) {
      const when = new Date(wedding.dateTime);
      if (!Number.isNaN(when.getTime())) return when;
    }
    if (!wedding.date) return null;
    const base = new Date(wedding.date + 'T12:00:00');
    if (Number.isNaN(base.getTime())) return null;
    const clockText = plainDigits(pick(wedding.time)).toLowerCase();
    const clock = clockText.match(/(\d{1,2})(?:\s*[:.]\s*(\d{2}))?/);
    let hours = clock ? parseInt(clock[1], 10) : 12;
    const minutes = clock && clock[2] ? parseInt(clock[2], 10) : 0;
    if (/pm|p\.m|दुपार|सायं|संध्या|रात्र|शाम|रात|दोपहर|सायंकाळ/.test(clockText) && hours < 12) hours += 12;
    if (/am|a\.m|सकाळ|पहाट|सुबह|प्रात/.test(clockText) && hours === 12) hours = 0;
    if (hours > 23 || minutes > 59) return null;
    const offset = Number.isFinite(Number(settings.utcOffsetMinutes)) ? Number(settings.utcOffsetMinutes) : 330;
    return new Date(Date.UTC(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes) - offset * 60000);
  }

  function startCountdown() {
    clearInterval(countdownTimer);
    const countdown = document.querySelector('.gg-countdown');
    if (!countdown) return;
    const when = weddingMoment();
    const settings = D.settings || {};
    if (!when || !on(settings.showCountdown, true) || !on((D.wedding || {}).countdownEnabled, true)) return;
    countdown.classList.remove('done');
    countdown.classList.add('show');
    const cells = {};
    countdown.querySelectorAll('[data-unit]').forEach(node => { cells[node.dataset.unit] = node; });
    const set = (node, value) => {
      if (!node) return;
      const shown = devanagari(String(value).padStart(2, '0'));
      if (node.textContent === shown) return;
      node.textContent = shown;
      node.classList.remove('tick');
      void node.offsetWidth;
      node.classList.add('tick');
    };
    const tick = () => {
      const left = when - new Date();
      if (left <= 0) {
        clearInterval(countdownTimer);
        countdown.classList.add('done');
        return;
      }
      set(cells.days, Math.floor(left / 86400000));
      set(cells.hours, Math.floor(left / 3600000) % 24);
      set(cells.mins, Math.floor(left / 60000) % 60);
      set(cells.secs, Math.floor(left / 1000) % 60);
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------ */
  /* Scratch to reveal the date                                          */
  /* ------------------------------------------------------------------ */

  const scratch = { canvas: null, ctx: null, card: null, revealed: false, drawing: false, last: null, moves: 0 };

  function paintCover() {
    const { canvas, ctx, card } = scratch;
    if (!canvas || !ctx || scratch.revealed) return;
    if (document.body.dataset.scratch === 'off') return;
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    const velvet = ctx.createLinearGradient(0, 0, width, height);
    velvet.addColorStop(0, '#5c0010');
    velvet.addColorStop(0.5, '#8b0a1a');
    velvet.addColorStop(1, '#5c0010');
    ctx.fillStyle = velvet;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(237, 201, 104, .22)';
    ctx.lineWidth = 1;
    const step = 14;
    for (let x = -height; x < width + height; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + height, height);
      ctx.moveTo(x + height, 0); ctx.lineTo(x, height);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(237, 201, 104, .45)';
    for (let y = step / 2; y < height; y += step) {
      for (let x = (y / step) % 2 ? step / 2 : 0; x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#edc968';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, width - 8, height - 8);
    ctx.lineWidth = 0.8;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(9, 9, width - 18, height - 18);
    ctx.setLineDash([]);

    const words = String(label('scratchCover')).replace(/\s+/g, ' ').trim();
    ctx.fillStyle = '#edc968';
    ctx.font = '600 16px ' + getComputedStyle(card).fontFamily;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0, 0, 0, .4)';
    ctx.shadowBlur = 4;
    const metrics = ctx.measureText(words);
    const inkWidth = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const inkHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    ctx.fillText(words, (width - inkWidth) / 2 + metrics.actualBoundingBoxLeft, (height - inkHeight) / 2 + metrics.actualBoundingBoxAscent);
    ctx.shadowBlur = 0;
  }

  function scratchAt(point) {
    const { ctx } = scratch;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (scratch.last) ctx.moveTo(scratch.last.x, scratch.last.y);
    else ctx.moveTo(point.x - 0.1, point.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    scratch.last = point;
  }

  function clearedRatio() {
    const { canvas, ctx } = scratch;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let clear = 0;
    let total = 0;
    for (let index = 3; index < data.length; index += 64) {
      total++;
      if (data[index] < 128) clear++;
    }
    return total ? clear / total : 0;
  }

  function celebrate() {
    const sky = document.querySelector('.gg-celebrate');
    const card = scratch.card;
    if (!sky || !card) return;
    const context = sky.getContext('2d');
    sky.classList.add('active');
    const ratio = window.devicePixelRatio || 1;
    const width = sky.offsetWidth;
    const height = sky.offsetHeight;
    sky.width = width * ratio;
    sky.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const from = card.getBoundingClientRect();
    const area = sky.getBoundingClientRect();
    const originX = from.left + from.width / 2 - area.left;
    const originY = from.top + from.height / 2 - area.top;
    const colours = ['#edc968', '#f7dc8c', '#d4af37', '#800000', '#c2185b', '#ff8a80', '#ffffff'];
    const petals = ['#c2185b', '#e57373', '#ff8a65', '#edc968', '#f06292', '#ffffff'];
    const pickOne = list => list[Math.floor(Math.random() * list.length)];
    const parts = [];
    for (let index = 0; index < 140; index++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 7;
      parts.push({
        x: originX, y: originY,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2,
        size: 3 + Math.random() * 5, colour: pickOne(colours),
        shape: pickOne(['star', 'heart', 'petal', 'dot']),
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        life: 1, decay: 0.006 + Math.random() * 0.008, gravity: 0.12,
      });
    }
    for (let index = 0; index < 45; index++) {
      const top = index % 2 === 0;
      parts.push({
        x: top ? Math.random() * width : originX + (Math.random() - 0.5) * 60,
        y: top ? -20 - Math.random() * height * 0.5 : originY,
        vx: top ? (Math.random() - 0.5) * 1.5 : (Math.random() - 0.5) * 6,
        vy: top ? 1 + Math.random() * 2 : -4 - Math.random() * 5,
        size: 6 + Math.random() * 6, colour: pickOne(petals), shape: 'flower',
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.12,
        life: 1.4, decay: 0.004 + Math.random() * 0.002, gravity: 0.25, bounce: true,
      });
    }
    const draw = part => {
      context.save();
      context.translate(part.x, part.y);
      context.rotate(part.rot);
      context.globalAlpha = Math.max(Math.min(part.life, 1), 0);
      context.fillStyle = part.colour;
      const size = part.size;
      context.beginPath();
      if (part.shape === 'star') {
        for (let k = 0; k < 10; k++) {
          const radius = k % 2 ? size * 0.45 : size;
          const angle = k * Math.PI / 5;
          context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }
      } else if (part.shape === 'heart') {
        context.moveTo(0, size * 0.35);
        context.bezierCurveTo(-size, -size * 0.4, -size * 0.4, -size * 1.1, 0, -size * 0.45);
        context.bezierCurveTo(size * 0.4, -size * 1.1, size, -size * 0.4, 0, size * 0.35);
      } else if (part.shape === 'petal') {
        context.ellipse(0, 0, size, size * 0.5, 0, 0, Math.PI * 2);
      } else if (part.shape === 'flower') {
        for (let k = 0; k < 5; k++) {
          const angle = k * Math.PI * 2 / 5;
          context.moveTo(Math.cos(angle) * size * 0.55, Math.sin(angle) * size * 0.55);
          context.ellipse(Math.cos(angle) * size * 0.55, Math.sin(angle) * size * 0.55, size * 0.5, size * 0.32, angle, 0, Math.PI * 2);
        }
        context.fill();
        context.beginPath();
        context.fillStyle = part.colour === '#edc968' ? '#c2185b' : '#f7d25c';
        context.arc(0, 0, size * 0.28, 0, Math.PI * 2);
      } else {
        context.arc(0, 0, size * 0.5, 0, Math.PI * 2);
      }
      context.fill();
      context.restore();
    };
    const frame = () => {
      context.clearRect(0, 0, width, height);
      let alive = 0;
      for (const part of parts) {
        if (part.life <= 0) continue;
        alive++;
        part.vy += part.gravity;
        part.vx *= 0.99;
        part.x += part.vx;
        part.y += part.vy;
        if (part.bounce && part.y > height - part.size) {
          part.y = height - part.size;
          part.vy *= -0.6;
          part.vx *= 0.8;
          part.vr *= 0.7;
        }
        part.rot += part.vr;
        part.life -= part.decay;
        draw(part);
      }
      if (alive) requestAnimationFrame(frame);
      else {
        context.clearRect(0, 0, width, height);
        sky.classList.remove('active');
      }
    };
    requestAnimationFrame(frame);
  }

  function revealDate() {
    if (scratch.revealed) return;
    scratch.revealed = true;
    scratch.drawing = false;
    const hint = document.querySelector('.gg-scratch-hint');
    scratch.canvas.classList.add('cleared');
    if (hint) hint.classList.add('hide');
    scratch.card.classList.add('revealed');
    celebrate();
    setTimeout(startCountdown, 1800);
  }

  function setupScratch() {
    const canvas = document.getElementById('gg-scratch-canvas');
    if (!canvas) return;
    scratch.canvas = canvas;
    scratch.ctx = canvas.getContext('2d', { willReadFrequently: true });
    scratch.card = canvas.closest('.gg-scratch-card');

    const point = event => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const hint = document.querySelector('.gg-scratch-hint');
    const stop = () => {
      scratch.drawing = false;
      scratch.last = null;
      if (!scratch.revealed && clearedRatio() > 0.45) revealDate();
    };

    canvas.addEventListener('pointerdown', event => {
      if (scratch.revealed) return;
      scratch.drawing = true;
      scratch.last = null;
      canvas.setPointerCapture(event.pointerId);
      if (hint) hint.classList.add('hide');
      scratchAt(point(event));
    });
    canvas.addEventListener('pointermove', event => {
      if (!scratch.drawing || scratch.revealed) return;
      scratchAt(point(event));
      if (++scratch.moves % 6 === 0 && clearedRatio() > 0.45) revealDate();
    });
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);

    let size = '';
    const repaint = () => {
      const now = scratch.card.offsetWidth + 'x' + scratch.card.offsetHeight;
      if (now === size) return;
      size = now;
      paintCover();
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(repaint);
    whenLoaded(paintCover);
    window.addEventListener('resize', paintCover);
    if (window.ResizeObserver) new ResizeObserver(repaint).observe(scratch.card);

    // Without the scratch card the date is simply shown and the countdown runs.
    if (document.body.dataset.scratch === 'off') startCountdown();
  }

  /* ------------------------------------------------------------------ */
  /* Small screens: a photo never covers the words above it              */
  /* ------------------------------------------------------------------ */

  const within = (node, scene) => {
    let top = 0;
    for (let element = node; element && element !== scene; element = element.offsetParent) top += element.offsetTop;
    return top;
  };

  function fitPhotos() {
    scenes().forEach(scene => {
      const words = scene.querySelector('.hero-content, .entry-text');
      const holder = scene.querySelector(':scope > .bottom-scroll-container');
      const photos = holder ? [...holder.querySelectorAll('img, video')] : [];
      if (!words || !photos.length || !scene.offsetHeight) return;
      photos.forEach(image => { image.style.maxHeight = ''; });
      holder.style.top = holder.style.bottom = '';
      let end = 0;
      for (const child of words.children) {
        if (child.offsetParent) end = Math.max(end, within(child, scene) + child.offsetHeight);
      }
      const shown = photos.filter(image => image.offsetHeight);
      if (!shown.length) return;
      const photo = shown.reduce((highest, image) => (within(image, scene) < within(highest, scene) ? image : highest));
      const overlap = end + 10 - within(photo, scene);
      if (overlap <= 0) return;
      const bottom = getComputedStyle(holder).bottom;
      if (bottom === 'auto') {
        holder.style.top = within(holder, scene) + overlap + 'px';
      } else {
        const limit = Math.max(photo.offsetHeight - overlap, scene.offsetHeight * 0.2);
        const rest = overlap - (photo.offsetHeight - limit);
        shown.forEach(image => { image.style.maxHeight = limit + 'px'; });
        if (rest > 0 && parseFloat(bottom) > 0) holder.style.bottom = Math.max(0, parseFloat(bottom) - rest) + 'px';
      }
    });
  }

  let fitTimer = null;
  const fitSoon = () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitPhotos, 120);
  };

  /* ------------------------------------------------------------------ */
  /* Boot                                                               */
  /* ------------------------------------------------------------------ */

  function fail(message) {
    const holder = document.getElementById('scenes') || document.body;
    holder.innerHTML = '<div style="max-width:420px;margin:18vh auto;padding:24px;border-radius:16px;' +
      'background:#fdfbf7;color:#800000;font:16px/1.6 Georgia,serif;text-align:center">' +
      '<h2 style="margin:0 0 10px">Invitation data could not be loaded</h2>' +
      '<p style="margin:0">' + esc(message) + '</p>' +
      '<p style="margin:12px 0 0;font-size:13px;color:#5c0010">Open the folder through a small local server ' +
      '(see README.md) so <code>data/invitation.json</code> can be read.</p></div>';
    document.body.classList.remove('doors-locked');
    const overlay = document.getElementById('door-overlay');
    if (overlay) overlay.remove();
  }

  async function boot() {
    try {
      const response = await fetch(DATA_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      D = await response.json();
    } catch (error) {
      fail(String(error && error.message ? error.message : error));
      return;
    }

    build();
    setupDoors();
    setupMusic();
    setupScrollHint();
    setupScratch();
    startObserver();

    if (history.scrollRestoration) history.scrollRestoration = 'manual';
    whenLoaded(() => setTimeout(() => window.scrollTo(0, 0), 10));
    if (document.fonts) document.fonts.ready.then(fitSoon);
    whenLoaded(fitSoon);
    window.addEventListener('resize', fitSoon);
    document.addEventListener('load', event => {
      if (event.target.tagName === 'IMG') fitSoon();
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
