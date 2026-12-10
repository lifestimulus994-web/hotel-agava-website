/* ═══════════════════════════════════════════
   HOTEL AGAVA — interactions & motion
   ═══════════════════════════════════════════ */
(function () {
  "use strict";

  /* root-absolute asset URLs so pages under /en/ /ru/ /tr/ resolve images from site root */
  function assetURL(u) {
    if (!u) return u;
    if (u.charAt(0) === "/" || /^https?:/i.test(u) || u.indexOf("data:") === 0) return u;
    return "/" + u;
  }

  /* per-language link to a room's landing page (/rooms/<slug>/ or /en/rooms/<slug>/) */
  function roomHref(slug) {
    var L = window.AGAVA_LANG;
    return (L && L !== "ka" ? "/" + L : "") + "/rooms/" + slug + "/";
  }

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ─── Navbar: solid on scroll ─── */
  var navbar = document.getElementById("navbar");
  /* Pages without a hero have a light background from the top, so the
     transparent navbar would render white-on-cream. Lock those solid. */
  var alwaysSolid = !document.getElementById("hero");
  var navSolid;
  function onScrollNav() {
    var solid = alwaysSolid || window.scrollY > 40;
    if (navbar && solid !== navSolid) {
      navbar.classList.toggle("is-solid", solid);
      navSolid = solid;
    }
  }
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  /* Mobile navigation is shared with every page in navigation.js. */

  /* ─── Active nav link on scroll ─── */
  var sections = ["hero", "rooms", "services", "gallery", "contact"];
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".navbar__link"));
  var sectionObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (link) {
        link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) sectionObserver.observe(el);
  });

  /* ═══════════ SECTION IMAGES (about / rooms strip / gallery) ═══════════
     Source of truth: Supabase (js/content.js → AGAVA_STORE).
     Fallback per-section: DEFAULT_CONTENT (used before load, offline, or empty). */
  var DEFAULT_CONTENT = {
    about: [
      { url: "assets/exterior-2.webp", alt: "სასტუმრო აგავას ნათელი ლობი", caption: "" },
      { url: "assets/exterior-1.webp", alt: "სასტუმრო აგავას შენობა ღამით", caption: "" }
    ],
    rooms: [
      { url: "assets/room-jacuzzi-1.webp", alt: "ოთახის ლუქსური ინტერიერი", caption: "" },
      { url: "assets/room-lux-2.webp", alt: "ლუქსი პანორამული ჭერით", caption: "" },
      { url: "assets/room-standard-2.webp", alt: "სტანდარტული ოთახი", caption: "" }
    ],
    gallery_breakfast: [
      { url: "assets/exterior-2.webp", alt: "სასტუმრო აგავას სასადილო და ლობი — საუზმის სივრცე", caption: "საუზმის დარბაზი" },
      { url: "assets/agava-yard-terrace.webp", alt: "სასტუმრო აგავას გადახურული ეზოს ტერასა", caption: "ეზოს ტერასა" }
    ],
    gallery_hotel: [
      { url: "assets/agava-jacuzzi.webp", alt: "სუპერ ლუქსი პირადი ჯაკუზით — სასტუმრო აგავა", caption: "სუპერ ლუქსი ჯაკუზით" },
      { url: "assets/exterior-1.webp", alt: "სასტუმრო აგავას შენობა დიღომში", caption: "ჩვენი შენობა" }
    ]
  };

  /* Photos picked in the admin panel are stored as the original JPG
     (100–340 KB each), but every photo in /assets also exists as WebP at
     480, 800 and full width — the names scripts/srcsets.js uses. Offer the
     browser those; a phone then takes a ~40 KB file instead of the JPG.
     Should a variant ever be missing, the error handler below drops the
     srcset and the original loads instead. */
  function imgAttrs(u, sizes) {
    var store = window.AGAVA_STORE;
    if (store && store.imageURL) u = store.imageURL(u);
    var src = assetURL(u);
    var set = store && store.imageSrcset && store.imageSrcset(src);
    if (set) return 'src="' + src + '" srcset="' + set + '" sizes="' + sizes + '"';
    var m = /^\/assets\/(.+?)(?:-\d+w)?\.(?:jpe?g|png|webp)$/i.exec(src);
    if (!m) return 'src="' + src + '"';
    var b = "/assets/" + m[1];
    return 'src="' + src + '" srcset="' + b + "-480w.webp 480w, " + b + "-800w.webp 800w, " + b +
      '.webp 1600w" sizes="' + sizes + '"';
  }
  window.AGAVA_IMG_ATTRS = imgAttrs;   // booking.js thumbnails use the same responsive set
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && t.hasAttribute("srcset")) t.removeAttribute("srcset");
  }, true);

  function sectionItems(key) {
    var store = window.AGAVA_STORE;
    /* once the DB fetch succeeded it is authoritative — an empty section
       means the client cleared it, so DON'T fall back to defaults. */
    if (store && store.ok) return (store.sections && store.sections[key]) || [];
    return DEFAULT_CONTENT[key] || [];
  }

  function renderContent() {
    var aboutHost = document.getElementById("aboutPhotos");
    if (aboutHost) {
      aboutHost.innerHTML = sectionItems("about").map(function (item, index) {
        return '<figure class="about__photo' + (index === 0 ? " about__photo--1" : " about__photo--2") + '"><img ' + imgAttrs(item.url, "(max-width: 900px) 92vw, 40vw") + ' alt="' + (item.alt || "") + '" loading="lazy" decoding="async"></figure>';
      }).join("");
    }

    function renderGallery(hostId, items) {
      var host = document.getElementById(hostId);
      if (!host) return;
      var group = host.closest ? host.closest(".gallery__group") : null;
      if (!items || !items.length) {
        host.innerHTML = "";
        if (group) group.style.display = "none";   /* no lonely heading */
        return;
      }
      if (group) group.style.display = "";
      host.classList.toggle("gallery__grid--single", items.length === 1);
      host.classList.toggle("gallery__grid--pair", items.length === 2);
      host.innerHTML = items.map(function (item, index) {
        var wide = items.length > 2 && index % 2 === 0;
        return '<figure class="gallery__item' + (wide ? " gallery__item--wide" : "") + ' reveal is-visible"><img ' + imgAttrs(item.url, items.length === 1 ? "(max-width: 700px) 92vw, 900px" : "(max-width: 700px) 92vw, 50vw") + ' alt="' + (item.alt || "") + '" loading="lazy" decoding="async"><figcaption>' + (item.caption || "") + '</figcaption></figure>';
      }).join("");
    }

    renderGallery("galleryBreakfast", sectionItems("gallery_breakfast"));
    renderGallery("galleryHotel", sectionItems("gallery_hotel"));
  }

  renderContent();

  /* ═══════════ ROOMS DATA (single source: js/rooms-data.js) ═══════════ */
  var ROOMS = window.AGAVA_ROOMS_DATA || [];

  window.AGAVA_ROOMS = ROOMS; /* booking.js consumes */

  var SPEC_ICONS = {
    size:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M21 3L3 21M21 3h-6M21 3v6M3 21h6M3 21v-6"/></svg>',
    bed:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 18v-6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 18h20v3H2z"/></svg>',
    guests:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    jacuzzi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 12h16a1 1 0 0 1 1 1 7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7 1 1 0 0 1 1-1z"/><path d="M8 8c0-1 .5-1.5.5-2.5S8 4 8 3M12 8c0-1 .5-1.5.5-2.5S12 4 12 3M16 8c0-1 .5-1.5.5-2.5S16 4 16 3"/></svg>'
  };

  /* ─── Render room grid (Royelle-style tiles) ─── */
  var roomsGrid = document.getElementById("roomsGrid");

  var ARROW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  function tr(s) {
    return window.AGAVA_T ? window.AGAVA_T(s) : s;
  }

  function sliderHTML(room) {
    var multi = room.images.length > 1;
    var roomAlt = tr(room.alt);
    var html = '<div class="room-slider__track">' +
      /* the grid sits below the hero, so even the first photo of each card
         waits for the scroll — eight eager JPGs were competing with the
         hero image, which is what the LCP score measures */
      room.images.map(function (src, idx) {
        var attrs = imgAttrs(src, "(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 380px");
        // Native lazy loading still fetches overlapping, transparent slides.
        // Only expose a slide's URLs when the visitor selects it.
        if (idx > 0) attrs = attrs.replace(/\b(src|srcset|sizes)=/g, 'data-$1=');
        return '<img ' + attrs +
          ' alt="' + roomAlt + '" loading="lazy" decoding="async"' +
          ' class="room-slider__img' + (idx === 0 ? " is-active" : "") + '">';
      }).join("") +
      "</div>";
    if (multi) {
      html +=
        '<button type="button" class="room-slider__arrow room-slider__arrow--prev" data-dir="-1" aria-label="' + tr("წინა ფოტო") + '">' + ARROW_SVG + "</button>" +
        '<button type="button" class="room-slider__arrow room-slider__arrow--next" data-dir="1" aria-label="' + tr("შემდეგი ფოტო") + '">' + ARROW_SVG + "</button>" +
        '<div class="room-slider__dots">' +
          room.images.map(function (_, idx) {
            return '<button type="button" class="room-slider__dot' + (idx === 0 ? " is-active" : "") +
              '" data-idx="' + idx + '" aria-pressed="' + (idx === 0 ? 'true' : 'false') + '" aria-label="' + tr("ფოტო " + (idx + 1)) + '"></button>';
          }).join("") +
        "</div>";
    }
    return html;
  }

  function initSlider(media, total) {
    if (total < 2) return;
    var imgs = media.querySelectorAll(".room-slider__img");
    var dots = media.querySelectorAll(".room-slider__dot");
    var current = 0;

    function goTo(idx) {
      idx = (idx + total) % total;
      if (idx === current) return;
      ["sizes", "srcset", "src"].forEach(function (attr) {
        var value = imgs[idx].getAttribute("data-" + attr);
        if (value) {
          imgs[idx].setAttribute(attr, value);
          imgs[idx].removeAttribute("data-" + attr);
        }
      });
      imgs[current].classList.remove("is-active");
      dots[current].classList.remove("is-active");
      dots[current].setAttribute("aria-pressed", "false");
      imgs[idx].classList.add("is-active");
      dots[idx].classList.add("is-active");
      dots[idx].setAttribute("aria-pressed", "true");
      current = idx;
    }

    media.addEventListener("click", function (e) {
      var arrow = e.target.closest(".room-slider__arrow");
      if (arrow) { goTo(current + parseInt(arrow.getAttribute("data-dir"), 10)); return; }
      var dot = e.target.closest(".room-slider__dot");
      if (dot) goTo(parseInt(dot.getAttribute("data-idx"), 10));
    });

    /* swipe */
    var startX = null;
    media.addEventListener("touchstart", function (e) {
      startX = e.touches[0].clientX;
    }, { passive: true });
    media.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) goTo(current + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });
  }

  /* apply DB room-card images (AGAVA_STORE) onto ROOMS[].images before build */
  function applyRoomImages() {
    var store = window.AGAVA_STORE;
    if (!store || !store.roomImages) return;
    ROOMS.forEach(function (room) {
      var rows = store.roomImages[room.slug];
      if (rows && rows.length) {
        // through imageURL: the booking wizard reads room.images directly, and
        // without the mapping it fetched the two original 6 MB camera uploads
        room.images = rows.map(function (r) { return store.imageURL ? store.imageURL(r.url) : r.url; });
        if (rows[0].alt && !/\.(jpe?g|png|webp|heic)$/i.test(rows[0].alt)) room.alt = rows[0].alt;
      }
    });
  }

  function buildRoomGrid(skipAnim) {
    if (!roomsGrid) return; // Inner pages keep their server-rendered catalogue.
    roomsGrid.innerHTML = "";
    ROOMS.forEach(function (room, i) {
      var tile = document.createElement("article");
      tile.className = "room-tile reveal" + (skipAnim ? " is-visible" : "");
      if (!prefersReducedMotion && !skipAnim) tile.style.setProperty("--d", (i % 3) * 0.08 + "s");
      tile.innerHTML =
        '<div class="room-tile__media room-slider">' +
          sliderHTML(room) +
          '<span class="room-tile__badge">' + room.badge + "</span>" +
          (room.seasonal ? '<span class="room-tile__badge room-tile__badge--season">სეზონური</span>' : "") +
        "</div>" +
        '<div class="room-tile__body">' +
          '<div class="room-tile__meta">' +
            '<p class="room-tile__price">' +
              (room.salePrice
                ? '<s class="price-was">' + room.price + '</s> <span class="price-now">' + room.salePrice + '</span>'
                : room.price) +
              ' ₾<span>/ღამე</span></p>' +
            '<span class="room-tile__count">' + room.count + "</span>" +
          "</div>" +
          '<h3 class="room-tile__title" id="room-title-' + room.slug + '">' + room.name + "</h3>" +
          '<ul class="room-tile__specs">' +
            room.specs.map(function (s) {
              return "<li>" + (SPEC_ICONS[s.icon] || "") + "<span>" + s.text + "</span></li>";
            }).join("") +
          "</ul>" +
          '<div class="room-tile__actions">' +
            '<a class="btn btn--dark" id="room-view-' + room.slug + '" aria-labelledby="room-view-' + room.slug + ' room-title-' + room.slug + '" href="' + roomHref(room.slug) + '">ნახვა</a>' +
            '<button class="btn btn--gold" data-room="' + room.slug + '">დაჯავშნა</button>' +
          "</div>" +
        "</div>";
      tile.setAttribute("data-room-slug", room.slug);
      roomsGrid.appendChild(tile);
      initSlider(tile.querySelector(".room-slider"), room.images.length);
    });

    /* CTA tile */
    var ctaTile = document.createElement("article");
    ctaTile.className = "room-tile room-tile--cta reveal" + (skipAnim ? " is-visible" : "");
    ctaTile.innerHTML =
      '<img src="/assets/logo-128.webp" alt="" aria-hidden="true">' +
      "<h3>ვერ იპოვეთ სასურველი ოთახი?</h3>" +
      "<p>დაგვიკავშირდით და დაგეხმარებით საუკეთესო არჩევანში — შესვლა 13:00, გასვლა 12:00.</p>" +
      '<button class="btn btn--gold" data-open-booking>დაგვიკავშირდით</button>';
    roomsGrid.appendChild(ctaTile);
  }

  buildRoomGrid(false);

  /* Load DB-backed images, then re-render sections + room cards */
  if (window.AGAVA_STORE && window.AGAVA_STORE.load) {
    window.AGAVA_STORE.load().then(function () {
      renderContent();
      applyRoomImages();
      buildRoomGrid(true);
    });
  }

  /* Long-form copy blocks join the reveal. The class is added here, not in
     the markup, so the text stays visible when scripts do not run. */
  document.querySelectorAll(
    ".landing-article .landing-quickfacts, .landing-article .section-title, " +
    ".landing-article .rdp-desc:not(.geo-answer__lead), .landing-article .geo-answer, " +
    ".landing-article .la-svc"
  ).forEach(function (el) {
    // a service card reveals as one piece, not line by line
    if (!el.classList.contains("la-svc") && el.closest(".la-svc")) return;
    el.classList.add("reveal", "la-reveal");
  });

  /* ─── Reveal on scroll (whileInView, once:true) ─── */
  var revealEls = document.querySelectorAll(".reveal");
  if (prefersReducedMotion) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ─── Hero parallax (transform-only, rAF-throttled) ─── */
  var heroBgImg = document.querySelector(".hero__bg img");
  if (heroBgImg && !prefersReducedMotion && window.matchMedia("(hover: hover) and (min-width: 901px)").matches) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (y < window.innerHeight) {
          heroBgImg.style.transform = "translateY(" + y * 0.22 + "px)";
        }
        ticking = false;
      });
    }, { passive: true });
  }

  /* ─── Animated counters ─── */
  var counters = document.querySelectorAll(".stat__num");
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimal") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (prefersReducedMotion) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }
    var duration = 1600;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 4); /* easeOutQuart */
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counterObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  /* Keep the real figures in the DOM so anchor jumps past #stats never leave
     counters stuck at 0; animate only when a counter enters from below. */
  counters.forEach(function (el) {
    if (prefersReducedMotion) return;
    var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (rect && rect.top < 0) return;
    counterObserver.observe(el);
  });

  /* ─── Review bars fill ─── */
  var reviewBars = document.querySelectorAll(".review-bar__fill");
  if (prefersReducedMotion) {
    reviewBars.forEach(function (el) { el.classList.add("is-filled"); });
  } else {
    var barObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-filled");
          barObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    reviewBars.forEach(function (el) { barObserver.observe(el); });
  }

  /* Booking wizard & modals live in js/booking.js */

  /* ─── Footer year ─── */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
