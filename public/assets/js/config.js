/* ==========================================================================
   MIDNIGHT DRIVE — OWNER CONFIG
   --------------------------------------------------------------------------
   This is the only file you need to touch to rebrand the site.
   Everything below is read through `window.CONFIG` by the other scripts.
   Prices, cars and routes live in `/assets/js/fleet.js`.
   ========================================================================== */

const CONFIG = Object.freeze({
  /* Brand ------------------------------------------------------------------ */
  brandName: "Midnight Drive",
  tagline: "Chauffeur-driven, any hour",
  legalName: "Midnight Drive Chauffeur Service",

  /* Reference IDs on every booking, for example MD-261114-K7Q2 ------------ */
  refPrefix: "MD",

  /* WhatsApp ---------------------------------------------------------------
     International format only: country code + number, no +, spaces or dashes.
     Every booking is handed to this number; nothing is sent automatically. */
  whatsappNumber: "8801817807594",
  whatsappGreeting: "Hi, I want to rent a car",

  /* Contact details shown in the header, footer and policy page ----------- */
  phoneDisplay: "+880 1817 807594",
  email: "hello@midnightdrive.com.bd",
  address: "House 12, Road 7, Gulshan 1, Dhaka 1212",
  hours: "Every day, 7:00 AM – 1:00 AM",

  /* Money ------------------------------------------------------------------ */
  currency: "৳",
  advancePercent: 20, // shown on estimates; the owner confirms the final amount

  /* Social links (placeholders — replace with your own profiles) ----------- */
  social: {
    facebook: "#",
    instagram: "#",
    youtube: "#",
    tiktok: "#"
  },

  /* Browser storage --------------------------------------------------------
     Versioned keys. Changing a version clears that piece of saved data. */
  storageKeys: {
    draft: "md.draft.v1",
    customer: "md.customer.v1",
    contacts: "md.contacts.v1",
    history: "md.history.v1",
    recent: "md.recent.v1",
    theme: "md.theme.v1",
    tip: "md.tip.v1"
  }
});

window.CONFIG = CONFIG;
