/**
 * Registers ThreadMesh Buyer Desk operations with the Open Agentic Web browser runtime.
 * Maps agent-manifest.json actions.agentTools -> website_* model tools cleanly.
 */
import { ThreadMeshApp } from "./app.js";

export function registerActions(actions) {
  actions.register({
    name: "get_sourcing_state",
    description: "Read the active RFQ verdict, 4-origin status, and synthetic scenario catalog.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ThreadMeshApp.getState(),
  });

  actions.register({
    name: "run_scenario_evaluation",
    description: "Evaluate Scenario A (PASS), B (CONDITIONAL), or C (BLOCKED + privacy probe) deterministically.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["scenarioId"],
      properties: {
        scenarioId: {
          type: "string",
          enum: ["scenario_a_pass", "scenario_b_conditional", "scenario_c_blocked"],
          description: "Preset scenario ID to evaluate.",
        },
      },
    },
    execute: (args) => {
      if (!args || typeof args.scenarioId !== "string") {
        throw new TypeError("scenarioId must be a valid string.");
      }
      return ThreadMeshApp.runScenarioById(args.scenarioId);
    },
  });

  actions.register({
    name: "inspect_sly_data_boundary",
    description: "Return allowed outbound keys and blocked/redacted private keys from the latest peer exchange.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ThreadMeshApp.getPrivacySnapshot(),
  });
}
