/*
 * TMLN Store catalog.
 *
 * EMPTY BY DESIGN: no stock or prices are invented. The founder supplies each
 * item; the shop shows a "collection opening soon" state until then.
 *
 * Item schema (one object per physical item / SKU):
 * {
 *   sku: "SUP-0001",                 // unique
 *   name: "Box Logo Hooded Sweatshirt",
 *   brand: "Supreme",                // independent resale — not affiliated
 *   category: "apparel",             // apparel | accessories | collectibles
 *   size: "L", color: "Ash Grey",
 *   condition: "New with tags",      // honest condition grade
 *   flaws: "",                       // describe any flaw, or ""
 *   provenance: "Purchased at retail, receipt on file",
 *   quantity: 1,                     // 0 = sold out
 *   price: 0,                        // in store.currency, founder-set
 *   shippingWeightOz: 0,
 *   photos: ["assets/products/SUP-0001-1.jpg"], // ORIGINAL photos only
 *   checkoutUrl: "",                 // hosted Shopify/Square product or checkout URL
 *   model: { glb: "", usdz: "" },    // optional approved 3D model for AR
 * }
 *
 * Inventory truth lives in the hosted commerce platform. Its checkout must be
 * inventory-aware so one-off items cannot be sold twice; `quantity` here is a
 * display mirror and should be refreshed whenever stock changes.
 */
window.TMLN_CATALOG = [];
