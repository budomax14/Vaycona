// Refresh of the built-in templates with the Business Essentials design
// elements (public/elements/business-essentials/). Each built-in gets a
// small, theme-matched set of real, editable `element` objects — corners,
// dividers, waves, ornaments, gradient accents — recolored to that
// template's own palette. Nothing about the original template is removed
// or moved: decorations are inserted above the background shapes and
// below the first text object of the page, so text always stays on top.
//
// Placement is computed, not hand-positioned per template, with two
// guards so the same recipe works across very different layouts:
//   - a decoration that would overlap any text box is shrunk (a few
//     steps) and dropped entirely if it still collides;
//   - a corner/edge decoration sitting on a solid band of nearly the same
//     color (e.g. a gold header bar under a gold corner) is moved inward
//     past that band so it never disappears.

import { getDefaultProps } from "./objectRegistry";
import { elementKeyOf } from "./elements/elementLibrary";

const COLLECTION = "business-essentials";

// Catalog facts for the elements used below: file path, intrinsic size,
// and the source paints a recolor maps from (taken from the SVGs
// themselves — e.g. the "*-1"/"*-6" luxury corners are gold gradients).
const E = {
  goldDecoCorner: { id: "luxury-corners-06", file: "luxury-corners/svg/luxury-corners-06-art-deco-1.svg", w: 250, h: 250, paints: null },
  goldInlayCorner: { id: "luxury-corners-21", file: "luxury-corners/svg/luxury-corners-21-diamond-inlay-1.svg", w: 250, h: 250, paints: null },
  goldRuleCorner: { id: "luxury-corners-01", file: "luxury-corners/svg/luxury-corners-01-double-rule-1.svg", w: 250, h: 250, paints: null },
  inlayCorner: { id: "luxury-corners-24", file: "luxury-corners/svg/luxury-corners-24-diamond-inlay-4.svg", w: 250, h: 250, paints: { mono: "#D4AA52" } },
  roundedCorner: { id: "luxury-corners-19", file: "luxury-corners/svg/luxury-corners-19-rounded-4.svg", w: 250, h: 250, paints: { mono: "#D4AA52" } },
  bevelCorner: { id: "luxury-corners-14", file: "luxury-corners/svg/luxury-corners-14-beveled-4.svg", w: 250, h: 250, paints: { mono: "#D4AA52" } },
  decoCorner: { id: "luxury-corners-09", file: "luxury-corners/svg/luxury-corners-09-art-deco-4.svg", w: 250, h: 250, paints: { mono: "#D4AA52" } },

  sprigOutline: { id: "elegant-ornaments-01", file: "elegant-ornaments/svg/elegant-ornaments-01-botanical-outline-1.svg", w: 256, h: 256, paints: { mono: "#A9813E" } },
  sprigSolid: { id: "elegant-ornaments-06", file: "elegant-ornaments/svg/elegant-ornaments-06-botanical-silhouette-1.svg", w: 256, h: 256, paints: { mono: "#A9813E" } },
  decoOrnament: { id: "elegant-ornaments-11", file: "elegant-ornaments/svg/elegant-ornaments-11-deco-corner-1.svg", w: 256, h: 256, paints: { mono: "#A9813E" } },
  scroll: { id: "elegant-ornaments-16", file: "elegant-ornaments/svg/elegant-ornaments-16-scrollwork-1.svg", w: 256, h: 256, paints: { mono: "#A9813E" } },
  rosette: { id: "elegant-ornaments-21", file: "elegant-ornaments/svg/elegant-ornaments-21-rosette-1.svg", w: 256, h: 256, paints: { mono: "#A9813E" } },

  flourishLine: { id: "decorative-lines-16", file: "decorative-lines/svg/decorative-lines-16-flourish-1.svg", w: 360, h: 60, paints: { mono: "#B1863C" } },
  diamondLine: { id: "decorative-lines-06", file: "decorative-lines/svg/decorative-lines-06-diamond-1.svg", w: 360, h: 60, paints: { mono: "#B1863C" } },
  fiveDotLine: { id: "decorative-lines-21", file: "decorative-lines/svg/decorative-lines-21-five-dot-1.svg", w: 360, h: 60, paints: { mono: "#B1863C" } },
  doubleBarLine: { id: "decorative-lines-11", file: "decorative-lines/svg/decorative-lines-11-double-bar-1.svg", w: 360, h: 60, paints: { mono: "#B1863C" } },

  stack: { id: "geometric-accents-01", file: "geometric-accents/svg/geometric-accents-01-diagonal-stack-1.svg", w: 250, h: 250, paints: { tri: ["#152A46", "#3875AE", "#C8E2F3"] } },
  folded: { id: "geometric-accents-04", file: "geometric-accents/svg/geometric-accents-04-folded-corner-1.svg", w: 250, h: 250, paints: { tri: ["#141719", "#B6BBC2", "#F1F3F5"] } },
  shard: { id: "geometric-accents-19", file: "geometric-accents/svg/geometric-accents-19-facet-shard-1.svg", w: 250, h: 250, paints: { tri: ["#1D2939", "#E66B38", "#FFD6BD"] } },
  chevron: { id: "geometric-accents-25", file: "geometric-accents/svg/geometric-accents-25-modern-chevron-1.svg", w: 250, h: 250, paints: { tri: ["#152A46", "#3875AE", "#C8E2F3"] } },
  grid: { id: "geometric-accents-28", file: "geometric-accents/svg/geometric-accents-28-grid-cutout-1.svg", w: 250, h: 250, paints: { tri: ["#141719", "#B6BBC2", "#F1F3F5"] } },

  swell: { id: "abstract-waves-01", file: "abstract-waves/svg/abstract-waves-01-swell-1.svg", w: 400, h: 280, paints: { tri: ["#152A46", "#3875AE", "#C8E2F3"] } },
  crest: { id: "abstract-waves-16", file: "abstract-waves/svg/abstract-waves-16-crest-1.svg", w: 400, h: 280, paints: { tri: ["#071B34", "#D4AA52", "#FFF0B6"] } },
  silk: { id: "abstract-waves-22", file: "abstract-waves/svg/abstract-waves-22-silk-1.svg", w: 400, h: 280, paints: { tri: ["#142D23", "#5C8C69", "#C6DDBC"] } },

  blob: { id: "gradient-shapes-16", file: "gradient-shapes/svg/gradient-shapes-16-organic-blob-1.svg", w: 256, h: 256, paints: { triGradient: ["#1A2930", "#008D89", "#92D9CC"] } },
  orb: { id: "gradient-shapes-01", file: "gradient-shapes/svg/gradient-shapes-01-orb-1.svg", w: 256, h: 256, paints: { triGradient: ["#1A2930", "#008D89", "#92D9CC"] } },

  goldRibbon: { id: "metallic-accents-09", file: "metallic-accents/svg/metallic-accents-09-ribbon-gold.svg", w: 400, h: 160, paints: null },
  goldSilk: { id: "metallic-accents-17", file: "metallic-accents/svg/metallic-accents-17-silk-gold.svg", w: 400, h: 160, paints: null },
  roseRibbon: { id: "metallic-accents-11", file: "metallic-accents/svg/metallic-accents-11-ribbon-rose-gold.svg", w: 400, h: 160, paints: null },
  silverRibbon: { id: "metallic-accents-10", file: "metallic-accents/svg/metallic-accents-10-ribbon-silver.svg", w: 400, h: 160, paints: null },

  dots: { id: "patterns-01", file: "patterns/svg/patterns-01-halftone-dots-1.svg", w: 240, h: 240, paints: { mono: "#B6BBC2" } },
};

// --- color helpers --------------------------------------------------------

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}
function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  if (!A || !B) return a;
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
}
function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 1;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// colorMap for one element given the template's accent (and optional
// explicit dark/light tones): monochrome art takes the accent; three-tone
// art becomes a dark/accent/light ramp of it. Metallic art keeps its
// original gold/silver/rose finish (paints: null).
function colorMapFor(el, tones) {
  const p = el.paints;
  if (!p) return null;
  const accent = tones.accent.toUpperCase();
  if (p.mono) return { [`fill:${p.mono}`]: accent, [`stroke:${p.mono}`]: accent };
  const ramp = [tones.dark || mix(accent, "#000000", 0.55), accent, tones.light || mix(accent, "#FFFFFF", 0.72)];
  const src = p.tri || p.triGradient;
  const role = p.triGradient ? "gradient" : "fill";
  return Object.fromEntries(src.map((c, i) => [`${role}:${c}`, ramp[i].toUpperCase()]));
}

// --- placement -----------------------------------------------------------

const intersects = (a, b, pad = 0) => a.x < b.x + b.width + pad && a.x + a.width + pad > b.x && a.y < b.y + b.height + pad && a.y + a.height + pad > b.y;

function textBoxes(pageItems) {
  return pageItems.filter((it) => it.type === "text" && !it.hidden).map((it) => ({ x: it.x, y: it.y, width: it.width, height: it.height }));
}

// Small illustrative objects (icons, confetti, balloons, badges) a corner
// piece shouldn't land on top of. Big shapes are backgrounds/bands and
// are handled by resolveBands instead.
function smallObjectBoxes(pageItems, page) {
  const limit = page.width * page.height * 0.03;
  return pageItems
    .filter((it) => !it.hidden && (it.type === "icon" || (it.type === "shape" && it.width * it.height < limit && it.width > 2 && it.height > 2)))
    .map((it) => ({ x: it.x, y: it.y, width: it.width, height: it.height }));
}

// Solid bands (header/footer bars, side strips) that aren't the page
// background itself — a decoration of nearly the same color would vanish
// on top of one, so it's nudged past it instead.
function solidBands(pageItems, page) {
  return pageItems.filter(
    (it) =>
      it.type === "shape" &&
      !it.hidden &&
      (it.opacity ?? 1) > 0.5 &&
      typeof it.fill === "string" &&
      /^#[0-9a-f]{6}$/i.test(it.fill) &&
      it.width * it.height < page.width * page.height * 0.85 &&
      it.width * it.height >= page.width * page.height * 0.03
  );
}

// spec: { el, at, size, inset, width, height, opacity, tones? }
//   at: tl|tr|bl|br (corner, flipped to face inward), top|bottom (edge,
//       full or partial width, centered), topCenter|bottomCenter (small
//       centered piece), or { x, y } fractions of the page for free spots.
function placeBox(spec, page) {
  const { width: W, height: H } = page;
  const short = Math.min(W, H);
  const el = E[spec.el];
  const inset = (spec.inset ?? 0.035) * short;
  if (["tl", "tr", "bl", "br"].includes(spec.at)) {
    const s = (spec.size ?? 0.16) * short;
    const w = s;
    const h = (s * el.h) / el.w;
    return {
      x: spec.at.endsWith("l") ? inset : W - inset - w,
      y: spec.at.startsWith("t") ? inset : H - inset - h,
      width: w,
      height: h,
      flipX: spec.at.endsWith("r"),
      flipY: spec.at.startsWith("b"),
    };
  }
  if (spec.at === "top" || spec.at === "bottom") {
    const w = (spec.width ?? 1) * W;
    const h = spec.height != null ? spec.height * H : (w * el.h) / el.w;
    return { x: (W - w) / 2, y: spec.at === "top" ? 0 : H - h, width: w, height: h, flipX: !!spec.flipX, flipY: spec.at === "top" };
  }
  if (spec.at === "topCenter" || spec.at === "bottomCenter") {
    const w = (spec.width ?? 0.3) * W;
    const h = (w * el.h) / el.w;
    const y = spec.at === "topCenter" ? inset + (spec.offset ?? 0) * H : H - inset - h - (spec.offset ?? 0) * H;
    return { x: (W - w) / 2, y, width: w, height: h, flipX: false, flipY: false };
  }
  const w = (spec.size ?? 0.2) * short;
  const h = (w * el.h) / el.w;
  return { x: spec.at.x * W - w / 2, y: spec.at.y * H - h / 2, width: w, height: h, flipX: !!spec.flipX, flipY: !!spec.flipY };
}

const CORNERS = ["tl", "tr", "bl", "br"];
const contains = (outer, inner, pad = 0) =>
  inner.x >= outer.x + pad && inner.y >= outer.y + pad && inner.x + inner.width <= outer.x + outer.width - pad && inner.y + inner.height <= outer.y + outer.height - pad;

// Resolves a placement against same-colored solid bands. Returns
// { box, recolor } — `recolor` (a hex) when the piece now sits INSIDE a
// band and must take a contrasting color, or null.
//   - single-color art that fits inside the band (shrunk to the band's
//     height if needed) stays at its edge, recolored for contrast;
//   - anything else is moved past the band, toward the page center.
function resolveBands(box, spec, bands, color, page, contrastCandidates, recolorable) {
  if (!color || typeof spec.at !== "string" || ![...CORNERS, "topCenter", "bottomCenter"].includes(spec.at)) return { box, recolor: null };
  const top = spec.at.startsWith("t");
  const gap = Math.min(page.width, page.height) * 0.025;
  let next = { ...box };
  let recolor = null;
  for (const band of bands) {
    if (!intersects(next, band) || contrast(band.fill, recolor || color) > 1.6) continue;
    // A "rectangle" with a large corner radius is visually a circle/pill —
    // only genuinely boxy bands can host a piece inside them.
    const isRect = (band.shapeKind === "rectangle" || band.shapeKind === "roundedRectangle") && (band.cornerRadius || 0) < Math.min(band.width, band.height) * 0.2;
    if (recolorable && isRect && band.height > gap * 3) {
      const size = Math.min(next.height, band.height - gap * 2);
      const k = size / next.height;
      const fitted = {
        ...next,
        width: next.width * k,
        height: size,
        x: next.x + next.width / 2 > page.width / 2 ? next.x + next.width - next.width * k : next.x,
        y: top ? band.y + gap : band.y + band.height - gap - size,
      };
      if (contains(band, { ...fitted, x: band.x + 1, width: Math.min(fitted.width, band.width - 2) })) {
        next = fitted;
        recolor = contrastCandidates.reduce((best, c) => (contrast(c, band.fill) > contrast(best, band.fill) ? c : best), contrastCandidates[0]);
        continue;
      }
    }
    next = top ? { ...next, y: band.y + band.height + gap } : { ...next, y: band.y - next.height - gap };
  }
  return { box: next, recolor };
}

function fitAroundText(box, texts, page) {
  const pad = Math.min(page.width, page.height) * 0.012;
  let current = box;
  for (let step = 0; step < 5; step += 1) {
    if (!texts.some((t) => intersects(current, t, pad))) return current;
    // Shrink toward the box's outer anchor (the page edge it hugs).
    const k = 0.82;
    const w = current.width * k;
    const h = current.height * k;
    const anchorRight = current.x + current.width / 2 > page.width / 2;
    const anchorBottom = current.y + current.height / 2 > page.height / 2;
    current = {
      ...current,
      x: anchorRight ? current.x + current.width - w : current.x,
      y: anchorBottom ? current.y + current.height - h : current.y,
      width: w,
      height: h,
    };
  }
  return texts.some((t) => intersects(current, t, pad)) ? null : current;
}

function makeElement(id, pageId, spec, box, tones) {
  const el = E[spec.el];
  return {
    id,
    pageId,
    parentId: null,
    type: "element",
    ...getDefaultProps("element"),
    elementKey: elementKeyOf(COLLECTION, el.id),
    src: `${COLLECTION}/${el.file}`,
    name: el.id.replace(/-(\d+)$/, " $1").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()),
    colorMap: colorMapFor(el, { ...tones, ...(spec.tones || {}) }),
    naturalWidth: el.w,
    naturalHeight: el.h,
    x: Math.round(box.x * 100) / 100,
    y: Math.round(box.y * 100) / 100,
    width: Math.round(box.width * 100) / 100,
    height: Math.round(box.height * 100) / 100,
    flipX: !!box.flipX,
    flipY: !!box.flipY,
    rotation: 0,
    opacity: spec.opacity ?? 1,
    locked: false,
    hidden: false,
    createdAt: 0,
    updatedAt: 0,
  };
}

// --- recipes --------------------------------------------------------------
// Each returns the decoration specs for one page; `t` = tones.

const corners4 = (el, size, extra = {}) => ["tl", "tr", "bl", "br"].map((at) => ({ el, at, size, ...extra }));
const corners2 = (el, size, extra = {}) => ["tl", "br"].map((at) => ({ el, at, size, ...extra }));

export const RECIPES = {
  // Gold metallic art-deco corners — black/gold, emerald, anniversary.
  goldDeco: () => [...corners4("goldDecoCorner", 0.15)],
  // Same deco corners as single-color line art — recolorable, so on a
  // template with solid header/footer bars they sit inside the bars in a
  // contrasting tone.
  decoCorners: () => [...corners4("decoCorner", 0.15)],
  // Gold double-rule corners + a gold flourish near the foot of the page.
  goldClassic: () => [...corners2("goldRuleCorner", 0.17), { el: "flourishLine", at: "bottomCenter", width: 0.34, offset: 0.035 }],
  // Accent-colored diamond-inlay corners on all four sides (certificates,
  // classic invitations).
  inlayFrame: () => [...corners4("inlayCorner", 0.13)],
  // Botanical sprigs in two opposite corners — floral/romantic/rustic.
  botanical: () => [
    { el: "sprigOutline", at: "bl", size: 0.3, inset: 0.02 },
    { el: "sprigOutline", at: "tr", size: 0.3, inset: 0.02 },
  ],
  botanicalSolid: () => [
    { el: "sprigSolid", at: "bl", size: 0.28, inset: 0.02, opacity: 0.85 },
    { el: "sprigSolid", at: "tr", size: 0.28, inset: 0.02, opacity: 0.85 },
  ],
  // Rounded fine-line corners + a rosette at the top — soft/elegant.
  softElegant: () => [...corners2("roundedCorner", 0.14), { el: "rosette", at: "topCenter", width: 0.1, offset: 0.01, opacity: 0.9 }],
  // Scrollwork pair — romance, sweet sixteen, bridal.
  scrolls: () => [
    { el: "scroll", at: "bl", size: 0.24, inset: 0.025 },
    { el: "scroll", at: "tr", size: 0.24, inset: 0.025 },
  ],
  // Layered three-tone wave across the bottom edge — beach, kids, soft.
  waveBottom: () => [{ el: "swell", at: "bottom", height: 0.13 }],
  silkBottom: () => [{ el: "silk", at: "bottom", height: 0.12 }],
  crestBottom: () => [{ el: "crest", at: "bottom", height: 0.12 }],
  // Geometric corner pair — modern business / flyers / covers.
  geoStack: () => [{ el: "stack", at: "tr", size: 0.24, inset: 0 }, { el: "stack", at: "bl", size: 0.18, inset: 0, opacity: 0.9 }],
  geoFolded: () => [{ el: "folded", at: "tl", size: 0.22, inset: 0 }, { el: "grid", at: "br", size: 0.13, inset: 0.04, opacity: 0.8 }],
  geoShard: () => [{ el: "shard", at: "tr", size: 0.26, inset: 0 }, { el: "shard", at: "bl", size: 0.2, inset: 0 }],
  geoChevron: () => [{ el: "chevron", at: { x: 0.9, y: 0.12 }, size: 0.14 }, { el: "dots", at: "bl", size: 0.22, inset: 0.04, opacity: 0.55 }],
  // Gradient blobs floating in two corners — party/social/youthful.
  blobs: () => [
    { el: "blob", at: "tr", size: 0.26, inset: 0.03, opacity: 0.9 },
    { el: "orb", at: "bl", size: 0.18, inset: 0.03, opacity: 0.85 },
  ],
  // Gold ribbon swooshes — luxury cards, gift certificates, glam.
  goldRibbon: () => [{ el: "goldRibbon", at: "tl", size: 0.36, inset: 0.02 }, { el: "goldRibbon", at: "br", size: 0.36, inset: 0.02 }],
  roseRibbon: () => [{ el: "roseRibbon", at: "tl", size: 0.36, inset: 0.02 }, { el: "roseRibbon", at: "br", size: 0.36, inset: 0.02 }],
  silverRibbon: () => [{ el: "silverRibbon", at: "tl", size: 0.36, inset: 0.02 }, { el: "silverRibbon", at: "br", size: 0.36, inset: 0.02 }],
  // Minimal dividers top + bottom — documents, menus, programs, quotes.
  dividers: () => [
    { el: "diamondLine", at: "topCenter", width: 0.32, offset: 0.015 },
    { el: "diamondLine", at: "bottomCenter", width: 0.32, offset: 0.015 },
  ],
  fiveDots: () => [{ el: "fiveDotLine", at: "bottomCenter", width: 0.3, offset: 0.02 }, { el: "decoOrnament", at: "tl", size: 0.14 }],
  // Deco fine-line corners + flourish — menus, programs.
  decoFrame: () => [...corners4("decoCorner", 0.12), { el: "flourishLine", at: "topCenter", width: 0.3, offset: 0.02 }],
  bevelFrame: () => [...corners4("bevelCorner", 0.11)],
  // Gold inlay corners + gold silk swoosh — certificates.
  certificate: () => [...corners4("goldInlayCorner", 0.12), { el: "goldSilk", at: "bottomCenter", width: 0.2, offset: 0.03 }],
};

// builtInKey -> { recipe, accent, dark?, light?, pages? }
// pages: which panels of a multi-page (greeting card) template to decorate.
const CARD_PAGES = ["front", "insideRight"];
export const TEMPLATE_DECOR = {
  // Hand-built set (builtinTemplates.js). The blank design stays blank.
  "instagram-post": { recipe: "blobs", accent: "#F59E0B" },
  "instagram-story": { recipe: "geoShard", accent: "#8B5CF6", dark: "#4C1D95", light: "#DDD6FE" },
  "facebook-post": { recipe: "waveBottom", accent: "#0284C7", dark: "#0C4A6E", light: "#BAE6FD" },
  flyer: { recipe: "dividers", accent: "#6B7280" },
  "business-card": { recipe: "geoStack", accent: "#8B5CF6", dark: "#4C1D95", light: "#DDD6FE" },
  "wedding-invitation": { recipe: "botanical", accent: "#A21CAF" },
  "presentation-slide": { recipe: "geoFolded", accent: "#8B5CF6", dark: "#2E1065", light: "#EDE9FE" },
  "letter-document": { recipe: "dividers", accent: "#9CA3AF" },

  // Starter pack (starterPackTemplates.js).
  "starter-pack-luxury-black-gold-wedding": { recipe: "decoCorners", accent: "#D4AF37" },
  "starter-pack-elegant-white-floral-wedding": { recipe: "botanical", accent: "#B88A8A" },
  "starter-pack-modern-minimal-wedding": { recipe: "dividers", accent: "#B8A58C" },
  "starter-pack-navy-silver-wedding": { recipe: "silverRibbon", accent: "#C8CCD3" },
  "starter-pack-emerald-luxury-wedding": { recipe: "decoCorners", accent: "#D9B65D" },
  "starter-pack-rose-gold-wedding": { recipe: "roseRibbon", accent: "#B76E79" },
  "starter-pack-rustic-wedding": { recipe: "botanicalSolid", accent: "#6E5A43" },
  "starter-pack-tropical-beach-wedding": { recipe: "waveBottom", accent: "#0F8B8D", dark: "#0B5E60", light: "#BFEDEA" },
  "starter-pack-burgundy-romance-wedding": { recipe: "scrolls", accent: "#E8C7B8" },
  "starter-pack-save-the-date-classic": { recipe: "goldClassic", accent: "#C5A46D" },
  "starter-pack-birthday-neon-party": { recipe: "blobs", accent: "#FF2DAA", dark: "#00E5FF", light: "#FFC2E8" },
  "starter-pack-birthday-kids-rainbow": { recipe: "waveBottom", accent: "#4D96FF", dark: "#FF6B6B", light: "#FFD93D" },
  "starter-pack-sweet-sixteen-glam": { recipe: "scrolls", accent: "#8C4A6D" },
  "starter-pack-graduation-bold": { recipe: "geoShard", accent: "#FBBF24", dark: "#B45309", light: "#FEF3C7" },
  "starter-pack-baby-shower-soft": { recipe: "softElegant", accent: "#6C7A89" },
  "starter-pack-bridal-shower-floral": { recipe: "botanical", accent: "#C98C8C" },
  "starter-pack-anniversary-elegant": { recipe: "decoCorners", accent: "#D1B26F" },
  "starter-pack-new-year-party": { recipe: "goldRibbon", accent: "#F5D76E" },
  "starter-pack-church-revival": { recipe: "crestBottom", accent: "#FDE68A", dark: "#1E3A8A", light: "#FEF9C3" },
  "starter-pack-haitian-culture-night": { recipe: "geoChevron", accent: "#C62828", dark: "#0D47A1", light: "#FFCDD2" },
  "starter-pack-modern-business-card": { recipe: "geoStack", accent: "#2563EB", dark: "#111827", light: "#BFDBFE" },
  "starter-pack-luxury-business-card": { recipe: "decoCorners", accent: "#D4AF37" },
  "starter-pack-real-estate-flyer": { recipe: "geoFolded", accent: "#22C55E", dark: "#0F172A", light: "#DCFCE7" },
  "starter-pack-grand-opening-flyer": { recipe: "geoShard", accent: "#C2410C", dark: "#111827", light: "#FED7AA" },
  "starter-pack-restaurant-menu": { recipe: "decoFrame", accent: "#B7791F" },
  "starter-pack-beauty-salon-price-list": { recipe: "botanical", accent: "#9D4E69" },
  "starter-pack-car-detailing-flyer": { recipe: "geoChevron", accent: "#38BDF8", dark: "#0369A1", light: "#E0F2FE" },
  "starter-pack-tax-service-flyer": { recipe: "geoFolded", accent: "#1D4ED8", dark: "#111827", light: "#DBEAFE" },
  "starter-pack-church-business-card": { recipe: "softElegant", accent: "#4C1D95" },
  "starter-pack-gift-certificate": { recipe: "certificate", accent: "#D4AF37" },
  "starter-pack-instagram-sale-post": { recipe: "blobs", accent: "#EA580C", dark: "#7C2D12", light: "#FED7AA" },
  "starter-pack-instagram-quote-post": { recipe: "dividers", accent: "#6B7280" },
  "starter-pack-instagram-product-launch": { recipe: "blobs", accent: "#0891B2", dark: "#164E63", light: "#CFFAFE" },
  "starter-pack-instagram-testimonial": { recipe: "softElegant", accent: "#7E22CE" },
  "starter-pack-instagram-food-promo": { recipe: "geoChevron", accent: "#F59E0B", dark: "#B91C1C", light: "#FEF3C7" },
  "starter-pack-story-flash-sale": { recipe: "geoShard", accent: "#F43F5E", dark: "#881337", light: "#FFE4E6" },
  "starter-pack-story-event-countdown": { recipe: "blobs", accent: "#A78BFA", dark: "#4C1D95", light: "#EDE9FE" },
  "starter-pack-youtube-tech-thumbnail": { recipe: "geoChevron", accent: "#22D3EE", dark: "#0E7490", light: "#CFFAFE" },
  "starter-pack-youtube-business-thumbnail": { recipe: "geoFolded", accent: "#FBBF24", dark: "#78350F", light: "#FEF3C7" },
  "starter-pack-facebook-business-cover": { recipe: "waveBottom", accent: "#1D4ED8", dark: "#0F172A", light: "#BFDBFE" },
  "starter-pack-children-book-cover": { recipe: "waveBottom", accent: "#5B8DEF", dark: "#FF8A65", light: "#FFE7A3" },
  "starter-pack-romance-book-cover": { recipe: "scrolls", accent: "#E6B8C5" },
  "starter-pack-business-ebook-cover": { recipe: "geoStack", accent: "#38BDF8", dark: "#0C4A6E", light: "#E0F2FE" },
  "starter-pack-prayer-journal-cover": { recipe: "softElegant", accent: "#6B21A8" },
  "starter-pack-recipe-book-cover": { recipe: "botanicalSolid", accent: "#92400E" },
  "starter-pack-achievement-certificate": { recipe: "certificate", accent: "#D4AF37" },
  "starter-pack-employee-award-certificate": { recipe: "bevelFrame", accent: "#0EA5E9" },
  "starter-pack-modern-resume-cover": { recipe: "geoFolded", accent: "#2563EB", dark: "#111827", light: "#DBEAFE" },
  "starter-pack-weekly-planner": { recipe: "fiveDots", accent: "#A78BFA" },
  "starter-pack-event-program": { recipe: "decoFrame", accent: "#C2410C" },

  // Greeting cards (print/greetingCardTemplates.js) — front + inside right.
  "greeting-card-birthday-confetti": { recipe: "waveBottom", accent: "#14B8A6", dark: "#F97316", light: "#FDE68A", pages: CARD_PAGES },
  "greeting-card-wedding-elegant": { recipe: "goldClassic", accent: "#B08D57", pages: CARD_PAGES },
  "greeting-card-anniversary-midnight": { recipe: "goldDeco", accent: "#E2B857", pages: CARD_PAGES },
  "greeting-card-thank-you-botanical": { recipe: "botanical", accent: "#4D7C5B", pages: CARD_PAGES },
  "greeting-card-congratulations-bold": { recipe: "geoShard", accent: "#F59E0B", pages: CARD_PAGES },
  "greeting-card-baby-clouds": { recipe: "softElegant", accent: "#7DA2C8", pages: CARD_PAGES },
  "greeting-card-graduation-classic": { recipe: "inlayFrame", accent: "#C9A227", pages: CARD_PAGES },
  "greeting-card-holiday-merry": { recipe: "botanicalSolid", accent: "#B91C1C", pages: CARD_PAGES },
  "greeting-card-love-heart": { recipe: "scrolls", accent: "#E11D48", pages: CARD_PAGES },
  "greeting-card-invitation-party": { recipe: "waveBottom", accent: "#8B5CF6", dark: "#B45309", light: "#FDE68A", pages: CARD_PAGES },
};

// Returns a copy of `data` (project-shaped: pages + items) with the
// recipe's elements added to the chosen pages. Unknown keys and templates
// already carrying decorations come back unchanged.
export function decorateTemplateData(builtInKey, data) {
  const config = TEMPLATE_DECOR[builtInKey];
  if (!config || !data?.pages?.length || !Array.isArray(data.items)) return data;
  if (data.items.some((it) => it.type === "element")) return data;
  const recipe = RECIPES[config.recipe];
  if (!recipe) return data;

  const targetPages = config.pages
    ? data.pages.filter((p) => config.pages.includes(p.printLayout?.panel))
    : [data.pages.find((p) => p.id === data.activePageId) || data.pages[0]];

  let items = [...data.items];
  let counter = 0;
  targetPages.forEach((page) => {
    const pageItems = items.filter((it) => it.pageId === page.id);
    const texts = textBoxes(pageItems);
    const obstacles = [...texts, ...smallObjectBoxes(pageItems, page)];
    const bands = solidBands(pageItems, page);
    const tones = { accent: config.accent, dark: config.dark, light: config.light };
    const background = /^#[0-9a-f]{6}$/i.test(page.background || "") ? page.background : "#FFFFFF";
    const contrastCandidates = [background, tones.dark || mix(tones.accent, "#000000", 0.6), tones.light || mix(tones.accent, "#FFFFFF", 0.8), "#FFFFFF", "#111111"];
    const usedCorners = new Set();
    const additions = [];

    recipe(tones).forEach((spec) => {
      const el = E[spec.el];
      if (!el) return;
      const mono = !!el.paints?.mono;
      // Single-color art that would vanish into the page background takes
      // the most legible of the template's own tones instead.
      let specTones = spec.tones || {};
      if (mono && contrast(specTones.accent || tones.accent, background) < 1.6) {
        specTones = { ...specTones, accent: contrastCandidates.slice(1).reduce((best, c) => (contrast(c, background) > contrast(best, background) ? c : best)) };
      }
      const colorMap = colorMapFor(el, { ...tones, ...specTones });
      const visibleColor = colorMap ? Object.values(colorMap)[el.paints?.tri || el.paints?.triGradient ? 1 : 0] : "#C9A227";

      // The requested spot first, then (for corners) the mirrored ones.
      const spots = CORNERS.includes(spec.at)
        ? [spec.at, ...[spec.at[0] + (spec.at[1] === "l" ? "r" : "l"), (spec.at[0] === "t" ? "b" : "t") + spec.at[1]]].filter((c) => !usedCorners.has(c))
        : [spec.at];
      let chosen = null;
      for (const at of spots) {
        const trySpec = { ...spec, at };
        const resolved = resolveBands(placeBox(trySpec, page), trySpec, bands, visibleColor, page, contrastCandidates, mono);
        const edgeWide = at === "top" || at === "bottom";
        const fitted = fitAroundText(resolved.box, edgeWide ? texts : obstacles, page);
        if (!fitted) continue;
        const candidate = { at, box: fitted, recolor: resolved.recolor, ratio: fitted.width / resolved.box.width };
        if (!chosen || candidate.ratio > chosen.ratio) chosen = candidate;
        if (candidate.ratio > 0.6) break;
      }
      if (!chosen) return;
      if (CORNERS.includes(chosen.at)) usedCorners.add(chosen.at);
      counter += 1;
      const finalTones = chosen.recolor ? { ...specTones, accent: chosen.recolor } : specTones;
      additions.push(makeElement(`builtin-decor-${builtInKey}-${counter}`, page.id, { ...spec, tones: finalTones }, chosen.box, tones));
    });
    if (!additions.length) return;
    // Above backgrounds/shapes, below this page's first text object.
    const firstTextIndex = items.findIndex((it) => it.pageId === page.id && it.type === "text");
    const insertAt = firstTextIndex >= 0 ? firstTextIndex : items.length;
    items = [...items.slice(0, insertAt), ...additions, ...items.slice(insertAt)];
  });

  return items.length === data.items.length ? data : { ...data, items };
}
