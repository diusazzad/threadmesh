import { MILL_PROFILE, SYNTHETIC_BADGE } from "/shared/syntheticProfiles.js";
import { filterOutboundPayload } from "/shared/slyDataGuard.js";

export function registerActions(actions) {
  actions.register({
    name: "check_fabric_lot",
    description: "Read allowlisted public GSM stock, dye-lot turnaround, ETP status, and OEKO-TEX readiness.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => filterOutboundPayload("mill-peer", {
      fabric_in_stock: MILL_PROFILE.fabricByGsm[180].inStock,
      dye_lot_days: MILL_PROFILE.fabricByGsm[180].dyeLotDays,
      etp_status: "active",
      oeko_tex_valid: true,
      indicative_meter_band_usd: MILL_PROFILE.fabricByGsm[180].meterBandUsd,
      synthetic_badge: SYNTHETIC_BADGE,
    }).payload,
  });
}
