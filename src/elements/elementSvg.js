// SVG pipeline for library design elements (type:"element"): fetch once,
// sanitize, discover editable paints, recolor, and turn into an image Konva
// can draw. Everything runs on parsed XML (DOMParser in XML mode never
// executes anything) and nothing is ever injected into the live DOM.
//
// Memory: the raw SVG text is tiny (≈1–12 KB) and cached for the session;
// decoded images are the expensive part, so they live in a small LRU keyed
// by (source, colors, raster size) — identical elements on a page share
// one decode, and the cap keeps iOS WebKit well inside its canvas budget.

import { sanitizeSvg } from "../svgSafety";
import { isMobileDevice } from "../canvasPixelBudget";
import { resolveElementSrc } from "./elementLibrary";

const SVG_NS = "http://www.w3.org/2000/svg";

// Anything outside plain vector drawing is dropped (on top of svgSafety's
// script/foreignObject/event-handler stripping): no <image>, <a>, <use>
// of external files, fonts, animation, or embedded HTML.
const ALLOWED_TAGS = new Set([
  "svg", "g", "defs", "title", "desc", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
  "lineargradient", "radialgradient", "stop", "clippath", "mask", "pattern", "symbol", "use", "style", "text", "tspan",
]);
const PAINT_ATTRS = ["fill", "stroke", "stop-color"];
const ROLE_BY_ATTR = { fill: "fill", stroke: "stroke", "stop-color": "gradient" };

const textCache = new Map(); // url -> Promise<string|null> (sanitized markup)

function sanitizeElementMarkup(raw) {
  const base = sanitizeSvg(raw);
  if (!base) return null;
  const doc = new DOMParser().parseFromString(base, "image/svg+xml");
  if (doc.querySelector("parsererror")) return null;
  doc.querySelectorAll("*").forEach((el) => {
    if (!ALLOWED_TAGS.has(el.localName.toLowerCase())) {
      el.remove();
      return;
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      // Only same-document references (#id) — never external files.
      if ((name === "href" || name === "xlink:href") && !attr.value.trim().startsWith("#")) el.removeAttribute(attr.name);
      else if (/url\(\s*['"]?(?!#)/i.test(attr.value)) el.removeAttribute(attr.name);
    }
    if (el.localName.toLowerCase() === "style") {
      el.textContent = (el.textContent || "").replace(/@import[^;]*;?/gi, "").replace(/url\(\s*['"]?(?!#)[^)]*\)/gi, "none");
    }
  });
  return new XMLSerializer().serializeToString(doc);
}

// Fetches + sanitizes an element's SVG once per session. Resolves to null
// (never throws) for a missing/unsafe file, so a renderer can show its
// placeholder instead of crashing.
export function loadElementSvgText(src) {
  const url = resolveElementSrc(src);
  if (!url) return Promise.resolve(null);
  if (textCache.has(url)) return textCache.get(url);
  const promise = fetch(url, { cache: "default" })
    .then((response) => (response.ok ? response.text() : null))
    .then((text) => (text ? sanitizeElementMarkup(text) : null))
    .catch(() => null)
    .then((markup) => {
      if (!markup) textCache.delete(url); // allow a retry later (e.g. offline)
      return markup;
    });
  textCache.set(url, promise);
  return promise;
}

let colorCtx = null;
// Canonical #RRGGBB for any CSS color the browser understands; null for
// none/transparent/currentColor/url(...) or anything unparseable.
export function normalizePaint(value) {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || /^(none|transparent|currentcolor|inherit)$/i.test(v) || /^url\(/i.test(v)) return null;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toUpperCase();
  if (typeof document === "undefined") return null;
  colorCtx = colorCtx || document.createElement("canvas").getContext("2d");
  colorCtx.fillStyle = "#010203";
  colorCtx.fillStyle = v;
  const out = colorCtx.fillStyle;
  if (out === "#010203" && v.toLowerCase() !== "#010203") return null;
  return /^#[0-9a-f]{6}$/i.test(out) ? out.toUpperCase() : null;
}

function readStyleProps(styleText) {
  const props = {};
  (styleText || "").split(";").forEach((decl) => {
    const idx = decl.indexOf(":");
    if (idx > 0) props[decl.slice(0, idx).trim().toLowerCase()] = decl.slice(idx + 1).trim();
  });
  return props;
}

function forEachPaint(doc, visit) {
  doc.querySelectorAll("*").forEach((el) => {
    PAINT_ATTRS.forEach((attr) => {
      if (el.hasAttribute(attr)) visit(el, attr, el.getAttribute(attr), "attr");
    });
    if (el.hasAttribute("style")) {
      const props = readStyleProps(el.getAttribute("style"));
      PAINT_ATTRS.forEach((attr) => {
        if (props[attr] !== undefined) visit(el, attr, props[attr], "style");
      });
    }
  });
}

export function paintKey(role, color) {
  return `${role}:${color}`;
}

function parseLength(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Editable paints, grouped by role (flat fills, strokes, gradient stops)
// in first-seen order, plus the artwork's intrinsic box. A color used as
// both a fill and a stroke is listed under each role, and each is
// recolored independently.
export function analyzeElementSvg(markup) {
  if (!markup) return null;
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.localName !== "svg") return null;
  const paints = [];
  const seen = new Set();
  forEachPaint(doc, (_el, attr, value) => {
    const color = normalizePaint(value);
    if (!color) return;
    const role = ROLE_BY_ATTR[attr];
    const key = paintKey(role, color);
    if (seen.has(key)) return;
    seen.add(key);
    paints.push({ key, role, color });
  });
  const vb = (root.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
  const hasViewBox = vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0;
  const width = parseLength(root.getAttribute("width")) || (hasViewBox ? vb[2] : 100);
  const height = parseLength(root.getAttribute("height")) || (hasViewBox ? vb[3] : 100);
  return { paints, width, height };
}

// Produces the final SVG text for one rendering: colors swapped per
// `colorMap` ({ "fill:#AABBCC": "#112233", ... }), the root sized to the
// requested raster box and allowed to stretch with it (the item's own box
// is the source of truth for aspect ratio — it starts at the original
// ratio, and only an explicit non-proportional resize changes it). `idPrefix`
// namespaces gradient/clip ids for inlining several elements into one
// document (SVG export).
export function buildElementSvg(markup, { colorMap = null, width, height, idPrefix = null } = {}) {
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.localName !== "svg") return null;

  if (!root.getAttribute("viewBox")) {
    const w = parseLength(root.getAttribute("width")) || 100;
    const h = parseLength(root.getAttribute("height")) || 100;
    root.setAttribute("viewBox", `0 0 ${w} ${h}`);
  }
  if (width && height) {
    root.setAttribute("width", String(width));
    root.setAttribute("height", String(height));
    root.setAttribute("preserveAspectRatio", "none");
  }
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns", SVG_NS);

  if (colorMap && Object.keys(colorMap).length) {
    forEachPaint(doc, (el, attr, value, where) => {
      const color = normalizePaint(value);
      if (!color) return;
      const next = normalizePaint(colorMap[paintKey(ROLE_BY_ATTR[attr], color)]);
      if (!next || next === color) return;
      if (where === "attr") {
        el.setAttribute(attr, next);
      } else {
        const props = readStyleProps(el.getAttribute("style"));
        props[attr] = next;
        el.setAttribute("style", Object.entries(props).map(([k, v]) => `${k}:${v}`).join(";"));
      }
    });
  }

  if (idPrefix) {
    const ids = new Map();
    doc.querySelectorAll("[id]").forEach((el) => {
      const next = `${idPrefix}-${el.getAttribute("id")}`;
      ids.set(el.getAttribute("id"), next);
      el.setAttribute("id", next);
    });
    if (ids.size) {
      const rewrite = (text) => text.replace(/url\(\s*#([^)\s]+)\s*\)/g, (m, id) => (ids.has(id) ? `url(#${ids.get(id)})` : m));
      doc.querySelectorAll("*").forEach((el) => {
        for (const attr of Array.from(el.attributes)) {
          if (attr.value.includes("url(#")) el.setAttribute(attr.name, rewrite(attr.value));
          if ((attr.name === "href" || attr.name === "xlink:href") && attr.value.startsWith("#") && ids.has(attr.value.slice(1))) {
            el.setAttribute(attr.name, `#${ids.get(attr.value.slice(1))}`);
          }
        }
      });
    }
  }
  return new XMLSerializer().serializeToString(doc);
}

export function svgMarkupToDataUrl(markup) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

// --- Raster sizing -------------------------------------------------------

// Raster sizes snap to a few buckets so resizing an element only
// re-decodes when it crosses a bucket, never on every drag frame. Phones/
// tablets get a lower ceiling (decoded SVGs count against WebKit's canvas
// memory); desktops render sharp enough for 3–4× exports.
const BUCKETS = [128, 256, 512, 768, 1024, 1536, 2048, 3072, 4096];

export function elementRasterSize(boxWidth, boxHeight, { pixelScale = 1 } = {}) {
  const w = Math.max(1, boxWidth || 1);
  const h = Math.max(1, boxHeight || 1);
  const mobile = isMobileDevice();
  const cap = mobile ? 1536 : 4096;
  const oversample = mobile ? 2 : 3;
  const wanted = Math.max(w, h) * Math.max(oversample, pixelScale);
  const longSide = BUCKETS.find((b) => b >= wanted) || BUCKETS[BUCKETS.length - 1];
  const side = Math.min(cap, longSide);
  const ratio = w / h;
  return ratio >= 1
    ? { width: side, height: Math.max(1, Math.round(side / ratio)) }
    : { width: Math.max(1, Math.round(side * ratio)), height: side };
}

// --- Decoded image LRU ---------------------------------------------------

const IMAGE_CACHE_LIMIT = typeof window !== "undefined" && isMobileDevice() ? 24 : 96;
const imageCache = new Map(); // key -> Promise<HTMLImageElement|null>

function touch(key, value) {
  imageCache.delete(key);
  imageCache.set(key, value);
  while (imageCache.size > IMAGE_CACHE_LIMIT) {
    const oldest = imageCache.keys().next().value;
    imageCache.delete(oldest);
  }
}

function stableColorKey(colorMap) {
  if (!colorMap) return "";
  return Object.keys(colorMap)
    .sort()
    .map((k) => `${k}=${colorMap[k]}`)
    .join(",");
}

function decodeImage(url) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// Resolves an element (its stored src + colors) to a drawable image at the
// given raster size. SVG sources become a same-origin data: URL (never
// taints the export canvas); PNG-only sources load as plain images from
// the same origin.
export function getElementImage(src, { colorMap = null, width, height } = {}) {
  const url = resolveElementSrc(src);
  if (!url) return Promise.resolve(null);
  const isSvg = /\.svg(\?|#|$)/i.test(url);
  const key = isSvg ? `${url}|${stableColorKey(colorMap)}|${width}x${height}` : url;
  if (imageCache.has(key)) {
    const cached = imageCache.get(key);
    touch(key, cached);
    return cached;
  }
  const promise = (isSvg
    ? loadElementSvgText(src).then((markup) => {
        if (!markup) return null;
        const svg = buildElementSvg(markup, { colorMap, width, height });
        return svg ? decodeImage(svgMarkupToDataUrl(svg)) : null;
      })
    : decodeImage(url)
  ).then((img) => {
    if (!img) imageCache.delete(key);
    return img;
  });
  touch(key, promise);
  return promise;
}
