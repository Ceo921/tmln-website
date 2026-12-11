# TMLN — Phase 1 immersive website + store

A static site with no build step and no backend. Every library is vendored locally, so it runs from any static host (GitHub Pages, Vercel, Netlify, Cloudflare Pages, S3) over HTTPS.

Built from `../TMLN_Woke_Immersive_Website_Handoff.pdf` (the revised master handoff, 10 Dec 2026), which supersedes `../Timeline_Woke_Website_Handoff.pdf`.

## Run locally
```
cd ~/Agents/projects/timeline/site
python3 -m http.server 8811 --bind 127.0.0.1
# open http://127.0.0.1:8811
```
It must be served over HTTP. Opening the file directly (`file://`) breaks the 3D modules.

## Where to edit
| What | File |
|---|---|
| Company name, address, email, IG, form endpoints, store on/off, brand confirmations | `js/config.js` |
| Store inventory (empty by design) | `js/catalog.js`, which documents the schema at the top |
| Product photos | `assets/products/` (original photos only) |
| Approved 3D/AR models | `assets/models/` (`.glb`; `.usdz` optional) |
| Page copy | `index.html` |
| Shipping/returns + privacy drafts | `shipping-returns.html`, `privacy.html` (bracketed items are pending) |

## What is real vs. placeholder
| Item | State |
|---|---|
| Portal intro (shader-distorted ring, particle tunnel, warp transition, skippable with the button or Esc) | Working |
| Scroll parallax: bg/mid/fg layers moving independently, camera-like section entrances, pointer depth, iOS/Android orientation depth behind a permission prompt | Working |
| Reactive typography and card tilt/spotlight | Working |
| Spatial preview (Three.js, splat-style points, orbit/zoom/reset/auto-orbit, keyboard) | Working, labeled **Illustrative**. The scene is procedural, not a reconstruction. Swap in a real splat when the founder supplies one. |
| AR (model-viewer: Quick Look on iOS, WebXR/Scene Viewer on Android, 3D fallback with honest device status) | Code works. The model is a **sample** portal ring. Not yet tested on a real phone. Scene Viewer needs the site on a public HTTPS URL. |
| Reduced motion (OS setting + header toggle), skip link, keyboard nav, mobile menu, non-WebGL fallback | Working |
| All 11 nav sections and every division, with status labels | Present. Statuses are my best reading of the handoff and need founder confirmation. |
| Early-access and contact forms | **Disabled ("opens soon")** until `forms.*Endpoint` or `company.email` is set. With an endpoint, the form posts to it. With only an email, the form opens the visitor's email app. It never shows a fake confirmation. |
| Store | **Coming-soon state.** Product grid, filters, product detail page, sold-out state, hosted-checkout button and order-confirmed page are built and were tested with a throwaway fixture. A buy button appears only when `store.open` is true, the item has a `checkoutUrl`, and quantity > 0. |
| Originals poster art | Gradient placeholders marked "Placeholder art" |
| Brand names awaiting confirmation | Marked with † (Yattaminas, We Ar Annunaki, HIM / Not Them, Not From Here Exotics, Wonder Weed, Dragon Source) |

## Tested (Chrome desktop 1512×900 and 400×860 mobile emulation, 10 Dec 2026)
- No console errors on any page.
- Intro → Enter warp → hero; Skip button and Esc both work.
- Spatial: drag orbit, zoom buttons, render loop runs only while visible.
- AR: model loads; reports "3D only" on desktop as expected.
- Store: empty state; with the fixture, Available / Sold out / buy link appear only when buyable.
- Mobile: no horizontal overflow, the menu opens and closes, the CTAs stack.
- Reduced-motion toggle freezes parallax.
- **Not yet tested:** real iPhone Safari, Android Chrome, actual AR placement, a live form endpoint, a real checkout.

## Founder inputs that block publication or sales
1. Legal company name, public email, office address, Instagram link → `js/config.js`
2. Domain plus company-owned hosting account (add a deployer with MFA and least privilege)
3. Logo and brand hierarchy; confirm division names, ownership and status labels
4. Form provider (company account) for early access and contact, or at least a public email
5. Inventory: SKU, name, size/color, condition, flaws, provenance, quantity, price, weight, original photos
6. Commerce account (Shopify or Square, company-owned) with payout, tax, shipping regions, returns
7. Approved 3D model(s) for AR, plus a Gaussian splat if one exists
8. Originals synopses and artwork; Dragon Source service descriptions
9. Final copy approval and go-ahead to publish

## Next week: Supabase integration plan
- Move `config.js`/`catalog.js` content into Supabase tables (`divisions`, `products`, `site_settings`), readable through anon-key RLS policies. Keep the commerce provider as the inventory source of truth.
- Point the early-access form at a Supabase Edge Function writing to `waitlist` (RLS: insert-only for anon, no select).
- Next.js + TypeScript app shell for auth (Supabase Auth), protected routes, private `memories` storage bucket with owner-only RLS, user-controlled sharing.
- Reuse `js/spatial.js` as a React Three Fiber component; add a splat viewer for real captures.
- Service-role keys stay server-side only.
