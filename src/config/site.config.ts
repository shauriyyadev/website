/**
 * The only file a contractor needs to edit to rebrand this site.
 *
 * Everything below is deliberately plain data: no imports, no JSX, no secrets.
 * Copy it, change the company block, the services and the service areas, and
 * the marketing pages, SEO routes, calculator, admin defaults and JSON-LD all
 * follow. Environment variables still win for deployment secrets such as the
 * admin password and Resend key.
 */

export type ServiceConfig = {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  startingPrice: number;
  priceRange: string;
  commonIssues: string[];
  faqs: Array<{ question: string; answer: string }>;
};

export type ServiceAreaConfig = {
  city: string;
  slug: string;
  zips: string[];
  climate: string;
  highlights: string[];
};

export type MaterialConfig = {
  key: string;
  label: string;
  basePerSqFt: number;
  description: string;
};

/**
 * A payment route the contractor can offer. `url` is a hosted checkout or
 * application link. `instructions` is for methods that happen outside the site
 * (Zelle, check, cash, ACH). A provider only appears to homeowners when at least
 * one of the two is filled in, so a blank template never shows dead buttons.
 */
export type PaymentProviderKind = "online" | "financing" | "offline";

export type PaymentProviderConfig = {
  key: string;
  name: string;
  description: string;
  methods: string[];
  /** Hosted checkout / application link. Leave blank for manual methods. */
  url: string;
  kind: PaymentProviderKind;
  /** What the homeowner should do when there is no hosted link. */
  instructions: string;
};

export type SiteConfig = {
  siteUrl: string;
  company: {
    name: string;
    shortName: string;
    tagline: string;
    logoInitials: string;
    phoneDisplay: string;
    phoneHref: string;
    email: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    license: string;
    insurance: string;
    yearsInBusiness: number;
    warranty: string;
    rating: number;
    reviewCount: number;
  };
  serviceAreas: ServiceAreaConfig[];
  services: ServiceConfig[];
  calculator: {
    materials: MaterialConfig[];
    storyMultipliers: Array<{ label: string; value: number }>;
    tearOffPerSqFt: number;
    repairMinimum: number;
    repairPerSqFt: number;
  };
  reviews: Array<{
    quote: string;
    name: string;
    city: string;
    service: string;
  }>;
  beforeAfter: Array<{
    city: string;
    material: string;
    summary: string;
  }>;
  faqs: Array<{ question: string; answer: string }>;
  /** US payment routes. Only providers with a URL or instructions are shown. */
  payments: {
    providers: PaymentProviderConfig[];
  };
  /** Demo fallback when ADMIN_PASSWORD is not set in the environment. */
  adminPassword: string;
};

export const siteConfig: SiteConfig = {
  siteUrl: "https://vanguardroofing.com",
  company: {
    name: "Vanguard Roofing",
    shortName: "Vanguard",
    tagline: "We guard the roof. You make the memories.",
    logoInitials: "VR",
    phoneDisplay: "(555) 010-0199",
    phoneHref: "+15550100199",
    email: "hello@vanguardroofing.com",
    address: "1175 Ridgeview Pkwy",
    city: "Springfield",
    state: "IL",
    zip: "62704",
    license: "VR-517039",
    insurance: "Licensed, bonded and fully insured",
    yearsInBusiness: 22,
    warranty: "25-year workmanship warranty, transferable to the next owner",
    rating: 4.8,
    reviewCount: 1100,
  },
  serviceAreas: [
    {
      city: "Springfield",
      slug: "springfield",
      zips: ["62701", "62702", "62703", "62704", "62707", "62711"],
      climate:
        "Spring hail, summer heat and fast freeze-thaw cycles make lifted shingles and valley leaks the most common calls here.",
      highlights: [
        "Historic West Side slate and shingle repairs",
        "Same-day emergency tarping around the medical district",
        "Hail documentation for central Illinois insurance claims",
      ],
    },
    {
      city: "Shelbyville",
      slug: "shelbyville",
      zips: ["62565", "62568", "62570"],
      climate:
        "Open farmland means wind-driven rain and debris impact; ridge caps and gutter edges take the worst of it.",
      highlights: [
        "Metal roof replacements for rural properties",
        "Gutter and downspout packages",
        "Insurance photo reports within one business day",
      ],
    },
    {
      city: "Capital City",
      slug: "capital-city",
      zips: ["62701", "62706", "62709"],
      climate:
        "Older downtown roofs deal with flat sections, parapet flashing and ponding after heavy summer storms.",
      highlights: [
        "Low-slope and flat-roof repairs",
        "Commercial and multi-family inspections",
        "Historic district material matching",
      ],
    },
    {
      city: "Waverly Hills",
      slug: "waverly-hills",
      zips: ["62711", "62712"],
      climate:
        "Tree canopy and afternoon storms mean branch impact, clogged valleys and moss growth on north-facing slopes.",
      highlights: [
        "Architectural shingle replacements",
        "Tree-damage emergency response",
        "Gutter guards and ventilation upgrades",
      ],
    },
    {
      city: "Cypress Creek",
      slug: "cypress-creek",
      zips: ["62702", "62703"],
      climate:
        "Humid summers and older housing stock make attic ventilation and decking rot a recurring issue.",
      highlights: [
        "Attic ventilation assessments",
        "Decking replacement and rot repair",
        "Storm-damage claim support",
      ],
    },
    {
      city: "Brockway",
      slug: "brockway",
      zips: ["62501", "62510"],
      climate:
        "Exposed lots and high winds make fastening patterns and edge metal the difference between a dry roof and a callback.",
      highlights: [
        "Wind-rated shingle systems",
        "Standing-seam metal roofs",
        "Free satellite roof measurements",
      ],
    },
  ],
  services: [
    {
      slug: "roof-repair",
      name: "Roof Repair",
      shortName: "Repair",
      description:
        "Leak tracing, storm damage and flashing repairs done as a fixed-price job with a written workmanship warranty.",
      startingPrice: 450,
      priceRange: "$450 – $2,800",
      commonIssues: [
        "Ceiling stains and active leaks",
        "Wind-lifted or missing shingles",
        "Failed pipe boots and valley flashing",
        "Storm-related punctures and branch impact",
      ],
      faqs: [
        {
          question: "Can you fix a leak the same day?",
          answer:
            "Active leaks and storm damage are the priority line. We tarp or stop the water the same day when weather allows, then return with the permanent repair and a written price.",
        },
        {
          question: "Will you match my existing shingles?",
          answer:
            "We carry the most common architectural profiles and can order a close match. If an exact match is discontinued, we explain the options before any work starts.",
        },
      ],
    },
    {
      slug: "roof-replacement",
      name: "Roof Replacement",
      shortName: "Replacement",
      description:
        "Full tear-off, fresh underlayment, decking repair and a new architectural shingle or standing-seam metal roof installed by one crew.",
      startingPrice: 8900,
      priceRange: "$8,900 – $34,000",
      commonIssues: [
        "Aging shingles at the end of their service life",
        "Granule loss and repeated repairs",
        "Soft decking or widespread attic moisture",
        "Hail damage across multiple slopes",
      ],
      faqs: [
        {
          question: "How long does a replacement take?",
          answer:
            "Most homes are torn off and dried in the same day and finished in one to three days. We confirm the schedule and dumpster placement before the crew arrives.",
        },
        {
          question: "Does the price include tear-off and cleanup?",
          answer:
            "Yes. Tear-off, underlayment, haul-away, magnetic nail sweep and a final walkthrough are included in every written replacement estimate.",
        },
      ],
    },
    {
      slug: "storm-damage-emergency-leak",
      name: "Storm Damage & Emergency Leak",
      shortName: "Storm Damage",
      description:
        "24/7 leak response, emergency tarping, photo documentation and adjuster-ready reports for wind, hail and branch damage.",
      startingPrice: 350,
      priceRange: "$350 – $18,000",
      commonIssues: [
        "Missing shingles after high wind",
        "Hail bruises and granule loss",
        "Branch punctures and impacted ridges",
        "Water entering around vents and skylights",
      ],
      faqs: [
        {
          question: "Do you meet the insurance adjuster?",
          answer:
            "Yes. We document the damage with dated photos, mark the test squares and meet the adjuster on site so nothing that belongs in the claim is missed.",
        },
        {
          question: "What should I do while I wait?",
          answer:
            "Move valuables away from the leak, place a bucket under active drips and avoid walking the roof. Call the 24/7 line and we will advise on temporary protection.",
        },
      ],
    },
    {
      slug: "roof-inspection",
      name: "Roof Inspection",
      shortName: "Inspection",
      description:
        "A roof, attic and gutter inspection with dated photos, a condition score and a fixed-price plan for anything that needs attention.",
      startingPrice: 149,
      priceRange: "$149 flat",
      commonIssues: [
        "Buying or selling a home",
        "Insurance renewal requirements",
        "Suspected storm damage",
        "Planning maintenance before the rainy season",
      ],
      faqs: [
        {
          question: "What does the inspection include?",
          answer:
            "We inspect the roof surface, flashings, attic decking and ventilation, then send a photo report with findings and fixed-price options. The fee is credited if you hire us for the repair.",
        },
        {
          question: "Do I need to be home?",
          answer:
            "Not necessarily. We can inspect the exterior and attic with access arrangements, then send the report and call you with the findings.",
        },
      ],
    },
  ],
  calculator: {
    materials: [
      {
        key: "asphalt",
        label: "Asphalt Shingle",
        basePerSqFt: 5.5,
        description: "Budget-friendly three-tab or basic shingle system.",
      },
      {
        key: "architectural",
        label: "Architectural Shingle",
        basePerSqFt: 7.25,
        description: "Thicker profile, longer warranty and the most popular choice.",
      },
      {
        key: "metal",
        label: "Standing Seam Metal",
        basePerSqFt: 13.5,
        description: "Long-life metal panels with concealed fasteners.",
      },
      {
        key: "tile",
        label: "Tile",
        basePerSqFt: 16.5,
        description: "Premium tile system with a distinct look and long service life.",
      },
    ],
    storyMultipliers: [
      { label: "1 story", value: 1 },
      { label: "2 stories", value: 1.18 },
      { label: "3+ stories", value: 1.38 },
    ],
    tearOffPerSqFt: 1.4,
    repairMinimum: 450,
    repairPerSqFt: 3.25,
  },
  reviews: [
    {
      quote:
        "Hail took out the south slope in April. Vanguard documented damage the first adjuster missed, met the second one on the roof and the claim covered almost the whole replacement.",
      name: "Dana R.",
      city: "Springfield",
      service: "Roof Replacement",
    },
    {
      quote:
        "The calculator gave us a realistic range before anyone knocked on the door. The final quote landed inside it and the crew left the yard cleaner than they found it.",
      name: "Marcus T.",
      city: "Shelbyville",
      service: "Roof Replacement",
    },
    {
      quote:
        "A branch came through the ridge at 9 pm. They tarped it that night, came back with a fixed repair price and handled the insurance photos for us.",
      name: "Ellen S.",
      city: "Cypress Creek",
      service: "Storm Damage",
    },
    {
      quote:
        "The inspection paid for itself. They photographed a leak I could not find and credited the fee when we booked the repair.",
      name: "Priya K.",
      city: "Capital City",
      service: "Roof Inspection",
    },
  ],
  beforeAfter: [
    {
      city: "Springfield",
      material: "Charcoal architectural shingle",
      summary: "Hail-damaged south slope replaced, ridge vent rebuilt and gutters re-pitched.",
    },
    {
      city: "Waverly Hills",
      material: "Standing-seam metal",
      summary: "Tree-impact repair and a full metal roof with concealed fasteners.",
    },
    {
      city: "Brockway",
      material: "Weathered-wood architectural shingle",
      summary: "Wind-lifted shingles replaced with a higher wind-rated system.",
    },
  ],
  faqs: [
    {
      question: "Do you give free estimates?",
      answer:
        "Yes. Replacement and repair estimates are free: we measure, inspect the decking and attic, and put one fixed price in writing. The $149 inspection is a paid photo report for a roof you are not ready to replace yet.",
    },
    {
      question: "Can I pay monthly?",
      answer:
        "Financing depends on the lender and your approval. Your invoice lists every payment route we accept — card, ACH, financing or in person — and the written estimate explains the terms before any work begins.",
    },
    {
      question: "What warranty do I get?",
      answer:
        "The installation carries a 25-year workmanship warranty that transfers to the next owner, plus the manufacturer's material warranty. Both are included in writing with the final invoice.",
    },
    {
      question: "Do you work weekends and in storms?",
      answer:
        "Installations run Monday to Saturday, 7:30am to 6:30pm. Leaks and storm damage are the exception: the emergency line answers 24/7, and any after-hours call-out is quoted before we start.",
    },
  ],
  payments: {
    providers: [
      {
        key: "stripe",
        name: "Stripe",
        kind: "online",
        description: "Cards, Apple Pay, Google Pay and US bank debit in one secure checkout.",
        methods: ["Credit & debit cards", "Apple Pay / Google Pay", "ACH bank debit"],
        url: "",
        instructions: "",
      },
      {
        key: "paypal",
        name: "PayPal & Venmo",
        kind: "online",
        description: "Pay from a PayPal balance, linked bank account, card or Venmo.",
        methods: ["PayPal", "Venmo", "Cards"],
        url: "",
        instructions: "",
      },
      {
        key: "square",
        name: "Square",
        kind: "online",
        description: "Square-hosted checkout for cards, Apple Pay and Google Pay.",
        methods: ["Credit & debit cards", "Apple Pay / Google Pay"],
        url: "",
        instructions: "",
      },
      {
        key: "authorize-net",
        name: "Authorize.net",
        kind: "online",
        description: "Card and eCheck checkout through Authorize.net.",
        methods: ["Credit & debit cards", "ACH eCheck"],
        url: "",
        instructions: "",
      },
      {
        key: "clover",
        name: "Clover",
        kind: "online",
        description: "Clover hosted payment page for cards and digital wallets.",
        methods: ["Credit & debit cards", "Apple Pay / Google Pay"],
        url: "",
        instructions: "",
      },
      {
        key: "affirm",
        name: "Affirm",
        kind: "financing",
        description: "Point-of-sale financing with transparent monthly terms.",
        methods: ["Buy now, pay later", "Monthly payments"],
        url: "",
        instructions: "",
      },
      {
        key: "wisetack",
        name: "Wisetack",
        kind: "financing",
        description: "Home-improvement financing with soft-pull prequalification.",
        methods: ["Monthly payments", "Soft credit check"],
        url: "",
        instructions: "",
      },
      {
        key: "service-finance",
        name: "Service Finance",
        kind: "financing",
        description: "Roofing and home-improvement loan programs.",
        methods: ["Home improvement loans", "Monthly payments"],
        url: "",
        instructions: "",
      },
      {
        key: "greensky",
        name: "GreenSky",
        kind: "financing",
        description: "Contractor financing with a fast credit decision.",
        methods: ["Home improvement loans", "Monthly payments"],
        url: "",
        instructions: "",
      },
      {
        key: "ach",
        name: "ACH bank transfer",
        kind: "offline",
        description: "Direct transfer from a US checking or savings account.",
        methods: ["ACH bank transfer"],
        url: "",
        instructions:
          "Ask your project manager for our ACH routing and account number before transferring. Put the invoice number in the memo.",
      },
      {
        key: "zelle",
        name: "Zelle",
        kind: "offline",
        description: "Same-day bank-to-bank transfer from most US banking apps.",
        methods: ["Zelle"],
        url: "",
        instructions:
          "Send Zelle to the phone number or email on this invoice. Put the invoice number in the memo.",
      },
      {
        key: "wire",
        name: "Bank wire",
        kind: "offline",
        description: "Domestic wire for large balances.",
        methods: ["Domestic wire"],
        url: "",
        instructions:
          "Call the office for wire instructions before sending. Include the invoice number in the reference line.",
      },
      {
        key: "check",
        name: "Check",
        kind: "offline",
        description: "Paper check delivered to the crew or the office.",
        methods: ["Check"],
        url: "",
        instructions:
          "Make the check payable to Vanguard Roofing, write the invoice number in the memo, and hand it to your project manager.",
      },
      {
        key: "cash",
        name: "Cash",
        kind: "offline",
        description: "Pay in person and get a numbered receipt.",
        methods: ["Cash"],
        url: "",
        instructions:
          "Pay the crew when the work is complete, and ask for a receipt showing the invoice number.",
      },
    ],
  },
  adminPassword: "admin123",
};

export const fullAddress = `${siteConfig.company.address}, ${siteConfig.company.city}, ${siteConfig.company.state} ${siteConfig.company.zip}`;

export function serviceBySlug(slug: string): ServiceConfig | undefined {
  return siteConfig.services.find((service) => service.slug === slug);
}

export function areaBySlug(slug: string): ServiceAreaConfig | undefined {
  return siteConfig.serviceAreas.find((area) => area.slug === slug);
}

/** A provider is usable once it has a hosted link or manual instructions. */
export function isPaymentProviderConfigured(provider: PaymentProviderConfig): boolean {
  return Boolean(provider.url.trim() || provider.instructions.trim());
}

export function paymentProviderByKey(key: string): PaymentProviderConfig | undefined {
  return siteConfig.payments.providers.find((provider) => provider.key === key);
}

/** Every provider a homeowner can actually use right now. */
export function configuredPaymentProviders(): PaymentProviderConfig[] {
  return siteConfig.payments.providers.filter(isPaymentProviderConfigured);
}
