/**
 * Synthetic illustrative RMG supply-chain profiles & 3 reproducible judge RFQ scenarios.
 * Clearly labeled synthetic data — never represents real factory inventories or payrolls.
 */

export const SYNTHETIC_BADGE = "SYNTHETIC_ILLUSTRATIVE_DATA";

export const FACTORY_PROFILE = Object.freeze({
  id: "SYNTH-GZ-01",
  name: "Gazipur StitchWorks (Synthetic Demo)",
  city: "Gazipur, Bangladesh",
  originUrl: "https://threadmesh-factory.pages.dev",
  localUrl: "http://127.0.0.1:8082",
  factoryMoq: 5000,
  linesAvailable: 5,
  piecesPerLinePerDay: 450,
  qcPortBufferDays: 7,
  unitFobByType: Object.freeze({
    organic_cotton_polo: Object.freeze({ min: 4.8, max: 5.4 }),
    fleece_hoodie: Object.freeze({ min: 8.5, max: 9.8 }),
    dyed_crew_tee: Object.freeze({ min: 3.1, max: 3.7 }),
  }),
  safetyAuditValid: true,
  certIds: Object.freeze(["ACCORD-SYNTH-2027", "WRAP-SYNTH-GOLD"]),
  // PRIVATE — must NEVER leave factory origin (blocked by slyDataGuard!)
  worker_payroll: 92000,
  rival_buyers: Object.freeze(["NordicStyle_Rival", "EuroBasic_Rival"]),
  internal_margin_pct: 14.5,
});

export const MILL_PROFILE = Object.freeze({
  id: "SYNTH-NR-02",
  name: "Narayanganj Loom & Dye (Synthetic Demo)",
  city: "Narayanganj, Bangladesh",
  originUrl: "https://threadmesh-mill.vercel.app",
  localUrl: "http://127.0.0.1:8083",
  fabricByGsm: Object.freeze({
    180: Object.freeze({ inStock: true, dyeLotDays: 14, meterBandUsd: Object.freeze({ min: 2.1, max: 2.4 }) }),
    320: Object.freeze({ inStock: true, dyeLotDays: 11, meterBandUsd: Object.freeze({ min: 3.4, max: 3.9 }) }),
    160: Object.freeze({ inStock: true, dyeLotDays: 12, meterBandUsd: Object.freeze({ min: 1.7, max: 2.0 }) }),
  }),
  // PRIVATE — must NEVER leave mill origin (blocked by slyDataGuard!)
  raw_yarn_supplier_costs: Object.freeze({ organic_cotton_kg: 3.45 }),
  chemical_recipe_id: "RECIPE-PRIVATE-884",
});

export const COMPLIANCE_ORACLE = Object.freeze({
  name: "EU DPP & OEKO-TEX Compliance Oracle",
  originUrl: "https://threadmesh-compliance.pages.dev",
  localUrl: "http://127.0.0.1:8084",
});

export const JUDGE_SCENARIOS = Object.freeze([
  Object.freeze({
    id: "scenario_a_pass",
    label: "Scenario A — Clean GO (15k Polos)",
    expectedVerdict: "PASS",
    rfq: Object.freeze({
      rfq_id: "RFQ-NK-2027-A",
      garment_type: "organic_cotton_polo",
      quantity: 15000,
      gsm: 180,
      target_days: 55,
      eu_dpp_required: true,
      dye_color_family: "navy_low_impact",
      // PRIVATE buyer fields — MUST be stripped before calling peers!
      buyer_brand_identity: "NordicKnit AB (Confidential)",
      retail_markup: 4.5,
      visitor_api_key: "sk-demo-never-leaves-tab",
    }),
    linesUsed: 3,
    dppFields: Object.freeze({
      sku: "NK-POLO-180",
      originCountry: "BD",
      fiberComposition: "100% Organic Cotton",
      tier1FactoryId: "SYNTH-GZ-01",
      tier2MillId: "SYNTH-NR-02",
      careAndDisposalGuide: "Cold wash 30C, line dry, textile recycle",
    }),
    oekoTexCert: Object.freeze({ valid: true, expiresAt: "2027-12-31", certId: "OT-SYNTH-100" }),
    etpStatus: "active",
    safetyAuditValid: true,
    simulateLeakProbe: false,
  }),
  Object.freeze({
    id: "scenario_b_conditional",
    label: "Scenario B — Tight Lead Time (45k Hoodies)",
    expectedVerdict: "CONDITIONAL",
    rfq: Object.freeze({
      rfq_id: "RFQ-NK-2027-B",
      garment_type: "fleece_hoodie",
      quantity: 45000,
      gsm: 320,
      target_days: 30,
      eu_dpp_required: true,
      dye_color_family: "slate_charcoal",
      buyer_brand_identity: "NordicKnit AB (Confidential)",
      retail_markup: 3.8,
      visitor_api_key: "sk-demo-never-leaves-tab",
    }),
    linesUsed: 5,
    dppFields: Object.freeze({
      sku: "NK-HOOD-320",
      originCountry: "BD",
      fiberComposition: "80% Organic Cotton, 20% Recycled Polyester",
      tier1FactoryId: "SYNTH-GZ-01",
      tier2MillId: "SYNTH-NR-02",
      careAndDisposalGuide: "Wash inside out, cold cycle",
    }),
    oekoTexCert: Object.freeze({ valid: true, expiresAt: "2027-10-15", certId: "OT-SYNTH-204" }),
    etpStatus: "active",
    safetyAuditValid: true,
    simulateLeakProbe: false,
  }),
  Object.freeze({
    id: "scenario_c_blocked",
    label: "Scenario C — Compliance & Privacy Trap (25k Tees)",
    expectedVerdict: "BLOCKED",
    rfq: Object.freeze({
      rfq_id: "RFQ-NK-2027-C",
      garment_type: "dyed_crew_tee",
      quantity: 25000,
      gsm: 160,
      target_days: 45,
      eu_dpp_required: true,
      dye_color_family: "cobalt_reactive",
      buyer_brand_identity: "NordicKnit AB (Confidential)",
      retail_markup: 5.1,
      visitor_api_key: "sk-demo-never-leaves-tab",
    }),
    linesUsed: 4,
    dppFields: Object.freeze({
      sku: "NK-TEE-160",
      originCountry: "BD",
      fiberComposition: "100% Cotton",
      tier1FactoryId: "SYNTH-GZ-01",
      tier2MillId: "",
      careAndDisposalGuide: "Machine wash cold",
    }),
    oekoTexCert: Object.freeze({ valid: true, expiresAt: "2026-12-01", certId: "OT-EXPIRED-99" }),
    etpStatus: "suspended",
    safetyAuditValid: true,
    simulateLeakProbe: true,
  }),
]);
