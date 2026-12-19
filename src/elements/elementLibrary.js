// Reusable design-element library (Elements panel → "Design elements").
//
// Collections are data, not code: public/elements/collections.json lists
// every collection folder, and each folder ships its own catalog.json (the
// schema Vaycona Business Essentials Vol. 1 introduced — id/name/category/
// svg/png/viewBox/colors/tags per asset). Adding a collection means dropping
// its folder under public/elements/ and adding one manifest line; the
// editor, search, category filters, canvas renderer and export all pick it
// up without code changes.
//
// The files are served from the app's own origin (web, Electron's
// localhost:39021 handler and Capacitor's bundled webDir alike), so they
// load into <canvas> with no CORS taint and keep working offline. A
// collection may instead point `path` at an absolute https:// base (e.g.
// a Firebase Storage folder with CORS enabled) — URLs are resolved per
// collection, never hard-coded.
//
// Nothing here loads image bytes: only the two small JSON files, and only
// when the library is first opened. Thumbnails are lazy <img> tags in the
// panel; the full SVG is fetched by elementSvg.js only once an element is
// actually placed/rendered.

export const ELEMENTS_BASE_URL = `${import.meta.env.BASE_URL || "/"}elements/`;
const MANIFEST_URL = `${ELEMENTS_BASE_URL}collections.json`;

// Permanent identifier stored on every placed element: survives catalog
// reordering, file renames inside a collection, and app updates.
export function elementKeyOf(collectionId, assetId) {
  return `${collectionId}/${assetId}`;
}

function titleCase(slug) {
  const words = String(slug || "").replace(/[-_]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : "Other";
}

// Only relative, non-traversing paths inside a collection folder (or an
// absolute http(s) base declared by the manifest itself) are accepted —
// a catalog can't point the editor at javascript:/data:/file: URLs or
// climb out of its own folder.
function isSafeRelativePath(path) {
  return typeof path === "string" && path.length > 0 && !/^[a-z][a-z0-9+.-]*:/i.test(path) && !path.startsWith("/") && !path.split(/[\\/]/).includes("..");
}

function resolveCollectionBase(path) {
  if (typeof path !== "string" || !path) return null;
  if (/^https?:\/\//i.test(path)) return path.endsWith("/") ? path : `${path}/`;
  if (!isSafeRelativePath(path)) return null;
  return `${ELEMENTS_BASE_URL}${path.endsWith("/") ? path : `${path}/`}`;
}

// What a placed element stores as `src`: the path relative to
// ELEMENTS_BASE_URL for bundled collections (so a changed deploy base
// never breaks saved designs), or the absolute URL for remote ones.
export function resolveElementSrc(src) {
  if (typeof src !== "string" || !src) return null;
  if (/^https?:\/\//i.test(src)) return src;
  if (!isSafeRelativePath(src)) return null;
  return `${ELEMENTS_BASE_URL}${src}`;
}

// Plain color words for search ("gold", "navy", "teal"…), derived from the
// catalog's listed colors so "gold corner" finds gold corners even when
// the tags never say "gold".
function colorWords(hexes) {
  const words = new Set();
  hexes.forEach((hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return;
    const n = parseInt(m[1], 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (max !== min) {
      if (max === r) h = ((g - b) / (max - min)) % 6;
      else if (max === g) h = (b - r) / (max - min) + 2;
      else h = (r - g) / (max - min) + 4;
      h = (h * 60 + 360) % 360;
    }
    if (s < 0.12) {
      words.add(l < 0.2 ? "black" : l > 0.88 ? "white" : "gray");
      if (l > 0.55 && l <= 0.88) words.add("silver");
      return;
    }
    if (l < 0.18) words.add(h > 190 && h < 260 ? "navy" : "dark");
    if (h < 15 || h >= 345) words.add("red");
    else if (h < 40) words.add(l > 0.6 ? "peach" : "orange").add("copper");
    else if (h < 55) words.add("gold").add("yellow");
    else if (h < 70) words.add("yellow");
    else if (h < 165) words.add("green");
    else if (h < 195) words.add("teal");
    else if (h < 250) words.add("blue");
    else if (h < 290) words.add("purple");
    else words.add("pink");
  });
  return [...words];
}

function normalizeEntry(asset, collection) {
  if (!asset || typeof asset !== "object" || !asset.id) return null;
  if (!isSafeRelativePath(asset.svg) && !isSafeRelativePath(asset.png)) return null;
  const viewBox = Array.isArray(asset.viewBox) && asset.viewBox.length === 4 ? asset.viewBox.map(Number) : null;
  const width = Number(asset.width) || viewBox?.[2] || Number(asset.pngWidth) || 100;
  const height = Number(asset.height) || viewBox?.[3] || Number(asset.pngHeight) || 100;
  const relBase = /^https?:\/\//i.test(collection.path) ? collection.base : `${collection.path.replace(/\/?$/, "/")}`;
  const svgSrc = isSafeRelativePath(asset.svg) ? `${relBase}${asset.svg}` : null;
  const pngSrc = isSafeRelativePath(asset.png) ? `${relBase}${asset.png}` : null;
  // Optional per-collection folder of small preview PNGs mirroring the
  // png/ paths (Business Essentials ships 192px copies in thumbs/) — the
  // full 768px PNGs decode to ~2.3MB each, far too much for a scrolling
  // grid on a phone.
  const thumbSrc = pngSrc && collection.thumbnails ? `${relBase}${collection.thumbnails}${asset.png}` : null;
  const category = String(asset.category || "other");
  const categoryKey = `${collection.id}:${category}`;
  const tags = Array.isArray(asset.tags) ? asset.tags.map(String) : [];
  return {
    key: elementKeyOf(collection.id, asset.id),
    id: String(asset.id),
    collectionId: collection.id,
    collectionName: collection.name,
    name: String(asset.name || asset.id),
    category,
    categoryKey,
    // One listing per element: the SVG is the canvas source whenever the
    // catalog has one (crisp at any size, recolorable); the PNG is only the
    // panel thumbnail (or the canvas fallback for a PNG-only asset).
    src: svgSrc || pngSrc,
    format: svgSrc ? "svg" : "png",
    thumbUrl: resolveElementSrc(thumbSrc || pngSrc || svgSrc),
    width,
    height,
    colors: Array.isArray(asset.colors) ? asset.colors : [],
    tags,
    searchText: [asset.name, asset.id, category.replace(/-/g, " "), collection.name, ...tags, ...colorWords(asset.colors || [])].join(" ").toLowerCase(),
  };
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal, cache: "default" });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
}

async function loadCollection(manifestEntry) {
  const base = resolveCollectionBase(manifestEntry.path);
  if (!base || !manifestEntry.id) return null;
  const catalogFile = isSafeRelativePath(manifestEntry.catalog) ? manifestEntry.catalog : "catalog.json";
  const catalog = await fetchJson(`${base}${catalogFile}`);
  const collection = {
    id: String(manifestEntry.id),
    name: String(manifestEntry.name || catalog.collection || manifestEntry.id),
    path: String(manifestEntry.path),
    base,
    thumbnails: isSafeRelativePath(manifestEntry.thumbnails) ? manifestEntry.thumbnails.replace(/\/?$/, "/") : null,
  };
  const entries = (catalog.assets || []).map((asset) => normalizeEntry(asset, collection)).filter(Boolean);

  // Category order: the manifest's explicit list first (curated order),
  // then any category the catalog uses that the manifest didn't name.
  const declared = Array.isArray(manifestEntry.categories) ? manifestEntry.categories : [];
  const seen = new Map();
  declared.forEach((cat) => {
    const id = typeof cat === "string" ? cat : cat?.id;
    if (id) seen.set(id, { id, label: (typeof cat === "object" && cat.label) || titleCase(id) });
  });
  entries.forEach((entry) => {
    if (!seen.has(entry.category)) seen.set(entry.category, { id: entry.category, label: titleCase(entry.category) });
  });
  const categories = [...seen.values()]
    .filter((cat) => entries.some((entry) => entry.category === cat.id))
    .map((cat) => ({ ...cat, key: `${collection.id}:${cat.id}`, collectionId: collection.id, count: entries.filter((e) => e.category === cat.id).length }));

  return { ...collection, entries, categories };
}

let libraryPromise = null;

// Loads (once per session) every collection in the manifest. One broken
// or unreachable collection never takes the others down with it.
export function loadElementLibrary() {
  if (libraryPromise) return libraryPromise;
  libraryPromise = (async () => {
    const manifest = await fetchJson(MANIFEST_URL);
    const results = await Promise.allSettled((manifest.collections || []).map(loadCollection));
    const collections = results.filter((r) => r.status === "fulfilled" && r.value).map((r) => r.value);
    results.forEach((r) => {
      if (r.status === "rejected") console.warn("[Elements] collection failed to load:", r.reason);
    });
    const entries = collections.flatMap((c) => c.entries);
    const byKey = new Map(entries.map((entry) => [entry.key, entry]));
    const categories = collections.flatMap((c) => c.categories);
    return { collections, entries, categories, byKey };
  })().catch((error) => {
    // Let a later open retry (e.g. the first attempt happened offline).
    libraryPromise = null;
    throw error;
  });
  return libraryPromise;
}

// Synchronous search over the preloaded entries. Every term must match
// (AND), so "gold corner" narrows rather than widens. Linear over
// precomputed lowercase strings — comfortably fast at tens of thousands.
export function searchElements(entries, { query = "", categoryKey = null } = {}) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    if (categoryKey && entry.categoryKey !== categoryKey) return false;
    return terms.every((term) => entry.searchText.includes(term));
  });
}
