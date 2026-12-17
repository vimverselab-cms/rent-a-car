/* ==========================================================================
   MIDNIGHT DRIVE — LANDING PAGE
   Hero 3D stage, quick quote, fleet filters, trip flip cards, routes,
   testimonial slider and the small interactive bits.
   ========================================================================== */

(function () {
  "use strict";

  var cars = window.CARS || [];
  var trips = window.TRIP_TYPES || [];
  var routes = window.ROUTES || [];
  var fare = window.Fare;
  var STORE = window.Store;
  var FALLBACK = "/assets/img/fallback-car.svg";
  var PAGE = 8;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(selector, root) {
    return (root || document).querySelector(selector);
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

  function refresh(scope) {
    icons();
    if (STORE) {
      STORE.reveal(scope || document);
      STORE.fadeImages(scope || document);
    }
  }

  function unique(list) {
    var out = [];
    list.forEach(function (item) {
      if (out.indexOf(item) === -1) out.push(item);
    });
    return out;
  }

  function cheapestInClass(className) {
    var pool = cars.filter(function (car) {
      return car.class === className;
    });
    if (!pool.length) pool = cars.slice();
    return pool.slice().sort(function (a, b) {
      return a.rates.fullDay - b.rates.fullDay;
    })[0];
  }

  /* ======================================================================
     Featured car
     ====================================================================== */
  function renderFeatured() {
    var host = document.getElementById("featured-car");
    if (!host) return;
    var car = fare.carById("porsche-panamera-2020") || cars[0];
    if (!car) return;
    var href = "/car?id=" + encodeURIComponent(car.id);
    host.innerHTML =
      '<article class="featured" data-reveal>' +
        '<a class="featured-media" href="' + href + '" aria-label="View the ' + esc(car.name) + '">' +
          '<img src="' + esc(car.images[0]) + '" alt="' + esc(car.name + " — " + car.class + " with chauffeur") + '" width="1400" height="933" loading="lazy" decoding="async" data-fade onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
        '</a>' +
        '<div class="featured-body">' +
          '<span class="pill pill-primary">' + esc(car.badge || "Signature") + '</span>' +
          '<h3 class="featured-name">' + esc(car.name) + '</h3>' +
          '<p class="featured-copy">' + esc(car.desc) + '</p>' +
          '<div class="featured-specs">' +
            '<span><i data-lucide="users" aria-hidden="true"></i>' + car.seats + ' seats</span>' +
            '<span><i data-lucide="luggage" aria-hidden="true"></i>' + car.luggage + ' bags</span>' +
            '<span><i data-lucide="snowflake" aria-hidden="true"></i>AC</span>' +
            '<span><i data-lucide="fuel" aria-hidden="true"></i>' + esc(car.fuel) + '</span>' +
            '<span><i data-lucide="calendar" aria-hidden="true"></i>' + car.year + '</span>' +
          '</div>' +
          '<div class="featured-buy">' +
            '<div><span class="price-from">From / hour</span><div class="featured-price">' + money(car.rates.hourly) + ' <span>· with driver</span></div></div>' +
            '<a class="btn btn-primary" href="' + href + '">View &amp; estimate <i data-lucide="arrow-up-right" aria-hidden="true"></i></a>' +
          '</div>' +
        '</div>' +
        '<span class="featured-index" aria-hidden="true">01 / ' + String(cars.length).padStart(2, "0") + '</span>' +
      '</article>';
    refresh(host);
  }

  /* ======================================================================
     Fleet
     ====================================================================== */
  var fleetState = { className: "All", seats: 0, sort: "recommended", query: "", shown: PAGE };

  function filteredCars() {
    var query = fleetState.query.trim().toLowerCase();
    var list = cars.filter(function (car) {
      if (fleetState.className !== "All" && car.class !== fleetState.className) return false;
      if (fleetState.seats && car.seats < fleetState.seats) return false;
      if (query) {
        var haystack = [car.name, car.class, car.fuel, car.transmission, car.desc]
          .concat(car.features || [])
          .join(" ")
          .toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    });

    if (fleetState.sort === "price-asc") {
      list.sort(function (a, b) { return a.rates.fullDay - b.rates.fullDay; });
    } else if (fleetState.sort === "price-desc") {
      list.sort(function (a, b) { return b.rates.fullDay - a.rates.fullDay; });
    } else if (fleetState.sort === "newest") {
      list.sort(function (a, b) { return b.year - a.year; });
    } else {
      list.sort(function (a, b) { return b.trips - a.trips; });
    }
    return list;
  }

  function spec(icon, label) {
    return '<span class="spec"><i data-lucide="' + icon + '" aria-hidden="true"></i>' + esc(label) + '</span>';
  }

  function carCard(car, index) {
    var href = "/car?id=" + encodeURIComponent(car.id);
    return (
      '<article class="car-card" data-car-card data-car-id="' + esc(car.id) + '" data-reveal>' +
        '<a class="car-media" href="' + href + '" aria-label="View the ' + esc(car.name) + '">' +
          '<img src="' + esc(car.images[0]) + '" alt="' + esc(car.name + " - " + car.class + " with driver") + '" width="1000" height="750" loading="lazy" decoding="async" data-fade onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
          '<span class="car-glare" aria-hidden="true"></span>' +
          '<div class="car-badges">' +
            (car.badge ? '<span class="pill pill-primary">' + esc(car.badge) + '</span>' : "") +
            '<span class="pill pill-glass">' + esc(car.class) + '</span>' +
          '</div>' +
          '<span class="car-driver"><span class="pill pill-glass"><i data-lucide="user-round-check" aria-hidden="true"></i>With driver</span></span>' +
          '<span class="car-index" aria-hidden="true">#' + String(index + 1).padStart(2, "0") + '</span>' +
        '</a>' +
        '<div class="car-body">' +
          '<div class="car-kicker"><span>' + esc(car.class) + " · " + car.year + '</span><span class="inline-flex items-center gap-1"><i data-lucide="star" class="h-3 w-3" aria-hidden="true"></i>' + car.rating.toFixed(1) + '</span></div>' +
          '<h3 class="car-name"><a href="' + href + '">' + esc(car.name) + '</a></h3>' +
          '<div class="car-specs">' +
            spec("users", car.seats + " seats") +
            spec("luggage", car.luggage + " bags") +
            spec("snowflake", "AC") +
            spec("fuel", car.fuel) +
          '</div>' +
          '<div class="car-foot">' +
            '<div><div class="price-from">From / day</div><div class="price-value">' + money(car.rates.fullDay) + ' <span>/ day</span></div></div>' +
            '<a class="car-go" href="' + href + '" aria-label="View and estimate the ' + esc(car.name) + '"><i data-lucide="arrow-up-right" aria-hidden="true"></i></a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderFleet() {
    var grid = document.getElementById("fleet-grid");
    if (!grid) return;
    var list = filteredCars();
    var visible = list.slice(0, fleetState.shown);

    grid.innerHTML = visible.map(carCard).join("");
    grid.hidden = list.length === 0;
    var empty = document.getElementById("fleet-empty");
    if (empty) empty.hidden = list.length !== 0;

    var count = document.getElementById("fleet-count");
    if (count) {
      count.innerHTML = list.length
        ? "Showing <strong>" + visible.length + "</strong> of <strong>" + list.length + "</strong> " + (list.length === 1 ? "car" : "cars")
        : "No cars match";
    }

    var more = document.getElementById("fleet-more");
    if (more) {
      var remaining = list.length - visible.length;
      more.hidden = remaining <= 0;
      more.innerHTML = "Show " + remaining + " more " + (remaining === 1 ? "car" : "cars") + ' <i data-lucide="chevron-down" aria-hidden="true"></i>';
    }

    document.querySelectorAll("[data-class]").forEach(function (button) {
      var active = button.getAttribute("data-class") === fleetState.className;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    var seats = document.getElementById("fleet-seats");
    if (seats) seats.value = String(fleetState.seats);
    var sort = document.getElementById("fleet-sort");
    if (sort) sort.value = fleetState.sort;

    var chip = document.getElementById("query-chip-wrap");
    var chipText = document.getElementById("query-text");
    var clear = document.getElementById("search-clear");
    if (chip) chip.hidden = !fleetState.query;
    if (chipText) chipText.textContent = fleetState.query;
    if (clear) clear.hidden = !fleetState.query;

    refresh(grid);
  }

  function updateClassCounts() {
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var key = el.getAttribute("data-count");
      var count = key === "All" ? cars.length : cars.filter(function (car) { return car.class === key; }).length;
      el.textContent = count;
    });
    var ghost = document.querySelector("[data-fleet-count]");
    if (ghost) ghost.textContent = String(cars.length).padStart(2, "0");
  }

  function initFleet() {
    updateClassCounts();
    renderFeatured();
    renderFleet();

    document.querySelectorAll("[data-class]").forEach(function (button) {
      button.addEventListener("click", function () {
        fleetState.className = button.getAttribute("data-class");
        fleetState.shown = PAGE;
        renderFleet();
      });
    });

    var search = document.getElementById("fleet-search");
    if (search) {
      search.addEventListener("input", function () {
        fleetState.query = search.value;
        fleetState.shown = PAGE;
        renderFleet();
      });
    }

    var seats = document.getElementById("fleet-seats");
    if (seats) {
      seats.addEventListener("change", function () {
        fleetState.seats = Number(seats.value) || 0;
        fleetState.shown = PAGE;
        renderFleet();
      });
    }

    var sort = document.getElementById("fleet-sort");
    if (sort) {
      sort.addEventListener("change", function () {
        fleetState.sort = sort.value;
        renderFleet();
      });
    }

    var more = document.getElementById("fleet-more");
    if (more) {
      more.addEventListener("click", function () {
        fleetState.shown += PAGE;
        renderFleet();
      });
    }

    var reset = function () {
      fleetState = { className: "All", seats: 0, sort: "recommended", query: "", shown: PAGE };
      if (search) search.value = "";
      renderFleet();
      var firstChip = document.querySelector('[data-class="All"]');
      if (firstChip) firstChip.focus({ preventScroll: true });
    };

    var resetButton = document.getElementById("fleet-reset");
    if (resetButton) resetButton.addEventListener("click", reset);

    document.addEventListener("click", function (event) {
      if (event.target.closest("[data-reset-fleet]")) reset();
      if (event.target.closest("#query-clear")) {
        fleetState.query = "";
        if (search) {
          search.value = "";
          search.focus();
        }
        renderFleet();
      }
    });

    var grid = document.getElementById("fleet-grid");
    if (grid && finePointer && !reduceMotion) {
      grid.addEventListener("pointermove", function (event) {
        var card = event.target.closest(".car-card");
        if (!card) return;
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        card.style.setProperty("--rx", ((0.5 - py) * 4.5).toFixed(2) + "deg");
        card.style.setProperty("--ry", ((px - 0.5) * 5).toFixed(2) + "deg");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        card.classList.add("is-tilting");
      });
      grid.addEventListener("pointerout", function (event) {
        var card = event.target.closest(".car-card");
        if (!card || card.contains(event.relatedTarget)) return;
        card.classList.remove("is-tilting");
        ["--rx", "--ry", "--mx", "--my"].forEach(function (property) {
          card.style.removeProperty(property);
        });
      });
    }
  }

  /* ======================================================================
     Trip types
     ====================================================================== */
  function tripCard(trip, index) {
    var unit = fare.priceUnit(trip);
    var price = fare.minPrice(trip);
    var priceHtml = money(price) + (unit === "trip" ? "" : ' <small>/ ' + unit + "</small>");
    return (
      '<div class="flip" data-trip="' + esc(trip.id) + '" data-reveal>' +
        '<div class="flip-inner">' +
          '<div class="flip-face flip-front">' +
            '<div class="trip-top">' +
              '<span class="trip-icon"><i data-lucide="' + esc(trip.icon) + '" aria-hidden="true"></i></span>' +
              '<span class="trip-num">0' + (index + 1) + '</span>' +
            '</div>' +
            '<div>' +
              '<h3 class="trip-name">' + esc(trip.name) + '</h3>' +
              '<p class="trip-blurb">' + esc(trip.blurb) + '</p>' +
            '</div>' +
            '<div class="trip-front-foot">' +
              '<div><div class="trip-from">From</div><div class="trip-price">' + priceHtml + '</div></div>' +
              '<button type="button" class="flip-hint" data-flip aria-expanded="false" aria-label="Show the rules for ' + esc(trip.name) + '">Rules <i data-lucide="rotate-cw" aria-hidden="true"></i></button>' +
            '</div>' +
          '</div>' +
          '<div class="flip-face flip-back">' +
            '<div>' +
              '<div class="trip-back-head"><span>' + esc(trip.name) + '</span><i data-lucide="sliders-horizontal" aria-hidden="true"></i></div>' +
              '<ul class="trip-points">' +
                (trip.points || []).map(function (point) {
                  return '<li><i data-lucide="check" aria-hidden="true"></i>' + esc(point) + '</li>';
                }).join("") +
              '</ul>' +
              '<p class="trip-notes">' + esc(trip.notes) + '</p>' +
            '</div>' +
            '<a class="btn btn-primary btn-sm" href="#fleet" data-trip-pick="' + esc(trip.id) + '">Choose a car <i data-lucide="arrow-right" aria-hidden="true"></i></a>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function initTrips() {
    var grid = document.getElementById("trip-grid");
    if (!grid) return;
    grid.innerHTML = trips.map(tripCard).join("");
    refresh(grid);

    document.addEventListener("click", function (event) {
      var flip = event.target.closest("[data-flip]");
      if (flip) {
        var card = flip.closest(".flip");
        var open = card.classList.toggle("is-flipped");
        flip.setAttribute("aria-expanded", open ? "true" : "false");
        return;
      }
      var pick = event.target.closest("[data-trip-pick]");
      if (pick) {
        event.preventDefault();
        var trip = fare.tripById(pick.getAttribute("data-trip-pick"));
        var select = document.getElementById("qq-trip");
        if (trip && select) {
          select.value = trip.id;
          quickQuote();
          if (STORE) STORE.toast("Showing cars for " + trip.name);
        }
        var fleet = document.getElementById("fleet");
        if (fleet) fleet.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    });
  }

  /* ======================================================================
     Routes
     ====================================================================== */
  function initRoutes() {
    var grid = document.getElementById("route-grid");
    if (!grid) return;
    var layouts = ["wide tall", "slim", "slim", "wide tall"];
    var fareClasses = ["Sedan", "SUV", "Microbus"];
    grid.innerHTML = routes.map(function (route, index) {
      var image = route.image;
      return (
        '<article class="route-card ' + (layouts[index] || "half") + '">' +
          '<img src="' + esc(image) + '" alt="' + esc(route.to + " — " + route.region + ", Bangladesh") + '" width="1200" height="800" loading="lazy" decoding="async" data-fade onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'">' +
          '<div class="route-top"><span class="pill pill-glass">' + esc(route.region) + '</span><span class="route-km">' + route.km + ' km</span></div>' +
          '<div class="route-body">' +
            '<p class="route-km">From ' + esc(route.from) + ' · one way</p>' +
            '<h3 class="route-name">' + esc(route.to) + '<span aria-hidden="true">↗</span></h3>' +
            '<p class="route-blurb">' + esc(route.blurb) + '</p>' +
            '<div class="route-fares">' +
              fareClasses.map(function (className) {
                return '<div class="route-fare">' + className + '<strong>' + money(route.fares[className]) + '</strong></div>';
              }).join("") +
            '</div>' +
            '<button type="button" class="route-cta" data-book-route="' + esc(route.id) + '">Book this route <i data-lucide="arrow-up-right" aria-hidden="true"></i></button>' +
          '</div>' +
        '</article>'
      );
    }).join("");
    refresh(grid);

    grid.addEventListener("click", function (event) {
      var button = event.target.closest("[data-book-route]");
      if (!button) return;
      var route = fare.routeById(button.getAttribute("data-book-route"));
      if (!route) return;
      var car = cheapestInClass("Sedan");
      if (STORE) {
        STORE.setDraft({
          carId: car.id,
          tripTypeId: "outside",
          routeId: route.id,
          from: route.from,
          to: route.to,
          date: STORE.addDaysISO(1),
          time: "07:00",
          days: 1,
          hours: 4,
          returnTrip: false,
          nights: 0
        });
      }
      window.location.href = "/booking";
    });
  }

  /* ======================================================================
     Quick quote
     ====================================================================== */
  var qq = {};

  function quickQuote() {
    if (!qq.trip || !qq.carClass) return;
    var trip = fare.tripById(qq.trip.value) || trips[0];
    var className = qq.carClass.value || "Sedan";
    var car = cheapestInClass(className);
    if (!car) return;

    var route = fare.routeBetween(qq.from.value, qq.to.value);
    var useRoute = trip.rule === "perKm" && route ? route.id : null;
    var distance = trip.rule === "perKm" && route ? route.km : 0;
    var days = trip.monthly ? trip.monthlyDays || 22 : 1;
    var hours = trip.rule === "hourly" ? trip.minHours || 4 : 4;
    var estimate = fare.estimate({
      carId: car.id,
      tripTypeId: trip.id,
      routeId: useRoute,
      from: qq.from.value,
      to: qq.to.value,
      km: distance,
      days: days,
      hours: hours,
      returnTrip: qq.returnTrip && qq.returnTrip.checked,
      nights: 0
    });

    var price = document.getElementById("qq-price");
    var note = document.getElementById("qq-note");
    if (price) price.textContent = money(estimate.total);
    if (note) {
      var tripLabel;
      if (trip.rule === "perKm") tripLabel = qq.from.value + " → " + qq.to.value;
      else if (trip.id === "airport") tripLabel = "HSIA transfer";
      else if (trip.id === "wedding") tripLabel = "Wedding · 6 hours";
      else if (trip.id === "corporate") tripLabel = "Monthly · " + (trip.monthlyDays || 22) + " days";
      else if (trip.rule === "hourly") tripLabel = "In-city · " + (trip.minHours || 4) + "-hour minimum";
      else tripLabel = "In-city · full day";
      note.textContent = className + " · " + tripLabel + (estimate.returnTrip ? " · return" : "") + " · estimate";
    }

    var returnWrap = document.getElementById("qq-return-wrap");
    var returnable = trip.rule === "perKm" || trip.returnable;
    if (returnWrap) returnWrap.hidden = !returnable;
    if (!returnable && qq.returnTrip) qq.returnTrip.checked = false;
  }

  function syncQuickDestinations() {
    if (!qq.from || !qq.to) return;
    var options = [];
    routes.forEach(function (route) {
      if (route.from === qq.from.value) options.push(route.to);
      else if (route.to === qq.from.value) options.push(route.from);
    });
    options = unique(options);
    if (!options.length) options = [qq.from.value === "Dhaka" ? "Sylhet" : "Dhaka"];
    var previous = qq.to.value;
    qq.to.innerHTML = options.map(function (city) {
      return '<option value="' + esc(city) + '">' + esc(city) + '</option>';
    }).join("");
    qq.to.value = options.indexOf(previous) !== -1 ? previous : options[0];
  }

  function initQuickQuote() {
    var form = document.getElementById("quick-quote");
    if (!form) return;
    qq.trip = document.getElementById("qq-trip");
    qq.from = document.getElementById("qq-from");
    qq.to = document.getElementById("qq-to");
    qq.date = document.getElementById("qq-date");
    qq.carClass = document.getElementById("qq-class");
    qq.returnTrip = document.getElementById("qq-return");
    if (!qq.trip || !qq.from || !qq.to || !qq.date || !qq.carClass) return;

    qq.trip.innerHTML = trips.map(function (trip) {
      return '<option value="' + esc(trip.id) + '">' + esc(trip.name) + '</option>';
    }).join("");
    qq.carClass.innerHTML = fare.classes.map(function (className) {
      return '<option value="' + esc(className) + '">' + esc(className) + '</option>';
    }).join("");

    var cities = ["Dhaka"].concat(routes.map(function (route) { return route.to; }));
    qq.from.innerHTML = unique(cities).map(function (city) {
      return '<option value="' + esc(city) + '">' + esc(city) + '</option>';
    }).join("");

    qq.trip.value = "outside";
    qq.from.value = "Dhaka";
    syncQuickDestinations();
    qq.to.value = "Sylhet";
    qq.carClass.value = "Sedan";
    qq.date.min = STORE ? STORE.todayISO() : "";
    qq.date.value = STORE ? STORE.addDaysISO(1) : "";

    ["change", "input"].forEach(function (type) {
      form.addEventListener(type, function (event) {
        if (event.target === qq.from) syncQuickDestinations();
        quickQuote();
      });
    });

    quickQuote();

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var trip = fare.tripById(qq.trip.value) || trips[0];
      var className = qq.carClass.value || "Sedan";
      var car = cheapestInClass(className);
      var route = fare.routeBetween(qq.from.value, qq.to.value);
      if (!car || !STORE) return;
      STORE.setDraft({
        carId: car.id,
        tripTypeId: trip.id,
        routeId: trip.rule === "perKm" && route ? route.id : null,
        from: qq.from.value,
        to: qq.to.value,
        date: qq.date.value || STORE.addDaysISO(1),
        time: "08:00",
        days: trip.monthly ? trip.monthlyDays || 22 : 1,
        hours: trip.rule === "hourly" ? trip.minHours || 4 : 4,
        km: trip.rule === "perKm" && route ? route.km : 0,
        returnTrip: qq.returnTrip ? qq.returnTrip.checked : false,
        nights: 0
      });
      window.location.href = "/booking";
    });
  }

  /* ======================================================================
     Hero 3D stage
     ====================================================================== */
  function initStage() {
    var hero = document.querySelector(".hero");
    var stage = document.getElementById("hero-stage");
    var glare = document.querySelector(".stage-glare");
    if (!hero || !stage || !finePointer || reduceMotion) return;
    var raf = 0;
    var lastX = 0;
    var lastY = 0;

    function apply() {
      var rect = hero.getBoundingClientRect();
      var px = Math.min(1, Math.max(0, (lastX - rect.left) / rect.width));
      var py = Math.min(1, Math.max(0, (lastY - rect.top) / rect.height));
      stage.style.setProperty("--hy", ((px - 0.5) * 7).toFixed(2) + "deg");
      stage.style.setProperty("--hx", ((0.5 - py) * 4.5).toFixed(2) + "deg");
      if (glare) {
        glare.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        glare.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      }
      raf = 0;
    }

    hero.addEventListener(
      "pointermove",
      function (event) {
        lastX = event.clientX;
        lastY = event.clientY;
        if (!raf) raf = window.requestAnimationFrame(apply);
      },
      { passive: true }
    );

    hero.addEventListener("pointerleave", function () {
      stage.style.setProperty("--hy", "0deg");
      stage.style.setProperty("--hx", "0deg");
    });
  }

  /* ======================================================================
     Reviews
     ====================================================================== */
  var testimonials = [
    {
      name: "Nusrat Jahan",
      meta: "Gulshan, Dhaka · Fortuner, 3 days",
      label: "Cox's Bazar · family trip",
      quote: "The driver arrived ten minutes early, the car was cold, and there was a crate of water in the boot. Nobody had to ask.",
      img: "https://i.pravatar.cc/240?img=47"
    },
    {
      name: "Arif Hasan",
      meta: "Banani, Dhaka · Airport transfer",
      label: "HSIA · 2 a.m. pickup",
      quote: "My flight landed at 1:40 in the morning. He was inside arrivals with a board, took the bags, and the fare was exactly what the estimate said.",
      img: "https://i.pravatar.cc/240?img=12"
    },
    {
      name: "Saima Rahman",
      meta: "Uttara, Dhaka · Panamera, wedding",
      label: "Wedding car · Gulshan",
      quote: "The Panamera arrived detailed, with the ribbon tied properly and a driver in a suit. My mother noticed. That is the highest praise available.",
      img: "https://i.pravatar.cc/240?img=32"
    },
    {
      name: "Rezaul Karim",
      meta: "Motijheel, Dhaka · Corporate monthly",
      label: "Corporate · 3 cars",
      quote: "Three cars, three drivers, one invoice. Our field team stopped calling me about transport, which is the point of the whole thing.",
      img: "https://i.pravatar.cc/240?img=5"
    }
  ];

  var reviewIndex = 0;
  var reviewTimer = null;

  function paintReview(index) {
    reviewIndex = (index + testimonials.length) % testimonials.length;
    var item = testimonials[reviewIndex];
    var body = document.getElementById("rev-body");
    var img = document.getElementById("rev-img");
    var label = document.getElementById("rev-label");
    var quote = document.getElementById("rev-quote");
    var name = document.getElementById("rev-name");
    var meta = document.getElementById("rev-meta");
    var dots = document.getElementById("rev-dots");
    if (!body || !img) return;

    function set() {
      img.src = item.img;
      img.alt = "Portrait of " + item.name;
      if (label) label.textContent = item.label;
      if (quote) quote.textContent = "“" + item.quote + "”";
      if (name) name.textContent = item.name;
      if (meta) meta.textContent = item.meta;
      if (dots) {
        dots.innerHTML = testimonials.map(function (_, i) {
          return '<button type="button" class="review-dot' + (i === reviewIndex ? " is-active" : "") + '" data-review-dot="' + i + '" aria-label="Show review ' + (i + 1) + '"' + (i === reviewIndex ? ' aria-current="true"' : "") + '></button>';
        }).join("");
      }
      body.classList.remove("is-swapping");
    }

    if (reduceMotion) {
      set();
    } else {
      body.classList.add("is-swapping");
      window.setTimeout(set, 170);
    }
  }

  function initReviews() {
    var feature = document.getElementById("review-feature");
    if (!feature) return;
    paintReview(0);

    feature.addEventListener("click", function (event) {
      var control = event.target.closest("[data-rev]");
      if (control) {
        paintReview(reviewIndex + (control.getAttribute("data-rev") === "next" ? 1 : -1));
        restartReviews();
        return;
      }
      var dot = event.target.closest("[data-review-dot]");
      if (dot) {
        paintReview(Number(dot.getAttribute("data-review-dot")));
        restartReviews();
      }
    });

    function stopReviews() {
      if (reviewTimer) window.clearInterval(reviewTimer);
      reviewTimer = null;
    }

    function startReviews() {
      if (reduceMotion) return;
      stopReviews();
      reviewTimer = window.setInterval(function () {
        paintReview(reviewIndex + 1);
      }, 7000);
    }

    function restartReviews() {
      stopReviews();
      startReviews();
    }

    feature.addEventListener("mouseenter", stopReviews);
    feature.addEventListener("mouseleave", startReviews);
    feature.addEventListener("focusin", stopReviews);
    feature.addEventListener("focusout", startReviews);
    startReviews();

    var more = document.getElementById("reviews-more");
    if (more) {
      more.addEventListener("click", function () {
        document.querySelectorAll("[data-more-review]").forEach(function (card) {
          card.hidden = false;
        });
        more.hidden = true;
        refresh(document.getElementById("review-grid"));
      });
    }
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  function init() {
    if (!fare) return;
    initFleet();
    initTrips();
    initRoutes();
    initQuickQuote();
    initStage();
    initReviews();
    icons();
    if (STORE) {
      STORE.reveal();
      STORE.fadeImages();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
