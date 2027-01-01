// DOM-free read-only actions shared by Gazipur StitchWorks (Factory Peer) via the OAW bridge.
// Returns strictly allowlisted synthetic capacity facts — never payroll or rival buyers.
import { FACTORY_PROFILE, SYNTHETIC_BADGE } from "../shared/syntheticProfiles.js";
import { filterOutboundPayload } from "../shared/slyDataGuard.js";

const EVERY_SITE = ["*"];

export function registerActions(actions) {
  actions.register({
    name: "check_capacity",
    description: "Read allowlisted public MOQ, capacity, FOB band, and certification IDs (never payroll or rival buyers).",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => filterOutboundPayload("factory-peer", {
      can_meet_moq: true,
      available_line_days: 28,
      earliest_ship_days: 33,
      indicative_fob_band_usd: FACTORY_PROFILE.unitFobByType.organic_cotton_polo,
      cert_ids: FACTORY_PROFILE.certIds,
      synthetic_badge: SYNTHETIC_BADGE,
    }).payload,
  });
}
