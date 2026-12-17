/* ==========================================================================
   MIDNIGHT DRIVE — CAR DETAIL PAGE
   Renders the car from fleet.js, builds the gallery, runs the live estimator
   and saves the booking draft for booking.html.
   ========================================================================== */

(function () {
  "use strict";

  var cars = window.CARS || [];
  var C = window.CONFIG || {};
  var fare = window.Fare;
  var STORE = window.Store;
  var FALLBACK = "/assets/img/fallback-car.svg";
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var params = new URLSearchParams(window.location.search);
  var requestedId = (params.get("id") || "").trim();
  var car = null;
  var images = [];
  var galleryIndex = 0;
  var viewer = null;
  var viewerIndex = 0;
  var state = {
    tripId: "full-day",
    routeId: "sylhet",
    km: 240,
    days: 1,
    hours: 4,
    extraKm: 0,
    nights: 0,
    date: "",
    time: "08:00",
    returnTrip: false,
    estimate: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return STORE ? STORE.esc(value) : String(value == null ? "" : value);
  }

  function money(value) {
    return STORE ? STORE.money(value) : "৳" + value;
  }

  function icons() {
    if (window.lucide) window.lucide.createIcons();
  }

  function meta(selector, value, attribute) {
    var el = document.querySelector(selector);
    if (el) el.setAttribute(attribute || "content", value);
  }

  /* ======================================================================
     Static content
     ====================================================================== */
  function renderStatic() {
    var firstImage = images[0] || FALLBACK;
    $("crumb-car").textContent = car.name;
    $("car-title").textContent = car.name;
    $("car-class-pill").textContent = car.class;
    $("car-id-pill").textContent = "ID: " + car.id;
    $("car-rating").textContent = car.rating.toFixed(1);
    $("car-trips").textContent = car.trips + " trips this year";
    $("car-year").textContent = car.year;
    $("car-transmission").textContent = car.transmission;
    $("car-desc").textContent = car.desc;
    $("rates-class").textContent = car.class + " class";
    $("book-name").textContent = car.name;
    $("book-sub").textContent = car.class + " · " + car.seats + " seats · with driver";
    $("book-img").src = firstImage;
    $("book-img").alt = car.name;
    $("advance-label").textContent = "Advance " + (C.advancePercent || 20) + "%";
    var asideAdvance = $("aside-advance-label");
    if (asideAdvance) asideAdvance.textContent = "Advance " + (C.advancePercent || 20) + "% to confirm";

    document.title = car.name + " — Chauffeur-Driven " + car.class + " Car Rental | " + (C.brandName || "Midnight Drive");
    meta('meta[name="description"]', car.desc + " Hire the " + car.name + " with a professional driver in Dhaka. Hourly, full-day and outstation rates with a live estimate.");
    meta('meta[property="og:title"]', car.name + " — Chauffeur-Driven " + car.class + " Car Rental | " + C.brandName);
    meta('meta[property="og:description"]', car.desc);
    meta('meta[property="og:image"]', firstImage);
    meta('meta[property="og:url"]', "https://midnightdrive.com.bd/car.html?id=" + encodeURIComponent(car.id));
    meta('meta[name="twitter:title"]', car.name + " — Midnight Drive");
    meta('meta[name="twitter:description"]', car.desc);
    meta('meta[name="twitter:image"]', firstImage);
    meta('link[rel="canonical"]', "https://midnightdrive.com.bd/car.html?id=" + encodeURIComponent(car.id), "href");

    var brand = car.name.split(" ")[0];
    var data = {
      "@context": "https://schema.org",
      "@type": "Car",
      name: car.name,
      brand: { "@type": "Brand", name: brand },
      model: car.name.split(" ").slice(1).join(" "),
      vehicleSeatingCapacity: car.seats,
      numberOfDoors: 4,
      fuelType: car.fuel === "Diesel" ? "Diesel" : "Petrol",
      vehicleTransmission: car.transmission,
      image: car.images,
      description: car.desc,
      offers: {
        "@type": "Offer",
        priceCurrency: "BDT",
        price: String(car.rates.hourly),
        availability: "https://schema.org/InStock",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: String(car.rates.hourly),
          priceCurrency: "BDT",
          unitText: "HOUR"
        }
      }
    };
    var json = document.getElementById("car-jsonld");
    if (json) json.textContent = JSON.stringify(data);
  }

  function renderSpecs() {
    var host = $("car-specs");
    if (!host) return;
    var specs = [
      ["users", "Seats", car.seats + " adults"],
      ["luggage", "Luggage", car.luggage + " large bags"],
      ["snowflake", "Air conditioning", car.ac ? "Yes, throughout" : "No"],
      ["fuel", "Fuel", car.fuel],
      ["calendar", "Year", String(car.year)],
      ["settings-2", "Transmission", car.transmission],
      ["user-round-check", "Driver", "Included"],
      ["shield-check", "Insurance", "Passenger cover"]
    ];
    host.innerHTML = specs
      .map(function (item) {
        return (
          '<div class="spec-cell">' +
            '<i data-lucide="' + item[0] + '" aria-hidden="true"></i>' +
            '<span>' + esc(item[1]) + '</span>' +
            '<strong>' + esc(item[2]) + '</strong>' +
          '</div>'
        );
      })
      .join("");
    icons();
  }

  function renderRates() {
    var host = $("rates-body");
    if (!host) return;
    var airport = fare.tripById("airport");
    var wedding = fare.tripById("wedding");
    var rows = [
      ["Hourly in the city", "4-hour minimum · 15 km included per hour", money(car.rates.hourly) + " / hour"],
      ["Full day in the city", "Up to 10 hours · 100 km included", money(car.rates.fullDay) + " / day"],
      ["Outside Dhaka", "Per km · fuel and driver included", money(car.rates.perKm) + " / km"],
      ["Airport transfer", "One way · 60 minutes of free waiting", money(fare.fixedFor(airport, car))],
      ["Wedding car", "6 hours · 60 km · decoration on request", money(fare.fixedFor(wedding, car))]
    ];
    host.innerHTML = rows
      .map(function (row) {
        return (
          "<tr>" +
            "<td><strong>" + esc(row[0]) + "</strong></td>" +
            "<td>" + esc(row[1]) + "</td>" +
            "<td><strong>" + esc(row[2]) + "</strong></td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderFeatures() {
    var host = $("car-features");
    if (!host) return;
    host.innerHTML = (car.features || [])
      .map(function (feature) {
        return '<span class="feature-chip"><i data-lucide="check" aria-hidden="true"></i>' + esc(feature) + "</span>";
      })
      .join("");
    icons();
  }

  /* ======================================================================
     Gallery
     ====================================================================== */
  function paintGallery(index) {
    galleryIndex = (index + images.length) % images.length;
    var main = $("gallery-image");
    if (!main) return;
    main.src = images[galleryIndex];
    main.alt = car.name + " — photo " + (galleryIndex + 1) + " of " + images.length;
    document.querySelectorAll("[data-gallery-thumb]").forEach(function (button) {
      var active = Number(button.getAttribute("data-gallery-thumb")) === galleryIndex;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-current", active ? "true" : "false");
    });
  }

  function renderGallery() {
    var main = $("gallery-image");
    if (!main) return;
    main.src = images[0];
    main.alt = car.name + " — photo 1 of " + images.length;
    main.onerror = function () {
      this.onerror = null;
      this.src = FALLBACK;
    };

    var thumbs = $("gallery-thumbs");
    if (thumbs) {
      thumbs.innerHTML = images
        .map(function (src, index) {
          return (
            '<button type="button" class="gallery-thumb' + (index === 0 ? " is-active" : "") + '" data-gallery-thumb="' + index + '" aria-label="Show photo ' + (index + 1) + '" aria-current="' + (index === 0 ? "true" : "false") + '">' +
              '<img src="' + esc(src) + '" alt="' + esc(car.name + " — thumbnail " + (index + 1)) + '" width="400" height="300" loading="lazy" decoding="async" data-fade onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
            "</button>"
          );
        })
        .join("");
      thumbs.addEventListener("click", function (event) {
        var button = event.target.closest("[data-gallery-thumb]");
        if (!button) return;
        paintGallery(Number(button.getAttribute("data-gallery-thumb")));
      });
    }

    var galleryMain = $("gallery-main");
    if (galleryMain) {
      galleryMain.addEventListener("click", function () {
        openViewer(galleryIndex, galleryMain);
      });
    }

    if (galleryMain && finePointer && !reduceMotion) {
      var lens = $("zoom-lens");
      galleryMain.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch" || !lens) return;
        var rect = galleryMain.getBoundingClientRect();
        var x = event.clientX - rect.left;
        var y = event.clientY - rect.top;
        var size = lens.offsetWidth || 170;
        lens.style.backgroundImage = 'url("' + main.currentSrc.replace(/"/g, "") + '")';
        lens.style.left = Math.max(0, Math.min(rect.width - size, x - size / 2)) + "px";
        lens.style.top = Math.max(0, Math.min(rect.height - size, y - size / 2)) + "px";
        lens.style.backgroundPosition = (x / rect.width) * 100 + "% " + (y / rect.height) * 100 + "%";
        galleryMain.classList.add("is-zooming");
      });
      galleryMain.addEventListener("pointerleave", function () {
        galleryMain.classList.remove("is-zooming");
      });
    }

    if (STORE) STORE.fadeImages(thumbs || document);
  }

  function buildViewer() {
    viewer = document.createElement("div");
    viewer.id = "gallery-viewer";
    viewer.className = "viewer";
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", "Photo viewer");
    viewer.setAttribute("aria-hidden", "true");
    viewer.setAttribute("data-overlay", "");
    viewer.innerHTML =
      '<button type="button" class="viewer-scrim" data-overlay-close aria-label="Close photo viewer" tabindex="-1"></button>' +
      '<div class="viewer-stage">' +
        '<img id="viewer-img" alt="" width="1400" height="900" onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
        '<button type="button" class="viewer-btn prev" data-viewer-prev aria-label="Previous photo"><i data-lucide="arrow-left" aria-hidden="true"></i></button>' +
        '<button type="button" class="viewer-btn next" data-viewer-next aria-label="Next photo"><i data-lucide="arrow-right" aria-hidden="true"></i></button>' +
        '<div class="viewer-bar"><span id="viewer-count"></span><span>' + esc(car.name) + "</span></div>" +
      "</div>" +
      '<button type="button" class="icon-btn viewer-close" data-overlay-close data-autofocus aria-label="Close photo viewer"><i data-lucide="x" aria-hidden="true"></i></button>';
    document.body.appendChild(viewer);

    viewer.addEventListener("click", function (event) {
      if (event.target.closest("[data-viewer-prev]")) {
        event.preventDefault();
        paintViewer(viewerIndex - 1);
      } else if (event.target.closest("[data-viewer-next]")) {
        event.preventDefault();
        paintViewer(viewerIndex + 1);
      }
    });

    var swipeStart = null;
    var stage = viewer.querySelector(".viewer-stage");
    stage.addEventListener("pointerdown", function (event) {
      swipeStart = event.clientX;
    });
    stage.addEventListener("pointerup", function (event) {
      if (swipeStart === null) return;
      var delta = event.clientX - swipeStart;
      swipeStart = null;
      if (Math.abs(delta) > 44) paintViewer(viewerIndex + (delta > 0 ? -1 : 1));
    });

    icons();
  }

  function paintViewer(index) {
    viewerIndex = (index + images.length) % images.length;
    var img = $("viewer-img");
    var count = $("viewer-count");
    if (img) {
      img.src = images[viewerIndex];
      img.alt = car.name + " — photo " + (viewerIndex + 1) + " of " + images.length;
    }
    if (count) count.textContent = viewerIndex + 1 + " / " + images.length;
  }

  function openViewer(index, trigger) {
    if (!viewer) buildViewer();
    paintViewer(index);
    if (STORE) STORE.openOverlay(viewer, trigger || $("gallery-main"));
    icons();
  }

  function initViewerKeys() {
    document.addEventListener("keydown", function (event) {
      if (!viewer || !viewer.classList.contains("is-open")) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        paintViewer(viewerIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        paintViewer(viewerIndex + 1);
      }
    });
  }

  /* ======================================================================
     Estimator
     ====================================================================== */
  function populateEstimator() {
    var tripSelect = $("est-trip");
    var routeSelect = $("est-route");
    if (!tripSelect || !routeSelect) return;

    tripSelect.innerHTML = window.TRIP_TYPES.map(function (trip) {
      return '<option value="' + esc(trip.id) + '">' + esc(trip.name) + "</option>";
    }).join("");

    routeSelect.innerHTML =
      '<option value="">Custom distance</option>' +
      window.ROUTES.map(function (route) {
        return '<option value="' + esc(route.id) + '">' + esc(route.from + " → " + route.to + " · " + route.km + " km") + "</option>";
      }).join("");

    var date = $("est-date");
    if (date) {
      date.min = STORE ? STORE.todayISO() : "";
      date.value = STORE ? STORE.addDaysISO(1) : "";
      state.date = date.value;
    }

    tripSelect.value = "full-day";
    routeSelect.value = "sylhet";
    var km = $("est-km");
    if (km) km.value = "240";
    var days = $("est-days");
    if (days) days.value = "1";
    var hours = $("est-hours");
    if (hours) hours.value = "4";
    var extra = $("est-extra-km");
    if (extra) extra.value = "0";
    var nights = $("est-nights");
    if (nights) nights.value = "0";
    var time = $("est-time");
    if (time) time.value = "08:00";

    syncVisibility();
    readState();
    compute();
  }

  function currentTrip() {
    return fare.tripById(state.tripId) || window.TRIP_TYPES[0];
  }

  function syncVisibility() {
    var trip = currentTrip();
    var tokens = [trip.rule, trip.id];
    document.querySelectorAll("[data-show]").forEach(function (el) {
      var allowed = el.getAttribute("data-show").split(/\s+/);
      el.hidden = !allowed.some(function (token) {
        return tokens.indexOf(token) !== -1;
      });
    });
  }

  function readState() {
    var tripSelect = $("est-trip");
    var routeSelect = $("est-route");
    var date = $("est-date");
    var time = $("est-time");
    var km = $("est-km");
    var hours = $("est-hours");
    var days = $("est-days");
    var extra = $("est-extra-km");
    var nights = $("est-nights");
    var ret = $("est-return");

    state.tripId = tripSelect ? tripSelect.value : "full-day";
    state.routeId = routeSelect ? routeSelect.value : "";
    state.km = km ? Math.max(1, Number(km.value) || 1) : 0;
    state.hours = hours ? Math.max(1, Number(hours.value) || 4) : 4;
    state.days = days ? Math.max(1, Number(days.value) || 1) : 1;
    state.extraKm = extra ? Math.max(0, Number(extra.value) || 0) : 0;
    state.nights = nights ? Math.max(0, Number(nights.value) || 0) : 0;
    state.date = date ? date.value : "";
    state.time = time ? time.value : "08:00";
    state.returnTrip = ret ? ret.checked : false;
  }

  function onTripChange() {
    readState();
    var trip = currentTrip();
    var days = $("est-days");
    var hours = $("est-hours");
    var routeSelect = $("est-route");
    var km = $("est-km");
    if (trip.monthly && days) days.value = String(trip.monthlyDays || 22);
    else if (trip.rule === "fullDay" && days) days.value = "1";
    if (trip.rule === "hourly" && hours) hours.value = String(Math.max(4, Number(hours.value) || 4));
    if (trip.rule === "perKm") {
      if (routeSelect && !routeSelect.value) routeSelect.value = "sylhet";
      var route = fare.routeById(routeSelect ? routeSelect.value : "");
      if (route && km) km.value = String(route.km);
    }
    syncVisibility();
    readState();
    compute();
  }

  function compute() {
    var trip = currentTrip();
    var route = trip.rule === "perKm" && state.routeId ? fare.routeById(state.routeId) : null;
    var distance = trip.rule === "perKm" ? (route ? route.km : state.km) : state.extraKm;

    var estimate = fare.estimate({
      carId: car.id,
      tripTypeId: trip.id,
      routeId: route ? route.id : null,
      from: route ? route.from : null,
      to: route ? route.to : null,
      km: distance,
      days: state.days,
      hours: state.hours,
      returnTrip: state.returnTrip,
      nights: state.nights
    });
    state.estimate = estimate;

    var linesHost = $("estimate-lines");
    if (linesHost) {
      linesHost.innerHTML = estimate.lines
        .map(function (line) {
          var value = line.muted ? "Included" : line.value < 0 ? "− " + money(Math.abs(line.value)) : money(line.value);
          return '<div class="estimate-line' + (line.muted ? " is-muted" : "") + '"><span>' + esc(line.label) + "</span><strong>" + esc(value) + "</strong></div>";
        })
        .join("");
    }

    var totalEl = $("estimate-total");
    var advanceEl = $("estimate-advance");
    if (totalEl) totalEl.textContent = money(estimate.total);
    if (advanceEl) advanceEl.textContent = money(estimate.advance);

    var bookLines = $("book-lines");
    if (bookLines) {
      bookLines.innerHTML = estimate.lines.slice(0, 3)
        .map(function (line) {
          var value = line.muted ? "Included" : line.value < 0 ? "− " + money(Math.abs(line.value)) : money(line.value);
          return '<div class="estimate-line"><span>' + esc(line.label) + "</span><strong>" + esc(value) + "</strong></div>";
        })
        .join("");
    }
    var bookTotal = $("book-total");
    if (bookTotal) bookTotal.textContent = money(estimate.total);
    var bookAdvance = $("book-advance");
    if (bookAdvance) bookAdvance.textContent = money(estimate.advance);
    var bar = $("bar-price");
    if (bar) bar.textContent = money(estimate.total);

    var note = $("estimate-note");
    if (note) {
      var text = "Tolls, parking and any extra waiting are billed at cost. The final fare is confirmed on WhatsApp.";
      if (trip.id === "airport") text = "One-way fixed fare. The first 60 minutes after landing are free; then ৳300 per hour.";
      else if (trip.id === "wedding") text = "Includes six hours and 60 km. Ribbons, flowers and a suited chauffeur are included on request.";
      else if (trip.rule === "perKm") text = "Fuel and the driver's allowance are included. Tolls, parking and driver night stays (৳800) are separate.";
      note.textContent = text;
    }

    var waMessage =
      "Hi, I want to check the " + car.name + " (ID: " + car.id + ").\n" +
      "Trip: " + trip.name + (route ? " — " + route.from + " → " + route.to : "") + (state.returnTrip ? " (return)" : "") + "\n" +
      "Pickup: " + (state.date ? STORE.fmtDate(state.date) : "") + " at " + STORE.fmtTime(state.time) + "\n" +
      "Website estimate: " + money(estimate.total) + " (advance " + money(estimate.advance) + ").\n" +
      "Please confirm availability.";
    var waHref = STORE.waLink(waMessage);
    ["est-wa", "book-wa"].forEach(function (id) {
      var link = $(id);
      if (link) link.href = waHref;
    });

    document.querySelectorAll("[data-show]").forEach(function (el) {
      // keep the visibility in sync with the current trip after any change
      var allowed = el.getAttribute("data-show").split(/\s+/);
      el.hidden = !allowed.some(function (token) {
        return token === trip.rule || token === trip.id;
      });
    });
  }

  function bindEstimator() {
    var tripSelect = $("est-trip");
    var routeSelect = $("est-route");
    var km = $("est-km");
    var estimateWrap = document.querySelector(".estimator-grid");

    if (tripSelect) {
      tripSelect.addEventListener("change", onTripChange);
    }
    if (routeSelect) {
      routeSelect.addEventListener("change", function () {
        var route = fare.routeById(routeSelect.value);
        if (route && km) km.value = String(route.km);
        readState();
        compute();
      });
    }
    if (km) {
      km.addEventListener("input", function () {
        var route = routeSelect ? fare.routeById(routeSelect.value) : null;
        if (route && Number(km.value) !== route.km) routeSelect.value = "";
        readState();
        compute();
      });
    }
    var daysInput = $("est-days");
    var nightsInput = $("est-nights");
    if (daysInput && nightsInput) {
      daysInput.addEventListener("change", function () {
        if (currentTrip().rule === "perKm") {
          nightsInput.value = String(Math.max(0, (Number(daysInput.value) || 1) - 1));
        }
        readState();
        compute();
      });
    }
    if (estimateWrap) {
      estimateWrap.addEventListener("input", function () {
        readState();
        compute();
      });
      estimateWrap.addEventListener("change", function () {
        readState();
        compute();
      });
    }

    var daysInput = $("est-days");
    var nightsInput = $("est-nights");
    if (daysInput && nightsInput) {
      daysInput.addEventListener("change", function () {
        if (currentTrip().rule === "perKm") {
          nightsInput.value = String(Math.max(0, (Number(daysInput.value) || 1) - 1));
        }
        readState();
        compute();
      });
    }

    ["est-book", "book-cta", "bar-book"].forEach(function (id) {
      var button = $(id);
      if (button) button.addEventListener("click", saveDraftAndGo);
    });
  }

  function saveDraftAndGo() {
    readState();
    var trip = currentTrip();
    var route = trip.rule === "perKm" && state.routeId ? fare.routeById(state.routeId) : null;
    if (!STORE) return;
    var from = "Dhaka";
    var to = "Dhaka";
    if (route) {
      from = route.from;
      to = route.to;
    } else if (trip.id === "airport") {
      to = "Hazrat Shahjalal International Airport";
    } else if (trip.rule === "perKm") {
      to = "Outside Dhaka";
    }
    var km = trip.rule === "perKm" ? (route ? route.km : state.km) : state.extraKm;

    STORE.setDraft({
      carId: car.id,
      tripTypeId: trip.id,
      routeId: route ? route.id : null,
      from: from,
      to: to,
      date: state.date || STORE.addDaysISO(1),
      time: state.time || "08:00",
      days: state.days,
      hours: state.hours,
      km: km,
      returnTrip: state.returnTrip,
      nights: state.nights
    });
    window.location.href = "/booking";
  }

  /* ======================================================================
     Related + recently viewed
     ====================================================================== */
  function relatedCard(item) {
    var href = "/car?id=" + encodeURIComponent(item.id);
    return (
      '<a class="group block overflow-hidden rounded-[16px] border border-line bg-surface shadow-[var(--shadow-sm)] transition hover:border-[var(--border-strong)]" href="' + href + '">' +
        '<span class="block overflow-hidden bg-surface2">' +
          '<img class="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.04]" src="' + esc(item.images[0]) + '" alt="' + esc(item.name) + '" width="600" height="450" loading="lazy" decoding="async" data-fade onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
        '</span>' +
        '<span class="block p-3">' +
          '<span class="block font-display text-[0.94rem] font-semibold tracking-[-0.03em]">' + esc(item.name) + '</span>' +
          '<span class="mt-1 block text-[0.68rem] text-muted">' + esc(item.class) + " · " + money(item.rates.fullDay) + ' / day</span>' +
        '</span>' +
      "</a>"
    );
  }

  function renderRelated() {
    var section = $("related");
    var grid = $("related-grid");
    if (!section || !grid) return;
    var chosen = cars
      .filter(function (item) { return item.id !== car.id && item.class === car.class; })
      .sort(function (a, b) { return b.trips - a.trips; })
      .slice(0, 3);
    if (chosen.length < 3) {
      cars
        .filter(function (item) { return item.id !== car.id && chosen.indexOf(item) === -1; })
        .sort(function (a, b) { return b.rating - a.rating; })
        .slice(0, 3 - chosen.length)
        .forEach(function (item) { chosen.push(item); });
    }
    if (!chosen.length) return;
    grid.innerHTML = chosen.map(relatedCard).join("");
    section.hidden = false;
    icons();
    if (STORE) STORE.fadeImages(grid);
  }

  function renderRecent() {
    var section = $("recent");
    var strip = $("recent-strip");
    if (!section || !strip || !STORE) return;
    var recent = STORE.getRecentCars().filter(function (item) { return item.id !== car.id; }).slice(0, 6);
    if (!recent.length) {
      section.hidden = true;
      return;
    }
    strip.innerHTML = recent
      .map(function (item) {
        return (
          '<a class="recent-item" href="/car?id=' + encodeURIComponent(item.id) + '">' +
            '<img src="' + esc(item.images[0]) + '" alt="' + esc(item.name) + '" width="440" height="330" loading="lazy" decoding="async" data-fade onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
            '<span>' + esc(item.name) + '</span>' +
          "</a>"
        );
      })
      .join("");
    section.hidden = false;
    icons();
    STORE.fadeImages(strip);
    var clear = $("clear-recent");
    if (clear) {
      clear.addEventListener("click", function () {
        STORE.remove(C.storageKeys.recent);
        section.hidden = true;
        STORE.toast("Recently viewed cleared");
      });
    }
  }

  /* ======================================================================
     Not found
     ====================================================================== */
  function showNotFound() {
    var detail = $("car-detail");
    var missing = $("car-not-found");
    if (detail) detail.hidden = true;
    if (missing) missing.hidden = false;
    var bar = document.querySelector(".mobile-bar");
    if (bar) bar.hidden = true;
    document.body.classList.remove("has-bar");
    var related = $("related");
    if (related) related.hidden = true;
    var recent = $("recent");
    if (recent) recent.hidden = true;
    document.title = "Car not found | " + (C.brandName || "Midnight Drive");
    meta('meta[name="description"]', "The car you were looking for is no longer in the Midnight Drive fleet. Browse sedans, SUVs, microbuses, luxury cars and pickups with drivers.");
    var crumb = $("crumb-car");
    if (crumb) crumb.textContent = "Not found";
    icons();
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  function init() {
    if (!fare) return;
    car = requestedId ? fare.carById(requestedId) : fare.carById("porsche-panamera-2020");
    if (!car) {
      showNotFound();
      return;
    }
    if (!requestedId) {
      try {
        history.replaceState(null, "", "/car?id=" + encodeURIComponent(car.id));
      } catch (err) {}
    }

    images = (car.images || []).filter(Boolean);
    if (!images.length) images = [FALLBACK];

    if (STORE) STORE.addRecent(car.id);

    renderStatic();
    renderSpecs();
    renderRates();
    renderFeatures();
    renderGallery();
    populateEstimator();
    bindEstimator();
    initViewerKeys();
    renderRelated();
    renderRecent();
    if (STORE) STORE.reveal();
    icons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
