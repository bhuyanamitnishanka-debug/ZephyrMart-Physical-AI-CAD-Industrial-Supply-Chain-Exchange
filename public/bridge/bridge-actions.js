(function () {
  "use strict";
  window.ZephyrBridgeActions = {
    specVersion: "0.3",
    site: "zephyrmart",
    sharedReads: ["get_catalog_state", "calculate_freight_and_credit"],
    sharedWritesRequireOriginAllowlist: true,
    irreversibleActions: ["place_b2b_order"],
    manifestUrl: "../agent-manifest.json",
    networkUrl: "../zephyrmart.network.json",
    mcpUrl: "../agent-mcp.json"
  };
})();
