/**
 * public/site-actions.js
 * Connects Open Agentic Web runtime actions to ZephyrMart's React + Three.js cockpit.
 * Exposes the four canonical actions matching index.html JSON-LD, agent-manifest.json,
 * zephyrmart.network.json, and agent-mcp.json.
 */
(function () {
  "use strict";

  function readDomMachines() {
    var nodes = document.querySelectorAll("[data-part-id]");
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      list.push({
        id: el.getAttribute("data-part-id"),
        sku: el.getAttribute("data-part-sku") || "",
        title: el.getAttribute("data-part-title") || "",
      });
    }
    return list;
  }

  var handlers = {
    get_catalog_state: async function (args) {
      if (window.ZephyrBridge && typeof window.ZephyrBridge.getCatalogState === "function") {
        return await window.ZephyrBridge.getCatalogState(args || {});
      }
      return {
        status: "ready",
        page_title: document.title,
        visible_machines: readDomMachines(),
      };
    },

    update_cad_parameters: async function (args) {
      if (window.ZephyrBridge && typeof window.ZephyrBridge.updateCadParameters === "function") {
        return await window.ZephyrBridge.updateCadParameters(args || {});
      }
      window.dispatchEvent(new CustomEvent("zephyr:updateCad", { detail: args || {} }));
      return { status: "dispatched", applied: args || {} };
    },

    calculate_freight_and_credit: async function (args) {
      if (window.ZephyrBridge && typeof window.ZephyrBridge.calculateFreightAndCredit === "function") {
        return await window.ZephyrBridge.calculateFreightAndCredit(args || {});
      }
      window.dispatchEvent(new CustomEvent("zephyr:calculateQuote", { detail: args || {} }));
      return { status: "dispatched", args: args || {} };
    },

    place_b2b_order: async function (args) {
      if (window.ZephyrBridge && typeof window.ZephyrBridge.placeB2bOrder === "function") {
        // Opens ZephyrMart's native OrderConfirmModal for human-in-the-loop confirmation
        return await window.ZephyrBridge.placeB2bOrder(args || {});
      }
      return { status: "awaiting_confirmation", args: args || {} };
    },
  };

  window.registerZephyrAgentActions = function (runtime) {
    if (!runtime || typeof runtime.registerAction !== "function") {
      window.ZephyrSiteActions = handlers;
      return handlers;
    }
    runtime.registerAction("get_catalog_state", handlers.get_catalog_state);
    runtime.registerAction("update_cad_parameters", handlers.update_cad_parameters);
    runtime.registerAction("calculate_freight_and_credit", handlers.calculate_freight_and_credit);
    runtime.registerAction("place_b2b_order", handlers.place_b2b_order);
    window.ZephyrSiteActions = handlers;
    return handlers;
  };

  // Expose standalone handlers immediately for direct inspection
  window.ZephyrSiteActions = handlers;
})();
