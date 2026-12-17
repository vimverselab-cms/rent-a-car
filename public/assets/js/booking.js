/* ==========================================================================
   MIDNIGHT DRIVE — BOOKING
   Carries the draft from the car page (or the quick quote), keeps the trip
   editable, validates the customer details and hands the whole request to
   WhatsApp. No payment, no backend.
   ========================================================================== */

(function () {
  "use strict";

  var cars = window.CARS || [];
  var trips = window.TRIP_TYPES || [];
  var routes = window.ROUTES || [];
  var fare = window.Fare;
  var STORE = window.Store;
  var C = window.CONFIG || {};
  var FALLBACK = "/assets/img/fallback-car.svg";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var DISTRICTS = [
    "Dhaka", "Faridpur", "Gazipur", "Gopalganj", "Kishoreganj", "Madaripur", "Manikganj", "Munshiganj",
    "Narayanganj", "Narsingdi", "Rajbari", "Shariatpur", "Tangail",
    "Chattogram", "Bandarban", "Brahmanbaria", "Chandpur", "Cumilla", "Cox's Bazar", "Feni", "Khagrachhari",
    "Lakshmipur", "Noakhali", "Rangamati",
    "Rajshahi", "Bogura", "Chapainawabganj", "Joypurhat", "Naogaon", "Natore", "Pabna", "Sirajganj",
    "Khulna", "Bagerhat", "Chuadanga", "Jashore", "Jhenaidah", "Kushtia", "Magura", "Meherpur", "Narail", "Satkhira",
    "Barishal", "Barguna", "Bhola", "Jhalokati", "Patuakhali", "Pirojpur",
    "Sylhet", "Habiganj", "Moulvibazar", "Sunamganj",
    "Rangpur", "Dinajpur", "Gaibandha", "Kurigram", "Lalmonirhat", "Nilphamari", "Panchagarh", "Thakurgaon",
    "Mymensingh", "Jamalpur", "Netrokona", "Sherpur"
  ];

  var els = {};
  var current = {};
  var estimate = null;
  var persistTimer = null;
  var originalSend = "";
  var lastUrl = "";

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

  function number(value, fallback, min, max) {
    var n = Number(value);
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, n));
  }

  function normalizePhone(value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (digits.indexOf("88") === 0) digits = digits.slice(2);
    if (digits.length === 10 && digits.charAt(0) !== "0") digits = "0" + digits;
    return digits;
  }

  /* ======================================================================
     Render options
     ====================================================================== */
  function populateCars() {
    var groups = {};
    cars.forEach(function (car) {
      groups[car.class] = groups[car.class] || [];
      groups[car.class].push(car);
    });
    els.car.innerHTML = fare.classes
      .map(function (className) {
        var list = groups[className];
        if (!list || !list.length) return "";
        return (
          '<optgroup label="' + esc(className) + '">' +
          list.map(function (car) {
            return '<option value="' + esc(car.id) + '">' + esc(car.name) + " — " + money(car.rates.fullDay) + " / day</option>";
          }).join("") +
          "</optgroup>"
        );
      })
      .join("");
  }

  function populateTrips() {
    els.trip.innerHTML = trips
      .map(function (trip) {
        return '<option value="' + esc(trip.id) + '">' + esc(trip.name) + "</option>";
      })
      .join("");
  }

  function populateRoutes() {
    els.route.innerHTML =
      '<option value="">Custom distance</option>' +
      routes
        .map(function (route) {
          return '<option value="' + esc(route.id) + '">' + esc(route.from + " → " + route.to + " · " + route.km + " km") + "</option>";
        })
        .join("");
  }

  function populateDistricts() {
    var options = DISTRICTS.map(function (district) {
      return '<option value="' + esc(district) + '">' + esc(district) + "</option>";
    }).join("");
    els.district.innerHTML = '<option value="">Choose a district</option>' + options;
    els.dropDistrict.innerHTML = '<option value="">Choose a district</option>' + options;
  }

  /* ======================================================================
     Draft + saved details
     ====================================================================== */
  function prefillFromDraft() {
    var draft = STORE.getDraft() || {};
    var params = new URLSearchParams(window.location.search);

    var carId = params.get("car") || draft.carId;
    var car = fare.carById(carId) || fare.carById("toyota-corolla-axio-2019") || cars[0];
    els.car.value = car.id;

    var tripId = params.get("trip") || draft.tripTypeId || "full-day";
    if (!fare.tripById(tripId)) tripId = "full-day";
    els.trip.value = tripId;
    var trip = fare.tripById(tripId);

    var routeId = params.get("route") || draft.routeId || (trip.rule === "perKm" ? "sylhet" : "");
    if (!fare.routeById(routeId)) routeId = "";
    els.route.value = routeId;
    var route = fare.routeById(routeId);

    var today = STORE.todayISO();
    var tomorrow = STORE.addDaysISO(1);
    var date = draft.date && /^\d{4}-\d{2}-\d{2}$/.test(draft.date) ? draft.date : tomorrow;
    if (date < today) date = tomorrow;
    els.date.min = today;
    els.date.value = date;
    els.time.value = draft.time || "08:00";

    els.hours.value = String(draft.hours && draft.hours >= 4 ? draft.hours : 4);
    els.days.value = String(draft.days && draft.days >= 1 ? draft.days : trip.monthly ? trip.monthlyDays || 22 : 1);
    els.km.value = String(draft.km && draft.km >= 1 ? draft.km : route ? route.km : 240);
    els.extraKm.value = String(draft.km && trip.rule !== "perKm" ? draft.km : 0);
    els.nights.value = String(draft.nights && draft.nights > 0 ? draft.nights : 0);
    els.returnTrip.checked = !!draft.returnTrip;

    els.passengers.value = "2";
    els.luggage.value = "2";
  }

  function prefillCustomer() {
    if (!STORE) return;
    var customer = STORE.getCustomer();
    if (customer.name) els.name.value = customer.name;
    if (customer.phone) els.phone.value = customer.phone;
    if (customer.pickup) els.pickup.value = customer.pickup;
    if (customer.district) {
      els.district.value = DISTRICTS.indexOf(customer.district) !== -1 ? customer.district : "Dhaka";
    } else {
      els.district.value = "Dhaka";
    }
  }

  function renderContacts() {
    if (!STORE) return;
    var contacts = STORE.getContacts();
    if (!contacts.length) {
      els.savedWrap.hidden = true;
      els.savedContacts.innerHTML = "";
      return;
    }
    els.savedWrap.hidden = false;
    els.savedContacts.innerHTML = contacts
      .map(function (contact, index) {
        return (
          '<div class="pick-card">' +
            '<button type="button" class="block w-full pr-5 text-left" data-use-contact="' + index + '">' +
              '<strong>' + esc(contact.name || "Saved pickup") + "</strong>" +
              '<span>' + esc(contact.phone || "") + "</span>" +
              '<span>' + esc(contact.pickup || "") + (contact.district ? ", " + esc(contact.district) : "") + "</span>" +
              '<span class="mt-1 block text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-primary">Use this</span>' +
            "</button>" +
            '<button type="button" class="pick-remove" data-remove-contact="' + index + '" aria-label="Remove saved pickup"><i data-lucide="x" aria-hidden="true"></i></button>' +
          "</div>"
        );
      })
      .join("");
    icons();
  }

  function useContact(index) {
    var contact = STORE.getContacts()[Number(index)];
    if (!contact) return;
    if (contact.name) els.name.value = contact.name;
    if (contact.phone) els.phone.value = contact.phone;
    if (contact.pickup) els.pickup.value = contact.pickup;
    if (contact.district && DISTRICTS.indexOf(contact.district) !== -1) els.district.value = contact.district;
    if (contact.drop) els.drop.value = contact.drop;
    if (contact.dropDistrict && DISTRICTS.indexOf(contact.dropDistrict) !== -1) els.dropDistrict.value = contact.dropDistrict;
    clearErrors();
    updateSeatWarning();
    STORE.toast("Saved pickup filled");
  }

  /* ======================================================================
     State + estimate
     ====================================================================== */
  function readState() {
    var car = fare.carById(els.car.value) || cars[0];
    var trip = fare.tripById(els.trip.value) || trips[0];
    var route = trip.rule === "perKm" && els.route.value ? fare.routeById(els.route.value) : null;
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

    current = {
      car: car,
      trip: trip,
      route: route,
      from: from,
      to: to,
      date: els.date.value,
      time: els.time.value || "08:00",
      hours: number(els.hours.value, 4, 4, 24),
      days: number(els.days.value, 1, 1, 60),
      km: number(els.km.value, 1, 1, 5000),
      extraKm: number(els.extraKm.value, 0, 0, 5000),
      nights: number(els.nights.value, 0, 0, 30),
      returnTrip: els.returnTrip.checked,
      passengers: number(els.passengers.value, 1, 0, 99),
      luggage: number(els.luggage.value, 0, 0, 99)
    };
  }

  function syncVisibility() {
    var trip = current.trip || fare.tripById(els.trip.value) || trips[0];
    var tokens = [trip.rule, trip.id];
    document.querySelectorAll("#booking-form [data-show]").forEach(function (el) {
      var allowed = el.getAttribute("data-show").split(/\s+/);
      el.hidden = !allowed.some(function (token) {
        return tokens.indexOf(token) !== -1;
      });
    });
  }

  function updateTripNote() {
    if (!els.tripNote || !current.trip) return;
    els.tripNote.textContent = current.trip.notes;
  }

  function updateSeatWarning() {
    if (!els.seatWarning || !current.car) return;
    var messages = [];
    if (current.passengers > current.car.seats) {
      messages.push("This car seats " + current.car.seats + " passengers. We can send a larger car — add a note and the desk will confirm.");
    }
    if (current.luggage > current.car.luggage) {
      messages.push("This car takes " + current.car.luggage + " large bags. We can arrange extra space or a second car.");
    }
    els.seatWarning.textContent = messages.join(" ");
    els.seatWarning.classList.toggle("hidden", !messages.length);
  }

  function summaryLine(line) {
    var value = line.muted ? "Included" : line.value < 0 ? "− " + money(Math.abs(line.value)) : money(line.value);
    return '<div class="estimate-line' + (line.muted ? " is-muted" : "") + '"><span>' + esc(line.label) + "</span><strong>" + esc(value) + "</strong></div>";
  }

  function updateSummary() {
    if (!current.car || !estimate) return;
    var car = current.car;
    var trip = current.trip;

    if (els.summaryImg) {
      els.summaryImg.src = car.images[0] || FALLBACK;
      els.summaryImg.alt = car.name;
    }
    if (els.summaryName) els.summaryName.textContent = car.name;
    if (els.summarySub) els.summarySub.textContent = car.class + " · " + car.seats + " seats · with driver";

    var rows = [];
    rows.push(["Trip", trip.name]);
    if (current.route) {
      rows.push(["Route", current.route.from + " → " + current.route.to + (current.returnTrip ? " (return)" : "")]);
    } else if (trip.rule === "perKm") {
      rows.push(["Route", current.km + " km" + (current.returnTrip ? " (return)" : "")]);
    }
    if (current.date) rows.push(["Pickup", STORE.fmtDate(current.date) + " · " + STORE.fmtTime(current.time)]);
    if (trip.rule === "hourly") rows.push(["Duration", current.hours + (current.hours === 1 ? " hour" : " hours")]);
    else if (trip.rule === "fullDay") rows.push(["Duration", current.days + (current.days === 1 ? " day" : " days")]);
    else if (trip.rule === "perKm") rows.push(["Duration", current.days + (current.days === 1 ? " day" : " days") + (current.nights ? " · " + current.nights + " night" + (current.nights === 1 ? "" : "s") : "")]);
    else if (trip.id === "wedding") rows.push(["Duration", "6 hours included"]);
    else if (trip.id === "airport") rows.push(["Direction", current.returnTrip ? "Return transfer" : "One way"]);
    rows.push(["Travellers", current.passengers + " · " + current.luggage + " bags"]);

    els.summaryRows.innerHTML = rows
      .map(function (row) {
        return '<div class="summary-row"><span>' + esc(row[0]) + "</span><strong>" + esc(row[1]) + "</strong></div>";
      })
      .join("");

    els.summaryLines.innerHTML = estimate.lines.slice(0, 4).map(summaryLine).join("");
    els.summaryTotal.textContent = money(estimate.total);
    els.summaryAdvance.textContent = money(estimate.advance);
    if (els.summaryAdvanceLabel) els.summaryAdvanceLabel.textContent = "Advance " + (C.advancePercent || 20) + "% to confirm";
    if (els.barPrice) els.barPrice.textContent = money(estimate.total);

    var question = "Hi, I have a question about the " + car.name + (current.date ? " on " + STORE.fmtDate(current.date) : "") + " at " + STORE.fmtTime(current.time) + ".";
    if (els.summaryWa) els.summaryWa.href = STORE.waLink(question);
  }

  function compute() {
    readState();
    var distance = current.trip.rule === "perKm" ? (current.route ? current.route.km : current.km) : current.extraKm;
    estimate = fare.estimate({
      carId: current.car.id,
      tripTypeId: current.trip.id,
      routeId: current.route ? current.route.id : null,
      from: current.from,
      to: current.to,
      km: distance,
      days: current.days,
      hours: current.hours,
      returnTrip: current.returnTrip,
      nights: current.nights
    });
    syncVisibility();
    updateTripNote();
    updateSummary();
    updateSeatWarning();
  }

  /* ======================================================================
     Draft persistence
     ====================================================================== */
  function draftPayload() {
    return {
      carId: current.car ? current.car.id : "",
      tripTypeId: current.trip ? current.trip.id : "full-day",
      routeId: current.route ? current.route.id : null,
      from: current.from,
      to: current.to,
      date: current.date,
      time: current.time,
      days: current.days,
      hours: current.hours,
      km: current.trip && current.trip.rule === "perKm" ? (current.route ? current.route.km : current.km) : current.extraKm,
      returnTrip: current.returnTrip,
      nights: current.nights
    };
  }

  function persistNow() {
    if (STORE && current.car) STORE.setDraft(draftPayload());
  }

  function persistSoon() {
    window.clearTimeout(persistTimer);
    persistTimer = window.setTimeout(persistNow, 420);
  }

  /* ======================================================================
     Validation + errors
     ====================================================================== */
  function fieldError(element, message, list) {
    if (!element) return;
    element.classList.add("field-error");
    element.setAttribute("aria-invalid", "true");
    list.push({ element: element, message: message });
  }

  function clearErrors() {
    document.querySelectorAll("#booking-form .field-error").forEach(function (el) {
      el.classList.remove("field-error");
      el.removeAttribute("aria-invalid");
    });
    if (els.error) els.error.hidden = true;
    if (els.errorList) els.errorList.innerHTML = "";
  }

  function validate() {
    var list = [];
    var today = STORE.todayISO();

    if (!els.date.value) fieldError(els.date, "Choose a pickup date.", list);
    else if (els.date.value < today) fieldError(els.date, "The pickup date cannot be in the past.", list);
    if (!els.time.value) fieldError(els.time, "Choose a pickup time.", list);

    if (els.name.value.trim().length < 2) fieldError(els.name, "Add the passenger's full name.", list);

    var phone = normalizePhone(els.phone.value);
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      fieldError(els.phone, "Add a valid Bangladeshi mobile number, for example 01712345678.", list);
    }

    if (els.pickup.value.trim().length < 5) fieldError(els.pickup, "Add the pickup address — house, road and area.", list);
    if (!els.district.value) fieldError(els.district, "Choose the pickup district.", list);

    var passengers = Number(els.passengers.value);
    if (!isFinite(passengers) || passengers < 1 || passengers > 16) fieldError(els.passengers, "Passengers must be between 1 and 16.", list);
    var luggage = Number(els.luggage.value);
    if (!isFinite(luggage) || luggage < 0 || luggage > 20) fieldError(els.luggage, "Luggage must be between 0 and 20 bags.", list);

    if (current.trip.rule === "perKm" && !current.route && current.km < 1) {
      fieldError(els.km, "Add the distance in kilometres or choose a route.", list);
    }
    if (current.trip.rule === "hourly" && current.hours < 4) {
      fieldError(els.hours, "Hourly bookings start at four hours.", list);
    }

    return list;
  }

  function showErrors(list) {
    if (!list.length) return;
    clearErrors();
    list.forEach(function (item) {
      item.element.classList.add("field-error");
      item.element.setAttribute("aria-invalid", "true");
    });
    els.errorList.innerHTML = list.map(function (item) {
      return "<li>" + esc(item.message) + "</li>";
    }).join("");
    els.error.hidden = false;
    els.error.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    window.setTimeout(function () {
      els.error.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 260);
  }

  /* ======================================================================
     WhatsApp message
     ====================================================================== */
  function durationText() {
    var trip = current.trip;
    if (trip.rule === "hourly") return current.hours + (current.hours === 1 ? " hour" : " hours");
    if (trip.rule === "fullDay") return current.days + (current.days === 1 ? " day" : " days");
    if (trip.rule === "perKm") {
      var text = current.days + (current.days === 1 ? " day" : " days");
      if (current.nights > 0) text += " · " + current.nights + " driver night" + (current.nights === 1 ? "" : "s");
      return text;
    }
    if (trip.id === "wedding") return "6 hours included";
    if (trip.id === "airport") return current.returnTrip ? "return" : "one way";
    return "";
  }

  function tripLine() {
    var trip = current.trip;
    var label = "";
    if (current.route) label = current.route.from + " → " + current.route.to;
    else if (trip.id === "airport") label = "Hazrat Shahjalal (HSIA)";
    else if (trip.rule === "perKm") label = current.km + " km, custom route";
    else if (trip.monthly) label = "Dhaka · monthly";
    else label = "Dhaka city";
    return trip.name + " — " + label + (current.returnTrip ? " (return)" : "");
  }

  function buildMessage(ref) {
    var name = els.name.value.trim();
    var phone = normalizePhone(els.phone.value);
    var pickup = els.pickup.value.trim();
    var district = els.district.value;
    var drop = els.drop.value.trim();
    var dropDistrict = els.dropDistrict.value;
    var flight = els.flight.value.trim();
    var note = els.notes.value.trim().replace(/\s+/g, " ");
    if (note.length > 220) note = note.slice(0, 217) + "...";

    var location = pickup;
    if (district && pickup.toLowerCase().indexOf(district.toLowerCase()) === -1) {
      location += ", " + district;
    }
    if (drop) {
      location += " · Drop: " + drop;
      if (dropDistrict && drop.toLowerCase().indexOf(dropDistrict.toLowerCase()) === -1) {
        location += ", " + dropDistrict;
      }
    }

    var dateLine = STORE.fmtDate(current.date) + ", " + STORE.fmtTime(current.time);
    var duration = durationText();
    if (duration) dateLine += " · " + duration;

    var lines = [
      "🚗 CAR BOOKING REQUEST — Ref: " + ref,
      "",
      "👤 " + name + " · 📞 " + phone,
      "🚘 Car: " + current.car.name + " [ID: " + current.car.id + "]",
      "🧭 Trip: " + tripLine(),
      "📅 " + dateLine,
      "📍 Pickup: " + location,
      "👥 " + current.passengers + (current.passengers === 1 ? " passenger" : " passengers") + " · 🧳 " + current.luggage + (current.luggage === 1 ? " bag" : " bags")
    ];
    if (flight && current.trip.id === "airport") lines.push("✈️ Flight: " + flight);
    if (note) lines.push("📝 Note: " + note);
    lines.push("💰 Estimated fare: " + money(estimate.total) + " (advance " + (C.advancePercent || 20) + "%: " + money(estimate.advance) + ")");
    lines.push("Time: " + STORE.nowStamp());

    var text = lines.join("\n");
    if (text.length > 1800) text = text.slice(0, 1797) + "...";
    return text;
  }

  /* ======================================================================
     Send + success
     ====================================================================== */
  function setBusy(busy) {
    if (!els.send) return;
    els.send.disabled = busy;
    if (els.asideSend) els.asideSend.disabled = busy;
    if (els.barSend) els.barSend.disabled = busy;
    if (busy) {
      els.send.classList.add("is-loading");
      els.send.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Opening WhatsApp…</span>';
    } else {
      els.send.classList.remove("is-loading");
      els.send.innerHTML = originalSend;
      icons();
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    compute();
    var errors = validate();
    if (errors.length) {
      showErrors(errors);
      return;
    }
    clearErrors();

    var ref = STORE.makeRef();
    var message = buildMessage(ref);
    var url = STORE.waLink(message);
    lastUrl = url;

    var entry = {
      ref: ref,
      at: new Date().toISOString(),
      carId: current.car.id,
      carName: current.car.name,
      tripType: current.trip.name,
      route: current.route ? current.route.from + " → " + current.route.to : current.to,
      total: estimate.total,
      advance: estimate.advance,
      status: "opened-whatsapp"
    };
    STORE.addHistory(entry);

    if (els.save.checked) {
      STORE.saveCustomer({
        name: els.name.value.trim(),
        phone: normalizePhone(els.phone.value),
        pickup: els.pickup.value.trim(),
        district: els.district.value
      });
      STORE.saveContact({
        name: els.name.value.trim(),
        phone: normalizePhone(els.phone.value),
        pickup: els.pickup.value.trim(),
        district: els.district.value,
        drop: els.drop.value.trim(),
        dropDistrict: els.dropDistrict.value
      });
    }

    persistNow();
    setBusy(true);

    var win = null;
    try {
      win = window.open(url, "_blank");
      if (win) win.opener = null;
    } catch (err) {}

    window.setTimeout(function () {
      setBusy(false);
      showSuccess(entry, url, win);
    }, 260);
  }

  function renderHistory() {
    if (!els.successHistory) return;
    var list = STORE.getHistory();
    if (!list.length) {
      els.successHistory.innerHTML = '<p class="text-[0.72rem] text-muted">No requests in this browser yet.</p>';
      return;
    }
    els.successHistory.innerHTML = list
      .slice(0, 5)
      .map(function (entry) {
        var date = entry.at ? entry.at.slice(0, 10) : "";
        return (
          '<div class="history-row">' +
            "<div><strong>" + esc(entry.ref) + '</strong><span class="block">' + esc(entry.carName || "") + " · " + esc(entry.tripType || "") + "</span></div>" +
            "<span>" + (date ? esc(STORE.fmtDate(date)) + " · " : "") + esc(money(entry.total)) + '<span class="block">Opened in WhatsApp</span></span>' +
          "</div>"
        );
      })
      .join("");
  }

  function showSuccess(entry, url, win) {
    if (els.hero) els.hero.hidden = true;
    if (els.layoutSection) els.layoutSection.hidden = true;
    if (els.bar) els.bar.hidden = true;
    document.body.classList.remove("has-bar");
    if (els.success) els.success.hidden = false;
    if (els.successRef) els.successRef.textContent = entry.ref;
    if (els.successWa) els.successWa.href = url;
    document.title = "Request " + entry.ref + " — " + (C.brandName || "Midnight Drive");
    renderContacts();
    renderHistory();
    icons();
    if (els.success) {
      els.success.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      window.setTimeout(function () {
        if (els.successTitle) els.successTitle.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 320);
    }
    STORE.toast(win ? "WhatsApp opened with your request" : "Request ready — tap Open WhatsApp again", win ? "success" : "info");
  }

  function editRequest() {
    if (els.success) els.success.hidden = true;
    if (els.hero) els.hero.hidden = false;
    if (els.layoutSection) els.layoutSection.hidden = false;
    if (els.bar) els.bar.hidden = false;
    document.body.classList.add("has-bar");
    document.title = "Book a Car with a Driver | " + (C.brandName || "Midnight Drive");
    window.setTimeout(function () {
      if (els.form) els.form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      if (els.name) els.name.focus({ preventScroll: true });
    }, 80);
    STORE.toast("Edit anything, then send again");
  }

  /* ======================================================================
     Wiring
     ====================================================================== */
  function cache() {
    els.form = $("booking-form");
    els.car = $("bk-car");
    els.trip = $("bk-trip");
    els.route = $("bk-route");
    els.date = $("bk-date");
    els.time = $("bk-time");
    els.hours = $("bk-hours");
    els.days = $("bk-days");
    els.km = $("bk-km");
    els.extraKm = $("bk-extra-km");
    els.nights = $("bk-nights");
    els.returnTrip = $("bk-return");
    els.pickup = $("bk-pickup");
    els.district = $("bk-district");
    els.drop = $("bk-drop");
    els.dropDistrict = $("bk-drop-district");
    els.flight = $("bk-flight");
    els.name = $("bk-name");
    els.phone = $("bk-phone");
    els.passengers = $("bk-passengers");
    els.luggage = $("bk-luggage");
    els.notes = $("bk-notes");
    els.save = $("bk-save");
    els.clearSaved = $("clear-saved");
    els.savedWrap = $("saved-contacts-wrap");
    els.savedContacts = $("saved-contacts");
    els.seatWarning = $("seat-warning");
    els.tripNote = $("bk-trip-note");
    els.error = $("booking-error");
    els.errorList = $("booking-error-list");
    els.send = $("bk-send");
    els.asideSend = $("aside-send");
    els.barSend = $("bar-send");
    els.bar = document.querySelector(".mobile-bar");
    els.barPrice = $("bar-price");
    els.summaryImg = $("summary-img");
    els.summaryName = $("summary-name");
    els.summarySub = $("summary-sub");
    els.summaryRows = $("summary-rows");
    els.summaryLines = $("summary-lines");
    els.summaryTotal = $("summary-total");
    els.summaryAdvance = $("summary-advance");
    els.summaryAdvanceLabel = $("summary-advance-label");
    els.summaryWa = $("summary-wa");
    els.hero = $("booking-hero");
    els.layoutSection = $("booking-layout-section");
    els.success = $("booking-success");
    els.successRef = $("success-ref");
    els.successWa = $("success-wa");
    els.successHistory = $("success-history");
    els.successTitle = $("success-title");
    els.successEdit = $("success-edit");
  }

  function onTripField(event) {
    var target = event.target;
    if (target === els.trip) {
      var trip = fare.tripById(els.trip.value) || trips[0];
      if (trip.monthly) els.days.value = String(trip.monthlyDays || 22);
      else if (trip.rule === "fullDay") els.days.value = "1";
      if (trip.rule === "hourly") els.hours.value = String(Math.max(4, Number(els.hours.value) || 4));
      if (trip.rule === "perKm") {
        if (!els.route.value) els.route.value = "sylhet";
        var route = fare.routeById(els.route.value);
        if (route) els.km.value = String(route.km);
      }
    }
    if (target === els.route) {
      var selectedRoute = fare.routeById(els.route.value);
      if (selectedRoute) els.km.value = String(selectedRoute.km);
    }
    if (target === els.km) {
      var selected = fare.routeById(els.route.value);
      if (selected && Number(els.km.value) !== selected.km) els.route.value = "";
    }
    if (target === els.days && (fare.tripById(els.trip.value) || trips[0]).rule === "perKm") {
      els.nights.value = String(Math.max(0, (Number(els.days.value) || 1) - 1));
    }
    readState();
    compute();
    persistSoon();
  }

  function bind() {
    originalSend = els.send.innerHTML;

    els.form.addEventListener("submit", onSubmit);

    [els.asideSend, els.barSend].forEach(function (button) {
      if (button) {
        button.addEventListener("click", function () {
          if (els.form) els.form.requestSubmit();
        });
      }
    });

    var tripFields = [els.car, els.trip, els.route, els.km, els.hours, els.days, els.extraKm, els.nights, els.returnTrip, els.date, els.time];
    tripFields.forEach(function (field) {
      if (!field) return;
      field.addEventListener("change", onTripField);
      field.addEventListener("input", onTripField);
    });

    els.form.addEventListener("input", function (event) {
      if (event.target.classList && event.target.classList.contains("field-error")) {
        event.target.classList.remove("field-error");
        event.target.removeAttribute("aria-invalid");
      }
      if (event.target === els.passengers || event.target === els.luggage) {
        readState();
        updateSeatWarning();
        if (els.summaryRows) compute();
      }
    });

    els.form.addEventListener("change", function (event) {
      if (event.target === els.passengers || event.target === els.luggage) {
        readState();
        updateSeatWarning();
        compute();
      }
    });

    if (els.savedContacts) {
      els.savedContacts.addEventListener("click", function (event) {
        var use = event.target.closest("[data-use-contact]");
        if (use) {
          useContact(use.getAttribute("data-use-contact"));
          return;
        }
        var remove = event.target.closest("[data-remove-contact]");
        if (remove) {
          STORE.removeContact(Number(remove.getAttribute("data-remove-contact")));
          renderContacts();
          STORE.toast("Saved pickup removed");
        }
      });
    }

    if (els.clearSaved) {
      els.clearSaved.addEventListener("click", function () {
        STORE.clearCustomer();
        STORE.remove(STORE.config.storageKeys.contacts);
        if (els.save) els.save.checked = false;
        renderContacts();
        STORE.toast("Saved details cleared from this browser", "success");
      });
    }

    if (els.successEdit) {
      els.successEdit.addEventListener("click", editRequest);
    }

    if (els.date) {
      els.date.addEventListener("change", function () {
        if (els.date.value && els.date.value < STORE.todayISO()) {
          els.date.value = STORE.addDaysISO(1);
          readState();
          compute();
          persistSoon();
          STORE.toast("Pickup date moved to tomorrow", "error");
        }
      });
    }
  }

  function init() {
    if (!fare || !STORE) return;
    cache();
    if (!els.form) return;

    populateCars();
    populateTrips();
    populateRoutes();
    populateDistricts();
    prefillFromDraft();
    prefillCustomer();
    renderContacts();
    bind();
    syncVisibility();
    readState();
    compute();
    icons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
