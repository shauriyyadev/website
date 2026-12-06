/**
 * The only file a contractor needs to edit to rebrand this site.
 *
 * Everything below is deliberately plain data: no imports, no JSX, no secrets.
 * Copy it, change the company block, the services and the service areas, and
 * the marketing pages, SEO routes, estimator, admin defaults and JSON-LD all
 * follow. Environment variables still win for deployment secrets such as the
 * admin password, Resend key and lead webhook.
 */

export type ServiceConfig = {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  startingPrice: number;
  priceRange: string;
  /** The homeowner problem, in their words. */
  problem: string;
  /** How the crew actually solves it. */
  solution: string;
  /** What the written scope includes. */
  included: string[];
  commonIssues: string[];
  faqs: Array<{ question: string; answer: string }>;
  /** Pre-fills the instant estimator on this service page. */
  estimatorPreset: { reason: string; material: string };
};

export type ServiceAreaConfig = {
  city: string;
  slug: string;
  county: string;
  zips: string[];
  /** Short climate line used in cards and metadata. */
  climate: string;
  /** Dated hail / wind history that makes the local page credible. */
  hailHistory: string;
  /** What the city actually requires before a tear-off. */
  permitNotes: string;
  neighborhoods: string[];
  highlights: string[];
  /** Recent work, written as a neighbor would describe it. */
  projects: Array<{ neighborhood: string; summary: string }>;
};

export type MaterialConfig = {
  key: string;
  label: string;
  shortLabel: string;
  basePerSqFt: number;
  description: string;
  bestFor: string;
  lifespan: string;
  warranty: string;
};

export type ProjectConfig = {
  id: string;
  city: string;
  neighborhood: string;
  material: string;
  tags: string[];
  /** Dated/timed caption, e.g. "April 2025 · 2 days". */
  timeline: string;
  duration: string;
  summary: string;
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
  /**
   * Optional read-only lead sink. The server prefers the `WEBHOOK_URL`
   * environment variable, so production can point this at a CRM without a
   * rebuild. Leave blank to disable forwarding.
   */
  webhookUrl: string;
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
    hours: string;
    emergency: string;
    servingLine: string;
  };
  certifications: Array<{ name: string; detail: string }>;
  serviceAreas: ServiceAreaConfig[];
  services: ServiceConfig[];
  calculator: {
    propertySizes: Array<{ key: string; label: string; sqft: number; copy: string }>;
    footprintMin: number;
    footprintMax: number;
    footprintStep: number;
    defaultFootprint: number;
    pitchMultipliers: Array<{ key: string; label: string; value: number; copy: string }>;
    materials: MaterialConfig[];
    tearOffPerSqFt: number;
    permitFee: number;
    reasons: string[];
    financing: { months: number; apr: number; note: string; sampleMonthly: number };
  };
  insuranceSteps: Array<{ title: string; body: string }>;
  reviews: Array<{
    quote: string;
    name: string;
    initials: string;
    city: string;
    neighborhood: string;
    service: string;
    date: string;
    rating: number;
  }>;
  projects: ProjectConfig[];
  faqs: Array<{ question: string; answer: string }>;
  /** US payment routes. Only providers with a URL or instructions are shown. */
  payments: {
    providers: PaymentProviderConfig[];
  };
  /** Demo fallback when ADMIN_PASSWORD is not set in the environment. */
  adminPassword: string;
};

export const siteConfig: SiteConfig = {
  siteUrl: "https://apexshieldroofing.com",
  webhookUrl: "",
  company: {
    name: "Apex Shield Roofing",
    shortName: "Apex Shield",
    tagline: "Dallas roofs built to take the hit.",
    logoInitials: "AS",
    phoneDisplay: "(214) 555-0194",
    phoneHref: "+12145550194",
    email: "hello@apexshieldroofing.com",
    address: "4820 Maple Ave, Suite 210",
    city: "Dallas",
    state: "TX",
    zip: "75219",
    license: "TX #RC-88412",
    insurance: "Licensed, bonded and fully insured",
    yearsInBusiness: 17,
    warranty: "25-year workmanship warranty, transferable to the next owner",
    rating: 4.9,
    reviewCount: 487,
    hours: "Mon–Sat, 7:00am–7:00pm",
    emergency: "Storm and leak line answered 24/7",
    servingLine: "Dallas · Plano · Frisco · McKinney · Allen · Richardson",
  },
  certifications: [
    { name: "GAF Master Elite", detail: "Top 2% of US roofing contractors" },
    { name: "Owens Corning Preferred", detail: "Factory-certified installation" },
    { name: "BBB A+", detail: "Accredited since 2009" },
    { name: "HAAG Certified", detail: "Wind and hail damage inspectors" },
    { name: "HomeAdvisor Screened", detail: "Background-checked crew" },
  ],
  serviceAreas: [
    {
      city: "Plano",
      slug: "plano",
      county: "Collin County",
      zips: ["75023", "75024", "75025", "75074", "75075", "75093"],
      climate:
        "Plano sits square in the hail belt: late-March through May storms routinely drop 1–2 inch stones on west-facing slopes, and August heat bakes the same shingles brittle.",
      hailHistory:
        "The April 2023 hail event produced 1.75-inch stones across 75093 and 75024. The May 2024 wind event peeled ridge caps in Willow Bend. We documented both for homeowners, not just the ones who hired us.",
      permitNotes:
        "Plano requires a roofing permit and a final inspection for full replacements. We pull the permit, post it on site and meet the city inspector — the fee is already in your written estimate.",
      neighborhoods: ["Willow Bend", "Deerfield", "Legacy West", "Whiffletree", "Kings Ridge"],
      highlights: [
        "Class 4 impact-resistant systems for repeated hail years",
        "Permit and final inspection handled end to end",
        "HOA-compliant color and profile matching",
      ],
      projects: [
        {
          neighborhood: "Willow Bend",
          summary: "1.75-inch hail claim on a 2,900 sq ft roof; full tear-off, ridge vent rebuild and gutter realignment in two days.",
        },
        {
          neighborhood: "Deerfield",
          summary: "Wind-lifted ridge caps and three cracked pipe boots repaired the same week, with photos for the insurer.",
        },
      ],
    },
    {
      city: "Frisco",
      slug: "frisco",
      county: "Collin County",
      zips: ["75033", "75034", "75035", "75036", "75071"],
      climate:
        "Frisco's new-build density means long uninterrupted slopes that catch wind, while rapid growth has brought more two-story homes where access and steep pitch drive the labor line.",
      hailHistory:
        "The June 2023 storm tracked through 75035 and 75036 with quarter-size hail and 60 mph gusts. Many builder-grade roofs from 2013–2016 were already at the end of their shingle life.",
      permitNotes:
        "Frisco issues roofing permits online and requires a mid-project and final inspection on replacements. We schedule both and keep the approval in your job file.",
      neighborhoods: ["Starwood", "Phillips Creek Ranch", "Newman Village", "Panther Creek", "The Trails"],
      highlights: [
        "Builder-grade roof upgrades with upgraded underlayment",
        "Steep-pitch and two-story access priced up front",
        "HOA paperwork and color approval included",
      ],
      projects: [
        {
          neighborhood: "Starwood",
          summary: "Builder-grade architectural shingle replaced with Class 4 impact shingles after a 2023 hail claim on a 3,400 sq ft home.",
        },
        {
          neighborhood: "Phillips Creek Ranch",
          summary: "Standing-seam metal roof over a covered patio and main slope, color-matched to the HOA palette.",
        },
      ],
    },
    {
      city: "McKinney",
      slug: "mckinney",
      county: "Collin County",
      zips: ["75069", "75070", "75071", "75072"],
      climate:
        "McKinney mixes historic downtown roofs with newer master-planned communities. Older homes deal with decking rot and layered shingles; newer ones with wind uplift on open corners.",
      hailHistory:
        "The May 2024 supercell dropped 1.5-inch hail across 75070 and 75072. We tarped 14 homes in two days and wrote adjuster-ready photo reports for each one.",
      permitNotes:
        "McKinney requires a permit for re-roofs and a certificate of completion. Historic-district work may need a design review before materials are ordered — we check before we quote.",
      neighborhoods: ["Stonebridge Ranch", "Adriatica", "Historic Downtown", "Craig Ranch", "Twin Creeks"],
      highlights: [
        "Historic-district material matching and review support",
        "Layered tear-off and decking replacement",
        "Emergency tarping across 75070 and 75072",
      ],
      projects: [
        {
          neighborhood: "Stonebridge Ranch",
          summary: "Hail-damaged south and west slopes replaced on a 3,100 sq ft roof; upgraded to synthetic underlayment and new ridge vent.",
        },
        {
          neighborhood: "Historic Downtown",
          summary: "Cedar-look porch roof repaired and flashing rebuilt to match the original trim profile.",
        },
      ],
    },
    {
      city: "Allen",
      slug: "allen",
      county: "Collin County",
      zips: ["75002", "75013"],
      climate:
        "Allen's mature tree canopy is the story: branch impact, shaded north slopes and gutters that fill fast. Summer storms then push water into valleys that were never widened.",
      hailHistory:
        "The April 2024 hail swath clipped 75002 with 1-inch stones and 50 mph wind. Most calls were bruised shingles and granule loss rather than full replacements.",
      permitNotes:
        "Allen requires a roofing permit for replacements and repairs over a set threshold. We confirm the current threshold before quoting so a small repair does not trigger an unnecessary permit.",
      neighborhoods: ["Twin Creeks", "Watters Crossing", "Bethany Ridge", "Suncreek", "Stacy Ridge"],
      highlights: [
        "Tree-impact repair and valley widening",
        "Gutter guards and drainage corrections",
        "Shade-tolerant ventilation assessments",
      ],
      projects: [
        {
          neighborhood: "Twin Creeks",
          summary: "Branch puncture over the primary bedroom sealed, valley rebuilt and two downspouts re-routed away from the foundation.",
        },
        {
          neighborhood: "Watters Crossing",
          summary: "Full replacement with added intake ventilation after attic temperatures were found running 18°F above outdoor ambient.",
        },
      ],
    },
    {
      city: "Richardson",
      slug: "richardson",
      county: "Dallas County",
      zips: ["75080", "75081", "75082", "75083"],
      climate:
        "Richardson's 1960s–1980s housing stock means original decking, low-slope additions and flat carport sections. Heat and repeated repairs are more common than fresh hail claims.",
      hailHistory:
        "The 2023 and 2024 hail seasons mostly grazed Richardson, but the older shingle inventory means even small stones start leaks. We see more decking rot here than in newer suburbs.",
      permitNotes:
        "Richardson requires a permit for re-roofs and inspects the finished work. Flat and low-slope sections may need a separate detail sheet, which we include with the application.",
      neighborhoods: ["Canyon Creek", "Prairie Creek", "Heights Park", "Breckinridge", "Arapaho Heights"],
      highlights: [
        "Decking replacement and rot repair",
        "Low-slope and flat-section detailing",
        "Whole-home ventilation upgrades for older attics",
      ],
      projects: [
        {
          neighborhood: "Canyon Creek",
          summary: "1980s roof torn off to find four soft decking panels; replaced decking, added ridge vent and finished in three days.",
        },
        {
          neighborhood: "Heights Park",
          summary: "Flat carport re-roof with tapered insulation and new scuppers to stop ponding at the rear wall.",
        },
      ],
    },
  ],
  services: [
    {
      slug: "roof-replacement",
      name: "Roof Replacement",
      shortName: "Replacement",
      description:
        "Full tear-off, fresh synthetic underlayment, decking repair and a new architectural shingle or standing-seam metal roof installed by one accountable crew.",
      startingPrice: 8900,
      priceRange: "$8,900 – $38,000",
      problem:
        "The roof is past repair: granules in the gutters, shingles curling at the edges, or a hail year that finally finished it off. Patching it again just moves the leak.",
      solution:
        "We tear off to the deck, replace any soft sheathing, rebuild the water barrier and ventilation, then install a system rated for North Texas hail and wind — with the permit and cleanup included.",
      included: [
        "Full tear-off and dumpster",
        "Synthetic underlayment and ice-and-water at valleys",
        "Decking inspection and soft-panel replacement",
        "New ridge vent and intake balancing",
        "Magnetic nail sweep and final walkthrough",
        "Permit, city inspection and warranty packet",
      ],
      commonIssues: [
        "Shingles at the end of their service life",
        "Granule loss and repeated patch repairs",
        "Soft decking or widespread attic moisture",
        "Hail damage across multiple slopes",
      ],
      faqs: [
        {
          question: "How long does a replacement take?",
          answer:
            "Most Dallas-area homes are torn off and dried in the same day and finished in one to three days. We confirm the schedule, dumpster placement and crew arrival before the first shingle comes off.",
        },
        {
          question: "Does the price include tear-off and cleanup?",
          answer:
            "Yes. Tear-off, underlayment, haul-away, magnetic nail sweep, permit and a final walkthrough are included in every written replacement estimate. There are no surprise line items.",
        },
        {
          question: "Will you work with my insurance claim?",
          answer:
            "Yes. We photograph the damage, meet your adjuster on site and build the scope around what the policy actually covers. You approve the final scope before we order material.",
        },
      ],
      estimatorPreset: { reason: "Full replacement", material: "architectural" },
    },
    {
      slug: "storm-hail-damage",
      name: "Storm & Hail Damage",
      shortName: "Storm & Hail",
      description:
        "Dated photo documentation, emergency tarping, adjuster meetings and full restoration for wind, hail and branch damage across Dallas and Collin County.",
      startingPrice: 350,
      priceRange: "$350 – $24,000",
      problem:
        "A storm passes, the ceiling stains appear a week later, and the insurer wants proof. Most homeowners do not know what a test square is or which slope the adjuster will miss.",
      solution:
        "We document every slope with dated photos, mark test squares, meet the adjuster on the roof and write the scope from the damage — then restore it with one crew once the claim is approved.",
      included: [
        "24/7 leak and storm response",
        "Dated photo packet and test squares",
        "Adjuster meeting on site",
        "Emergency tarping and water diversion",
        "Claim-scope review before work starts",
        "Full restoration and final warranty",
      ],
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
            "Move valuables away from the leak, place a bucket under active drips and stay off the roof. Call the 24/7 line and we will advise on temporary protection.",
        },
        {
          question: "Will filing a claim raise my premium?",
          answer:
            "That depends on your policy and carrier, not on us. We give you the documentation to make an informed decision and never pressure a homeowner to file. Ask your agent about your deductible and claims history first.",
        },
      ],
      estimatorPreset: { reason: "Storm or hail damage", material: "impact" },
    },
    {
      slug: "emergency-leak-repair",
      name: "Emergency Leak Repair",
      shortName: "Emergency Repair",
      description:
        "Same-day leak tracing, temporary tarping and a permanent fixed-price repair — answered 24/7 when water is coming through the ceiling.",
      startingPrice: 295,
      priceRange: "$295 – $2,800",
      problem:
        "Water is dripping now. A bucket buys an hour, not a night, and every minute it runs it finds another seam, another piece of decking and another ceiling panel.",
      solution:
        "We stop the water first — tarp, divert or seal — then trace the actual entry point and quote the permanent repair in writing before we touch the interior.",
      included: [
        "24/7 phone triage",
        "Same-day temporary protection",
        "Leak trace and moisture check",
        "Fixed-price permanent repair",
        "Photo record for your insurer",
        "Written workmanship warranty",
      ],
      commonIssues: [
        "Ceiling stains and active drips",
        "Failed pipe boots and valley flashing",
        "Wind-lifted or missing shingles",
        "Storm punctures and branch impact",
      ],
      faqs: [
        {
          question: "Can you stop the leak tonight?",
          answer:
            "When weather and access allow, yes. Active leaks are the priority line. We tarp or divert the water the same day, then return with the permanent repair and a written price.",
        },
        {
          question: "What does an emergency call cost?",
          answer:
            "Temporary protection starts at $295 and is credited toward the permanent repair when you book it. The exact price is confirmed on the phone before we dispatch.",
        },
        {
          question: "Will you match my existing shingles?",
          answer:
            "We carry the most common architectural profiles and can order a close match. If an exact match is discontinued, we explain the options before any work starts.",
        },
      ],
      estimatorPreset: { reason: "Active leak", material: "architectural" },
    },
    {
      slug: "metal-roofing",
      name: "Metal Roofing",
      shortName: "Metal",
      description:
        "Standing-seam and stone-coated steel roofs built for hail, heat and a 40–50 year service life, with concealed fasteners and clean HOA-friendly lines.",
      startingPrice: 14500,
      priceRange: "$14,500 – $52,000",
      problem:
        "Shingle roofs in North Texas get replaced every 15–20 years. Homeowners who plan to stay want one roof that outlasts the next two hail cycles without a full tear-off each time.",
      solution:
        "We install standing-seam or stone-coated steel over a proper high-temp underlayment, with concealed fasteners, matched trim and a manufacturer-certified warranty — engineered for Texas heat and hail.",
      included: [
        "Standing-seam or stone-coated steel system",
        "High-temperature synthetic underlayment",
        "Concealed fasteners and matched trim",
        "Ridge, valley and penetration detailing",
        "Permit and final inspection",
        "Manufacturer material and workmanship warranty",
      ],
      commonIssues: [
        "Repeated shingle replacement cycles",
        "Heat-stressed asphalt on south and west slopes",
        "Hail dents and granule loss on older roofs",
        "Homeowners planning to stay 10+ years",
      ],
      faqs: [
        {
          question: "Is a metal roof loud in the rain?",
          answer:
            "No. With solid decking and underlayment, a residential standing-seam roof sounds similar to shingle. The old barn-roof echo comes from exposed panels over open purlins, which is not how we install.",
        },
        {
          question: "Will hail dent a metal roof?",
          answer:
            "Standing-seam panels handle typical North Texas hail better than asphalt, and stone-coated steel is available in Class 4 impact ratings. We match the panel gauge and profile to your exposure.",
        },
        {
          question: "Does metal work with my HOA?",
          answer:
            "Usually. We check the HOA palette and profile before ordering and provide color samples for approval. Several Frisco and Plano communities already have standing-seam roofs.",
        },
      ],
      estimatorPreset: { reason: "Metal upgrade", material: "metal" },
    },
  ],
  calculator: {
    propertySizes: [
      { key: "small", label: "Small", sqft: 1200, copy: "1,100–1,500 sq ft footprint" },
      { key: "medium", label: "Medium", sqft: 1800, copy: "1,600–2,100 sq ft footprint" },
      { key: "large", label: "Large", sqft: 2600, copy: "2,200–3,000 sq ft footprint" },
      { key: "xl", label: "Extra large", sqft: 3400, copy: "3,100–4,200 sq ft footprint" },
    ],
    footprintMin: 800,
    footprintMax: 5000,
    footprintStep: 100,
    defaultFootprint: 1800,
    pitchMultipliers: [
      { key: "standard", label: "Standard pitch", value: 1.12, copy: "Walkable, 4/12–6/12" },
      { key: "steep", label: "Steep pitch", value: 1.25, copy: "7/12+ or hard access" },
    ],
    materials: [
      {
        key: "architectural",
        label: "Architectural Shingle",
        shortLabel: "Architectural",
        basePerSqFt: 6.85,
        description: "Thicker profile, longer warranty and the most common North Texas choice.",
        bestFor: "Most replacements",
        lifespan: "25–30 years",
        warranty: "Lifetime limited",
      },
      {
        key: "impact",
        label: "Class 4 Impact Shingle",
        shortLabel: "Class 4",
        basePerSqFt: 8.4,
        description: "Hail-rated architectural shingle that can qualify for insurance discounts.",
        bestFor: "Repeated hail exposure",
        lifespan: "30+ years",
        warranty: "Lifetime limited",
      },
      {
        key: "metal",
        label: "Standing-Seam Metal",
        shortLabel: "Standing seam",
        basePerSqFt: 14.75,
        description: "Long-life metal panels with concealed fasteners and clean vertical lines.",
        bestFor: "Staying 10+ years",
        lifespan: "50+ years",
        warranty: "40-year material",
      },
      {
        key: "stone",
        label: "Stone-Coated Steel",
        shortLabel: "Stone-coated",
        basePerSqFt: 12.6,
        description: "Textured steel that looks like tile or shake and shrugs off hail.",
        bestFor: "HOA character roofs",
        lifespan: "40+ years",
        warranty: "Lifetime limited",
      },
    ],
    tearOffPerSqFt: 1.45,
    permitFee: 385,
    reasons: [
      "Storm or hail damage",
      "Active leak",
      "Aging roof / full replacement",
      "Metal upgrade",
      "Selling or buying a home",
      "Not sure yet",
    ],
    financing: {
      months: 60,
      apr: 9.99,
      note: "Checking your options does not affect your credit score.",
      sampleMonthly: 189,
    },
  },
  insuranceSteps: [
    {
      title: "Document before you file",
      body: "We photograph every slope, mark test squares and give you a dated damage report. You decide whether the claim is worth filing.",
    },
    {
      title: "Meet the adjuster on the roof",
      body: "Your project manager walks the roof with the adjuster so the scope matches the damage instead of a drive-by estimate.",
    },
    {
      title: "Restore and close the file",
      body: "One crew handles tear-off, installation, cleanup and the warranty packet. We reconcile the final invoice with the claim before you pay.",
    },
  ],
  reviews: [
    {
      quote:
        "Hail took out the west slope in April. Apex Shield documented damage the first adjuster missed, met the second one on the roof, and the claim covered the replacement. The crew finished in two days and swept the yard twice.",
      name: "Dana R.",
      initials: "DR",
      city: "Plano",
      neighborhood: "Willow Bend",
      service: "Roof Replacement",
      date: "May 2025",
      rating: 5,
    },
    {
      quote:
        "The estimator gave us a real range before anyone knocked on the door. The final quote landed inside it, and they handled the Plano permit and inspection without us chasing a single paper.",
      name: "Marcus T.",
      initials: "MT",
      city: "Plano",
      neighborhood: "Deerfield",
      service: "Roof Replacement",
      date: "March 2025",
      rating: 5,
    },
    {
      quote:
        "A branch came through the ridge at 9 pm. They tarped it that night, came back with a fixed repair price, and photographed everything for our insurer. I have never had a contractor answer the phone like that.",
      name: "Ellen S.",
      initials: "ES",
      city: "Allen",
      neighborhood: "Twin Creeks",
      service: "Emergency Leak Repair",
      date: "June 2025",
      rating: 5,
    },
    {
      quote:
        "We wanted one roof and done. The standing-seam crew was meticulous, the HOA color match was perfect, and the attic is noticeably cooler. Worth every dollar over another shingle cycle.",
      name: "Priya K.",
      initials: "PK",
      city: "Frisco",
      neighborhood: "Starwood",
      service: "Metal Roofing",
      date: "April 2025",
      rating: 5,
    },
    {
      quote:
        "Our 1980s Richardson roof had four soft panels nobody else mentioned. Apex Shield showed me photos, replaced the decking, and the price did not move from the written estimate.",
      name: "Tom H.",
      initials: "TH",
      city: "Richardson",
      neighborhood: "Canyon Creek",
      service: "Roof Replacement",
      date: "February 2025",
      rating: 5,
    },
    {
      quote:
        "The adjuster meeting was the difference. They knew exactly what to point at and stayed until the scope was right. The McKinney job was done before the next storm and the cleanup was spotless.",
      name: "Alicia M.",
      initials: "AM",
      city: "McKinney",
      neighborhood: "Stonebridge Ranch",
      service: "Storm & Hail Damage",
      date: "May 2025",
      rating: 5,
    },
  ],
  projects: [
    {
      id: "willow-bend-hail",
      city: "Plano",
      neighborhood: "Willow Bend",
      material: "Class 4 impact architectural shingle",
      tags: ["Storm / Hail", "Full Replacement"],
      timeline: "April 2025",
      duration: "2 days",
      summary: "1.75-inch hail claim on a 2,900 sq ft roof. Full tear-off, ridge vent rebuild, gutter realignment and a Class 4 upgrade.",
    },
    {
      id: "starwood-metal",
      city: "Frisco",
      neighborhood: "Starwood",
      material: "Standing-seam metal",
      tags: ["Metal"],
      timeline: "March 2025",
      duration: "4 days",
      summary: "Standing-seam roof over the main slope and covered patio, color-matched to the HOA palette with concealed fasteners.",
    },
    {
      id: "twin-creeks-branch",
      city: "Allen",
      neighborhood: "Twin Creeks",
      material: "Architectural shingle repair",
      tags: ["Repair", "Storm / Hail"],
      timeline: "June 2025",
      duration: "1 day",
      summary: "Branch puncture sealed, valley rebuilt and two downspouts re-routed away from the foundation after a midnight call.",
    },
    {
      id: "stonebridge-hail",
      city: "McKinney",
      neighborhood: "Stonebridge Ranch",
      material: "Impact-resistant architectural shingle",
      tags: ["Storm / Hail", "Full Replacement"],
      timeline: "May 2025",
      duration: "2 days",
      summary: "South and west slopes replaced on a 3,100 sq ft roof; synthetic underlayment and a new ridge vent added.",
    },
    {
      id: "canyon-creek-decking",
      city: "Richardson",
      neighborhood: "Canyon Creek",
      material: "Architectural shingle + decking",
      tags: ["Full Replacement", "Repair"],
      timeline: "February 2025",
      duration: "3 days",
      summary: "1980s roof torn off to four soft decking panels. Decking replaced, ridge vent added, finished in three days.",
    },
    {
      id: "heights-park-flat",
      city: "Richardson",
      neighborhood: "Heights Park",
      material: "Flat / low-slope membrane",
      tags: ["Repair"],
      timeline: "January 2025",
      duration: "2 days",
      summary: "Flat carport re-roof with tapered insulation and new scuppers to stop ponding at the rear wall.",
    },
  ],
  faqs: [
    {
      question: "Do you give free estimates?",
      answer:
        "Yes. Replacement and repair estimates are free: we measure, inspect the decking and attic, and put one fixed price in writing. There is no charge to get the number.",
    },
    {
      question: "Can I pay monthly?",
      answer:
        "Financing is available through our lending partners and depends on approval. The instant estimator shows an example monthly payment, and your written estimate explains the terms before any work begins. Checking options does not affect your credit score.",
    },
    {
      question: "What warranty do I get?",
      answer:
        "Every installation carries a 25-year workmanship warranty that transfers to the next owner, plus the manufacturer's material warranty. Both are included in writing with the final invoice.",
    },
    {
      question: "Do you work weekends and in storms?",
      answer:
        "Installations run Monday to Saturday, 7:00am to 7:00pm. Leaks and storm damage are the exception: the emergency line answers 24/7, and any after-hours call-out is quoted before we start.",
    },
    {
      question: "Do you pull the city permit?",
      answer:
        "Yes. Plano, Frisco, McKinney, Allen and Richardson all require permits for most replacements, and we pull them, post them and meet the inspector. The fee is already in your written estimate.",
    },
    {
      question: "Are you local to Dallas?",
      answer:
        "We are based in Dallas and work Plano, Frisco, McKinney, Allen and Richardson every week. The person who inspects your roof is the person accountable for the crew that installs it.",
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
          "Make the check payable to Apex Shield Roofing, write the invoice number in the memo, and hand it to your project manager.",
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

export function materialByKey(key: string): MaterialConfig | undefined {
  return siteConfig.calculator.materials.find((material) => material.key === key);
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
