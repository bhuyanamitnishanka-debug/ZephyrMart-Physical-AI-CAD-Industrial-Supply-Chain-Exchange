(function () {
  "use strict";
  window.ZephyrBridgeActions = {
    specVersion: "0.3",
    site: "zephyrmart_exchange",
    sharedReads: ["get_catalog_state", "calculate_freight"],
    sharedWritesRequireOriginAllowlist: true,
    irreversibleActions: ["place_b2b_order"],
    manifestUrl: "../agent-manifest.json",
    networkUrl: "../zephyrmart.network.json"
  };
})();
