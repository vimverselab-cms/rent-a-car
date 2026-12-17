/* ==========================================================================
   MIDNIGHT DRIVE — FLEET, TRIP TYPES, ROUTES AND FARE RULES
   --------------------------------------------------------------------------
   Everything the site sells lives here. Add a car, change a rate or a route
   fare, and every page updates. Images are hot-linked from free CDNs and are
   listed in assets/CREDITS.md.
   ========================================================================== */

(function () {
  "use strict";

  /* ---- Image helpers ---------------------------------------------------- */
  function unsplash(id, width) {
    return "https://images.unsplash.com/photo-" + id + "?w=" + (width || 1000) + "&q=80&auto=format&fit=crop";
  }
  function pexels(id, width) {
    return "https://images.pexels.com/photos/" + id + "/pexels-photo-" + id + ".jpeg?auto=compress&cs=tinysrgb&w=" + (width || 1000);
  }

  /* A consistent "with driver" detail shot used as the second gallery image. */
  var DETAIL = unsplash("1449965408869-eaa3f722e40d", 1200);

  /* ---- Cars -------------------------------------------------------------
     class  : Sedan | SUV | Microbus | Luxury | Pickup
     rates  : hourly (per hour), fullDay (per day), perKm (outside Dhaka)
     ---------------------------------------------------------------------- */
  var CARS = [
    {
      id: "toyota-corolla-axio-2019",
      name: "Toyota Corolla Axio",
      class: "Sedan",
      seats: 4,
      luggage: 2,
      ac: true,
      fuel: "Octane",
      year: 2019,
      transmission: "Automatic",
      rating: 4.9,
      trips: 312,
      badge: "Most booked",
      desc: "The quiet workhorse of Dhaka traffic. Easy to park, light on fuel and spotless inside — the default choice for a day of meetings.",
      images: [unsplash("1623869675781-80aa31012a5a", 1200), DETAIL],
      rates: { hourly: 450, fullDay: 4200, perKm: 55 },
      features: ["Ice-cold air conditioning", "Bluetooth audio", "USB charging for every row", "Boot fits two cabin bags"]
    },
    {
      id: "hyundai-accent-2020",
      name: "Hyundai Accent",
      class: "Sedan",
      seats: 4,
      luggage: 2,
      ac: true,
      fuel: "Octane",
      year: 2020,
      transmission: "Automatic",
      rating: 4.8,
      trips: 188,
      desc: "A tidy, economical sedan for airport runs and short city trips. Small enough for Banani lanes, comfortable enough for a three-hour wait.",
      images: [unsplash("1619767886558-efdc259cde1a", 1200), DETAIL],
      rates: { hourly: 420, fullDay: 4000, perKm: 52 },
      features: ["Dual-zone AC", "Rear camera", "Phone mount and charger", "Non-smoking cabin"]
    },
    {
      id: "toyota-camry-2022",
      name: "Toyota Camry",
      class: "Sedan",
      seats: 4,
      luggage: 3,
      ac: true,
      fuel: "Octane",
      year: 2022,
      transmission: "Automatic",
      rating: 5.0,
      trips: 96,
      badge: "Executive",
      desc: "A long-wheelbase sedan for clients who work in the back seat. Quieter than the traffic outside, with room for a laptop and a garment bag.",
      images: [pexels(11285174, 1200), DETAIL],
      rates: { hourly: 700, fullDay: 6800, perKm: 70 },
      features: ["Leather rear seats", "Rear climate vents", "Bottled water on request", "Newspaper and umbrella in the boot"]
    },
    {
      id: "honda-civic-2019",
      name: "Honda Civic",
      class: "Sedan",
      seats: 4,
      luggage: 2,
      ac: true,
      fuel: "Octane",
      year: 2019,
      transmission: "Automatic",
      rating: 4.8,
      trips: 142,
      desc: "Sharp handling for the Gulshan–Airport run, with a cabin that stays cool in a Dhaka afternoon. A popular pick for younger executives.",
      images: [pexels(25637368, 1200), DETAIL],
      rates: { hourly: 650, fullDay: 6200, perKm: 65 },
      features: ["Sunroof", "Apple CarPlay", "Rear USB ports", "Sport seats"]
    },
    {
      id: "toyota-fortuner-2021",
      name: "Toyota Fortuner",
      class: "SUV",
      seats: 7,
      luggage: 4,
      ac: true,
      fuel: "Diesel",
      year: 2021,
      transmission: "Automatic",
      rating: 4.9,
      trips: 204,
      badge: "Family pick",
      desc: "The default family SUV for Cox's Bazar and Sylhet runs. High ground clearance, a third row that adults can actually use, and a large boot.",
      images: [pexels(18240248, 1200), DETAIL],
      rates: { hourly: 950, fullDay: 9000, perKm: 92 },
      features: ["7 adult seats", "Rear AC vents", "Roof rails", "Two USB points per row"]
    },
    {
      id: "ford-expedition-2019",
      name: "Ford Expedition",
      class: "SUV",
      seats: 7,
      luggage: 5,
      ac: true,
      fuel: "Octane",
      year: 2019,
      transmission: "Automatic",
      rating: 4.7,
      trips: 88,
      desc: "A full-size American SUV for large families, film crews and luggage-heavy airport runs. Soft ride, generous third row, big boot.",
      images: [unsplash("1533473359331-0135ef1b58bf", 1200), DETAIL],
      rates: { hourly: 1100, fullDay: 10500, perKm: 105 },
      features: ["Power tailgate", "Third-row climate", "Six large suitcases", "Child seat on request"]
    },
    {
      id: "bmw-x5-2020",
      name: "BMW X5",
      class: "SUV",
      seats: 5,
      luggage: 4,
      ac: true,
      fuel: "Octane",
      year: 2020,
      transmission: "Automatic",
      rating: 4.9,
      trips: 61,
      badge: "Luxury SUV",
      desc: "A quiet, planted SUV for executives who prefer to arrive without the drama. Panoramic roof, heated seats and a boot that swallows golf clubs.",
      images: [pexels(7762683, 1200), DETAIL],
      rates: { hourly: 1800, fullDay: 17000, perKm: 150 },
      features: ["Panoramic roof", "Heated and cooled seats", "Harman audio", "Wireless charging"]
    },
    {
      id: "toyota-land-cruiser-2018",
      name: "Toyota Land Cruiser V8",
      class: "SUV",
      seats: 7,
      luggage: 5,
      ac: true,
      fuel: "Diesel",
      year: 2018,
      transmission: "Automatic",
      rating: 4.8,
      trips: 74,
      desc: "For the road after the road ends. Embassy-grade comfort for Chattogram Hill Tracts, Sundarbans approaches and long field visits.",
      images: [pexels(18029606, 1200), DETAIL],
      rates: { hourly: 1500, fullDay: 14500, perKm: 135 },
      features: ["4WD", "Cool box", "Third row", "Snorkel-ready for field trips"]
    },
    {
      id: "toyota-hiace-2020",
      name: "Toyota HiAce",
      class: "Microbus",
      seats: 11,
      luggage: 8,
      ac: true,
      fuel: "Diesel",
      year: 2020,
      transmission: "Manual",
      rating: 4.8,
      trips: 167,
      badge: "Group trips",
      desc: "Eleven seats, a proper luggage bay and a driver who has done the Cox's Bazar highway more times than he can count. Ideal for family groups.",
      images: [pexels(36200411, 1200), DETAIL],
      rates: { hourly: 1300, fullDay: 12500, perKm: 115 },
      features: ["11 passenger seats", "Separate luggage bay", "High roof", "Mic and speaker on request"]
    },
    {
      id: "toyota-noah-2020",
      name: "Toyota Noah",
      class: "Microbus",
      seats: 7,
      luggage: 5,
      ac: true,
      fuel: "Octane",
      year: 2020,
      transmission: "Automatic",
      rating: 4.7,
      trips: 93,
      desc: "A compact seven-seat MPV that fits where a HiAce cannot. Sliding doors, a flat floor and enough legroom for three rows of adults.",
      images: [pexels(37498790, 1200), DETAIL],
      rates: { hourly: 900, fullDay: 8800, perKm: 85 },
      features: ["Sliding side doors", "7 adult seats", "Rear AC", "Flat-folding third row"]
    },
    {
      id: "porsche-panamera-2020",
      name: "Porsche Panamera",
      class: "Luxury",
      seats: 4,
      luggage: 2,
      ac: true,
      fuel: "Octane",
      year: 2020,
      transmission: "Automatic",
      rating: 5.0,
      trips: 39,
      badge: "Signature",
      desc: "The car for a wedding morning, a board dinner or a client who notices details. Black on black, detailed before every booking.",
      images: [unsplash("1503376780353-7e6692767b70", 1400), DETAIL],
      rates: { hourly: 3000, fullDay: 28000, perKm: 230 },
      features: ["Chauffeur in formal uniform", "Massaging rear seats", "Bottled water and mints", "Red-carpet arrival on request"]
    },
    {
      id: "bmw-5-series-2021",
      name: "BMW 5 Series",
      class: "Luxury",
      seats: 4,
      luggage: 3,
      ac: true,
      fuel: "Octane",
      year: 2021,
      transmission: "Automatic",
      rating: 5.0,
      trips: 57,
      desc: "The most requested executive sedan in the fleet. Quiet at 100 km/h, composed in traffic, and discreet enough for a confidential meeting run.",
      images: [unsplash("1555215695-3004980ad54e", 1200), DETAIL],
      rates: { hourly: 2000, fullDay: 19000, perKm: 165 },
      features: ["Nappa leather", "Four-zone climate", "Privacy glass", "Wi-Fi hotspot on request"]
    },
    {
      id: "mercedes-amg-gt-2019",
      name: "Mercedes-AMG GT",
      class: "Luxury",
      seats: 2,
      luggage: 1,
      ac: true,
      fuel: "Octane",
      year: 2019,
      transmission: "Automatic",
      rating: 5.0,
      trips: 28,
      badge: "Weekend only",
      desc: "A two-seat grand tourer for wedding photographs, anniversary dinners and the one weekend you decide to take the long road to Sylhet.",
      images: [unsplash("1553440569-bcc63803a83d", 1200), DETAIL],
      rates: { hourly: 3200, fullDay: 30000, perKm: 240 },
      features: ["Two seats only", "Sport exhaust", "Wedding ribbon on request", "Photographer-friendly stops"]
    },
    {
      id: "ford-mustang-gt-2019",
      name: "Ford Mustang GT",
      class: "Luxury",
      seats: 4,
      luggage: 2,
      ac: true,
      fuel: "Octane",
      year: 2019,
      transmission: "Automatic",
      rating: 4.9,
      trips: 34,
      desc: "A V8 soundtrack for a birthday, a music video or a very good Friday. Four seats, a small boot, and a driver who knows when to behave.",
      images: [unsplash("1494976388531-d1058494cdd8", 1200), DETAIL],
      rates: { hourly: 2500, fullDay: 24000, perKm: 200 },
      features: ["V8 soundtrack", "Two rear seats", "Launch-photo friendly", "Non-smoking cabin"]
    },
    {
      id: "bmw-4-series-coupe-2020",
      name: "BMW 4 Series Coupé",
      class: "Luxury",
      seats: 4,
      luggage: 2,
      ac: true,
      fuel: "Octane",
      year: 2020,
      transmission: "Automatic",
      rating: 4.9,
      trips: 31,
      desc: "A sleek coupé that photographs well at old Dhaka doorways and still cruises to Chattogram without complaint. Popular for engagement shoots.",
      images: [unsplash("1580273916550-e323be2ae537", 1200), DETAIL],
      rates: { hourly: 2200, fullDay: 21000, perKm: 180 },
      features: ["Coupé body", "M Sport seats", "Ambient lighting", "Photo-stop friendly"]
    },
    {
      id: "toyota-hilux-2021",
      name: "Toyota Hilux",
      class: "Pickup",
      seats: 5,
      luggage: 6,
      ac: true,
      fuel: "Diesel",
      year: 2021,
      transmission: "Manual",
      rating: 4.7,
      trips: 71,
      badge: "Cargo & hills",
      desc: "A double-cab pickup for shoot equipment, site visits and the road to Bandarban. Covered bed, tie-down straps and a driver who knows the hill roads.",
      images: [pexels(18240251, 1200), pexels(19143577, 1200), DETAIL],
      rates: { hourly: 950, fullDay: 9000, perKm: 95 },
      features: ["Covered cargo bed", "4WD", "Tie-down straps", "650 kg payload"]
    }
  ];

  /* ---- Trip types -------------------------------------------------------
     rule: "hourly" | "fullDay" | "perKm" | "fixed"
     `fixed` is keyed by car class. `monthly` applies the corporate discount.
     ---------------------------------------------------------------------- */
  var TRIP_TYPES = [
    {
      id: "hourly",
      name: "In-city hourly",
      shortName: "Hourly",
      rule: "hourly",
      minHours: 4,
      includedKmPerHour: 15,
      icon: "timer",
      blurb: "Keep the car and driver on standby for meetings, dinners and hospital runs.",
      notes: "Minimum 4 hours. The first 15 km of every hour are included; extra distance is billed at the car's per-km rate. Fuel and driver included.",
      points: ["4-hour minimum", "15 km included per hour", "AC and fuel included"]
    },
    {
      id: "full-day",
      name: "Full day in the city",
      shortName: "Full day",
      rule: "fullDay",
      includedKm: 100,
      icon: "sun",
      blurb: "One car, one driver, one day. The simplest way to cover a long list of stops.",
      notes: "Up to 10 hours and 100 km inside Dhaka. Additional distance is billed per km; extra hours are billed at the hourly rate.",
      points: ["Up to 10 hours", "100 km included", "Driver waits between stops"]
    },
    {
      id: "outside",
      name: "Outside Dhaka",
      shortName: "Outstation",
      rule: "perKm",
      icon: "route",
      blurb: "Cox's Bazar, Sylhet, Chattogram, the Sundarbans — with a driver who knows the highway.",
      notes: "Fixed route fares or a per-km estimate. Fuel and driver are included; tolls, parking and the driver's night stay are separate.",
      points: ["Fixed route fares", "Return trips at 1.8×", "Night stay ৳800"]
    },
    {
      id: "airport",
      name: "Airport transfer",
      shortName: "Airport",
      rule: "fixed",
      returnable: true,
      icon: "plane",
      blurb: "Meet and greet at Hazrat Shahjalal, with 60 minutes of flight-delay cover.",
      notes: "One-way fixed fare for Hazrat Shahjalal International Airport. 60 minutes of free waiting after landing; then ৳300 per hour.",
      points: ["Meet & greet", "60 min free wait", "Flight tracking on request"],
      fixed: { Sedan: 1800, SUV: 2600, Microbus: 3200, Luxury: 5500, Pickup: 2500 }
    },
    {
      id: "wedding",
      name: "Wedding car",
      shortName: "Wedding",
      rule: "fixed",
      icon: "heart",
      blurb: "A detailed car, a suited chauffeur and enough time for the photographs.",
      notes: "Six hours and 60 km included. Ribbons and flowers on request. The Panamera, 5 Series and AMG GT are the usual picks.",
      points: ["6 hours included", "60 km included", "Decoration on request"],
      fixed: { Sedan: 9000, SUV: 13000, Microbus: 15000, Luxury: 35000, Pickup: 12000 }
    },
    {
      id: "corporate",
      name: "Corporate monthly",
      shortName: "Corporate",
      rule: "fullDay",
      monthly: true,
      monthlyDays: 22,
      discount: 0.15,
      includedKm: 100,
      icon: "briefcase",
      blurb: "A dedicated car and driver for your team, billed once a month.",
      notes: "22 working days, up to 10 hours and 100 km per day. 15% off the standard full-day rate, one invoice, replacement car within four hours.",
      points: ["22-day package", "15% off", "Monthly invoicing"]
    }
  ];

  /* ---- Popular routes ---------------------------------------------------
     fares are one-way, per car class, and include fuel + driver.
     ---------------------------------------------------------------------- */
  var ROUTES = [
    {
      id: "coxs-bazar",
      from: "Dhaka",
      to: "Cox's Bazar",
      region: "Bay of Bengal",
      km: 410,
      blurb: "The long highway south, with a tea stop in Feni and a driver who takes the Sagarika road calmly.",
      image: pexels(37156756, 1200),
      fares: { Sedan: 16000, SUV: 21000, Microbus: 24000, Luxury: 48000, Pickup: 22000 }
    },
    {
      id: "sylhet",
      from: "Dhaka",
      to: "Sylhet",
      region: "Tea country",
      km: 240,
      blurb: "Motorway to Bhabanipur, then the green roads through Srimangal. Our most-booked weekend route.",
      image: pexels(32692905, 1200),
      fares: { Sedan: 11000, SUV: 14500, Microbus: 16500, Luxury: 33000, Pickup: 15000 }
    },
    {
      id: "chattogram",
      from: "Dhaka",
      to: "Chattogram",
      region: "Port city",
      km: 265,
      blurb: "The Dhaka–Chattogram expressway, with an early start if you want to beat the port traffic.",
      image: pexels(36472066, 1200),
      fares: { Sedan: 12000, SUV: 15500, Microbus: 18000, Luxury: 36000, Pickup: 16500 }
    },
    {
      id: "sundarbans",
      from: "Dhaka",
      to: "Khulna",
      region: "Sundarbans gateway",
      km: 320,
      blurb: "The road to the mangrove, via the Padma bridge and the quiet stretches before Khulna.",
      image: pexels(29290592, 1200),
      fares: { Sedan: 14000, SUV: 18000, Microbus: 21000, Luxury: 42000, Pickup: 19000 }
    }
  ];

  /* ---- Extras and house rules (shown in the fare breakdown) ------------- */
  var EXTRAS = {
    driverNightStay: 800,
    airportWaitingPerHour: 300,
    airportFreeWaitMinutes: 60,
    returnMultiplier: 1.8,
    tollsNote: "Tolls and parking are charged at actual cost, with receipts.",
    fuelNote: "City hourly and full-day fares include fuel. Outstation fares include fuel and the driver's allowance.",
    advanceNote: "A 20% advance confirms the car and driver. The balance is paid after the trip.",
    cancellationNote: "Free cancellation up to 24 hours before pickup. Within 24 hours, the advance may be adjusted against a future booking."
  };

  var CLASSES = ["Sedan", "SUV", "Microbus", "Luxury", "Pickup"];
  var MONEY = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

  function moneyLabel(value) {
    return (CONFIG.currency || "৳") + MONEY.format(Math.round(Number(value) || 0));
  }

  /* ---- Fare engine ------------------------------------------------------ */
  function carById(id) {
    for (var i = 0; i < CARS.length; i++) if (CARS[i].id === id) return CARS[i];
    return null;
  }
  function tripById(id) {
    for (var i = 0; i < TRIP_TYPES.length; i++) if (TRIP_TYPES[i].id === id) return TRIP_TYPES[i];
    return null;
  }
  function routeById(id) {
    for (var i = 0; i < ROUTES.length; i++) if (ROUTES[i].id === id) return ROUTES[i];
    return null;
  }
  function routeBetween(from, to) {
    for (var i = 0; i < ROUTES.length; i++) {
      var r = ROUTES[i];
      if (r.from === from && r.to === to) return r;
      if (r.to === from && r.from === to) return r;
    }
    return null;
  }
  function clamp(value, min, max, fallback) {
    var n = Number(value);
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, n));
  }
  function round10(n) { return Math.round(n / 10) * 10; }
  function fixedFor(trip, car) {
    if (!trip || !trip.fixed) return 0;
    return trip.fixed[car.class] || trip.fixed.Sedan || 0;
  }
  function minPrice(trip) {
    var min = Infinity;
    CARS.forEach(function (car) {
      var value = 0;
      if (trip.rule === "hourly") value = car.rates.hourly;
      else if (trip.rule === "fullDay") value = car.rates.fullDay;
      else if (trip.rule === "perKm") value = car.rates.perKm;
      else value = fixedFor(trip, car);
      if (trip.monthly) value = value * (trip.monthlyDays || 22) * (1 - (trip.discount || 0));
      if (value && value < min) min = value;
    });
    return min === Infinity ? 0 : Math.round(min);
  }
  function priceUnit(trip) {
    if (!trip) return "trip";
    if (trip.rule === "hourly") return "hour";
    if (trip.rule === "fullDay") return trip.monthly ? "month" : "day";
    if (trip.rule === "perKm") return "km";
    return "trip";
  }

  function estimate(input) {
    input = input || {};
    var car = carById(input.carId) || CARS[0];
    var trip = tripById(input.tripTypeId) || TRIP_TYPES[0];
    var route = input.routeId ? routeById(input.routeId) : null;
    var days = clamp(input.days, 1, 60, 1);
    var hours = clamp(input.hours, 1, 24, trip.minHours || 4);
    var nights = clamp(input.nights, 0, 30, 0);
    var km = clamp(input.km, 0, 5000, route ? route.km : 0);
    var returnTrip = !!input.returnTrip;
    var lines = [];
    var base = 0;
    var extraKm = 0;
    var extraKmCost = 0;
    var includedKm = 0;
    var discount = 0;

    if (trip.rule === "hourly") {
      hours = Math.max(hours, trip.minHours || 4);
      base = hours * car.rates.hourly;
      lines.push({ label: hours + " hour" + (hours === 1 ? "" : "s") + " × " + moneyLabel(car.rates.hourly), value: base });
      includedKm = (trip.includedKmPerHour || 15) * hours;
      extraKm = Math.max(0, Math.round(km - includedKm));
      if (extraKm > 0) {
        extraKmCost = extraKm * car.rates.perKm;
        lines.push({ label: "Extra distance · " + extraKm + " km", value: extraKmCost });
      }
    } else if (trip.rule === "fullDay") {
      if (trip.monthly) days = Math.max(1, Number(input.days) || trip.monthlyDays || 22);
      base = days * car.rates.fullDay;
      lines.push({ label: days + " day" + (days === 1 ? "" : "s") + " × " + moneyLabel(car.rates.fullDay), value: base });
      includedKm = (trip.includedKm || 100) * days;
      extraKm = Math.max(0, Math.round(km - includedKm));
      if (extraKm > 0) {
        extraKmCost = extraKm * car.rates.perKm;
        lines.push({ label: "Extra distance · " + extraKm + " km", value: extraKmCost });
      }
      if (trip.monthly) {
        discount = round10(base * (trip.discount || 0));
        lines.push({ label: "Corporate package · " + Math.round((trip.discount || 0) * 100) + "% off", value: -discount });
      }
    } else if (trip.rule === "perKm") {
      var multiplier = returnTrip ? (EXTRAS.returnMultiplier || 1.8) : 1;
      if (route) {
        var oneWay = route.fares[car.class] || route.fares.Sedan;
        base = Math.round(oneWay * multiplier);
        lines.push({
          label:
            (input.from || route.from) +
            " → " +
            (input.to || route.to) +
            (returnTrip ? " (return)" : " (one way)"),
          value: base
        });
        km = route.km * (returnTrip ? 2 : 1);
      } else {
        km = Math.max(1, km);
        base = Math.round(km * car.rates.perKm * multiplier);
        lines.push({ label: km + " km × " + moneyLabel(car.rates.perKm) + " per km", value: base });
        if (returnTrip) lines.push({ label: "Return trip · same driver", value: 0, muted: true });
      }
    } else {
      base = fixedFor(trip, car);
      if (returnTrip && trip.returnable) base = base * 2;
      lines.push({ label: trip.name + " · " + car.class, value: base });
    }

    var nightsCost = 0;
    if (trip.rule === "perKm" && nights > 0) {
      nightsCost = nights * EXTRAS.driverNightStay;
      lines.push({
        label: "Driver night stay · " + nights + " night" + (nights === 1 ? "" : "s"),
        value: nightsCost
      });
    }

    var total = round10(Math.max(0, base + extraKmCost + nightsCost - discount));
    var advance = round10((total * (CONFIG.advancePercent || 0)) / 100);

    return {
      car: car,
      trip: trip,
      route: route,
      days: days,
      hours: hours,
      km: km,
      nights: nights,
      returnTrip: returnTrip,
      includedKm: includedKm,
      extraKm: extraKm,
      base: base,
      extraKmCost: extraKmCost,
      nightsCost: nightsCost,
      discount: discount,
      lines: lines,
      total: total,
      advance: advance
    };
  }

  window.CARS = CARS;
  window.TRIP_TYPES = TRIP_TYPES;
  window.ROUTES = ROUTES;
  window.EXTRAS = EXTRAS;
  window.Fare = {
    classes: CLASSES,
    carById: carById,
    tripById: tripById,
    routeById: routeById,
    routeBetween: routeBetween,
    fixedFor: fixedFor,
    minPrice: minPrice,
    priceUnit: priceUnit,
    estimate: estimate,
    round10: round10
  };
})();
