/*
 * TMLN — site configuration.
 * Everything a founder must approve lives here. Empty strings render as
 * "pending" in the UI and disable the features that depend on them, so the
 * site never shows invented company details or a fake working form.
 */
window.TMLN_CONFIG = {
  brand: {
    short: "TMLN",
    long: "Timeline",
    tagline: "Enter your timeline.",
  },

  // ---- Founder-approved company identity (REQUIRED before publication) ----
  company: {
    legalName: "",        // e.g. "Timeline Technologies, Inc." — pending founder
    address: "",          // office address used for office-space verification — pending
    email: "",            // public business email — pending
    phone: "",            // optional
    instagram: "",        // e.g. "https://instagram.com/…" — pending
  },

  // ---- Hosted forms (no backend this week) --------------------------------
  // Set to a hosted form endpoint (Formspree / Tally / Basin / Shopify form…)
  // owned by a company account. If empty, the form falls back to opening the
  // visitor's email app addressed to company.email. If BOTH are empty the form
  // is shown disabled with an honest "opening soon" note.
  forms: {
    earlyAccessEndpoint: "",
    contactEndpoint: "",
  },

  // ---- Commerce -----------------------------------------------------------
  store: {
    provider: "",         // "shopify" | "square" — pending founder approval
    open: false,          // flip to true only after a tested checkout
    currency: "USD",
  },

  // Connected identities that need final name/ownership confirmation.
  // Each is rendered with a "name pending confirmation" note until confirmed.
  confirmed: {
    "Yattaminas": false,
    "We Ar Annunaki": false,
    "HIM / Not Them": false,
    "Not From Here Exotics": false,
    "Wonder Weed": false,
    "Dragon Source": false,
  },
};
