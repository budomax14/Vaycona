// Centralized local template + reusable-content service (Phase 8). One
// IndexedDB store holds three related "kinds" of reusable content —
// `project` (a full multi-page template), `page` (one reusable page), and
// `section` (a reusable object selection) — since they share almost all
// of the same metadata/retrieval/favorite/usage machinery and the spec
// explicitly asks not to build several conflicting systems. UI components
// never touch IndexedDB directly; everything goes through this module.
//
// Mirrors recoveryService.js/versionHistoryService.js's open/withStore/
// checksum conventions on purpose.

import { checksumOf } from "./autosaveService";
import { PROJECT_SCHEMA_VERSION } from "./constants";
import { BUILT_IN_TEMPLATES } from "./builtinTemplates";
import { validateProject } from "./projectValidator";
import { publishTemplateToCloud, removeTemplateFromCloud } from "./firestoreTemplates";
import { getAssetBlob, getAssetMeta } from "./assetStore";
import { deleteTemplateAssets, uploadTemplateAsset } from "./templateAssetStorage";
import { scoped } from "./storageScope";

// Published "project" templates additionally mirror to Firestore (see
// firestoreTemplates.js) so every user's browser sees admin changes live —
// personal reusable content (page/section kinds, drafts) never does. This
// now includes built-ins: they're seeded fresh into every browser's own
// local IndexedDB independently (seedBuiltInTemplatesOnce, stable
// `builtin-${builtInKey}` id), so an admin's reorder/unpublish/delete of
// one only reaches other users by also mirroring to Firestore, the same
// as any other admin-published template.
function isCloudSynced(template) {
  return template?.kind === "project";
}

// Uploads any locally-stored image a cloud-synced, published template
// references but hasn't uploaded to Storage yet (keyed by assetId, so a
// re-save only uploads what's new), and returns the merged
// `{ assetId: downloadURL }` map to store on the record. Per-asset
// best-effort: one failed upload must not block saving/publishing the rest
// of the template — useTemplate() in App.jsx simply can't prefetch that one
// asset later, same as if it had never been uploaded.
async function syncTemplateAssetsToCloud(template) {
  const assetUrls = { ...(template.assetUrls || {}) };
  for (const assetId of template.assetIds || []) {
    if (assetUrls[assetId]) continue;
    try {
      const [blob, meta] = await Promise.all([getAssetBlob(assetId), getAssetMeta(assetId)]);
      if (!blob) continue;
      // eslint-disable-next-line no-await-in-loop
      assetUrls[assetId] = await uploadTemplateAsset(template.id, assetId, blob, meta?.mimeType);
    } catch {
      // best-effort — see comment above
    }
  }
  return assetUrls;
}

const TEMPLATE_DB_NAME = scoped("personal-canva-templates-v1");
const TEMPLATE_STORE = "templates";
export const TEMPLATE_FORMAT_VERSION = 1;
export const BUILT_IN_SEED_VERSION = 5; // v3: migrates built-in ids to the stable `builtin-${builtInKey}` form (see seedBuiltInTemplatesOnce); v4: adds the Greeting Cards set; v5: refreshes built-ins with Business Essentials design elements (templateDecor.js)
const SEED_FLAG_KEY = scoped("personal-canva-templates-seed-v1");
const RECENT_TEMPLATES_KEY = scoped("personal-canva-recent-templates-v1");
export const MAX_RECENT_TEMPLATES = 15;
export const MAX_TEMPLATE_NAME_LENGTH = 80;
export const MAX_TEMPLATE_DESCRIPTION_LENGTH = 500;

// Stable internal category values + labels (spec §7) — the one place
// category filtering options come from, so the browser UI never
// hardcodes its own list.
export const TEMPLATE_CATEGORIES = [
  { key: "social", label: "Social media" },
  { key: "invitations", label: "Invitations" },
  { key: "greeting-cards", label: "Greeting cards" },
  { key: "business", label: "Business" },
  { key: "marketing", label: "Marketing" },
  { key: "print", label: "Print" },
  { key: "education", label: "Education" },
  { key: "personal", label: "Personal" },
  { key: "events", label: "Events" },
  { key: "books", label: "Books" },
  { key: "video", label: "Video thumbnails" },
  { key: "documents", label: "Documents" },
];

let dbPromise = null;
function openTemplateDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(TEMPLATE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TEMPLATE_STORE)) {
        const store = db.createObjectStore(TEMPLATE_STORE, { keyPath: "id" });
        store.createIndex("by_kind", "kind", { unique: false });
        store.createIndex("by_updatedAt", "updatedAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function withStore(mode, fn) {
  return openTemplateDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(TEMPLATE_STORE, mode);
        const store = tx.objectStore(TEMPLATE_STORE);
        const result = fn(store);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function withChecksum(record) {
  return { ...record, checksum: checksumOf(JSON.stringify(record)) };
}

export function isTemplateShapeValid(template) {
  if (!template || typeof template !== "object") return false;
  if (template.templateFormatVersion !== TEMPLATE_FORMAT_VERSION) return false;
  if (!template.data) return false;
  const { checksum, ...rest } = template;
  if (!checksum || checksumOf(JSON.stringify(rest)) !== checksum) return false;
  return true;
}

// A tiny, trimmed-down preview (first page + up to 15 items, only the
// fields TemplateMiniPreview.jsx actually reads) stored as a SIBLING of
// `data`, not nested inside it — so it survives listTemplateSummaries()'s
// `{ data, checksum, ...meta }` strip and the browser grid can show a real
// (not fake) preview without ever loading the full payload (spec §3/§15).
const PREVIEW_ITEM_FIELDS = [
  "id",
  "pageId",
  "type",
  "x",
  "y",
  "width",
  "height",
  "rotation",
  "opacity",
  "hidden",
  "fill",
  "text",
  "fontSize",
  "fontWeight",
  "align",
  "shapeKind",
  "cornerRadius",
  // Library design elements (type:"element") — enough for
  // TemplateMiniPreview to draw the recolored/flipped artwork.
  "src",
  "colorMap",
  "flipX",
  "flipY",
];

// `data` shape differs by kind: "project" has `pages`/`items`, "page" has
// a single `page`/`items`, "section" has only `items`/`bounds` (no page at
// all — a synthetic one is derived from bounds purely for the preview's
// aspect ratio/background).
function buildPreviewSnapshot(data) {
  if (!data) return null;
  // "project" data is the only shape where multiple pages' items are ever
  // mixed in one array, so it's the only case worth filtering by pageId —
  // "page" and "section" data already contain exactly their own items.
  const isMultiPage = Array.isArray(data.pages);
  const page = data.pages?.[0] || data.page || (data.bounds ? { id: "section", width: data.bounds.width, height: data.bounds.height, background: "#ffffff" } : null);
  if (!page) return null;
  const items = (data.items || [])
    .filter((it) => !isMultiPage || it.pageId === page.id)
    // First 15 objects, plus every design element (cheap, and the card
    // overlay needs them even when they sit later in the stack).
    .filter((it, index) => index < 15 || it.type === "element")
    // pageId is force-set to the (possibly synthetic, for a section)
    // preview page's own id — TemplateMiniPreview.jsx filters items by
    // `it.pageId === page.id`, and a section's items still carry their
    // ORIGINAL real page's id, which would otherwise fail that filter.
    .map((it) => ({ ...PREVIEW_ITEM_FIELDS.reduce((acc, key) => ((acc[key] = it[key]), acc), {}), pageId: page.id }));
  return { page: { id: page.id, width: page.width, height: page.height, background: page.background || "#ffffff" }, items };
}

function normalizeTags(tags) {
  const seen = new Set();
  const out = [];
  (tags || []).forEach((tag) => {
    const clean = (tag || "").trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  });
  return out;
}

// --- create / update ---

// `status`/`createdBy` (Template Management Admin) — every existing caller
// (handleSaveAsTemplate, the reusable-page/section flows) keeps getting an
// instantly-usable "published" template by default, exactly like before
// this feature existed; only the admin dashboard's create flow ever passes
// status:"draft".
export async function createTemplate({
  kind, // "project" | "page" | "section"
  name,
  description,
  category,
  tags,
  data,
  assetIds,
  pageCount = 1,
  objectCount = 0,
  groupCount = 0,
  pageWidth,
  pageHeight,
  thumbnail = null,
  createdFromProjectId = null,
  builtIn = false,
  protectedFlag = false,
  status = "published",
  createdBy = "user",
  tier = "free",
}) {
  const now = Date.now();
  const template = withChecksum({
    id: crypto.randomUUID(),
    kind,
    templateFormatVersion: TEMPLATE_FORMAT_VERSION,
    schemaVersion: PROJECT_SCHEMA_VERSION,
    name: (name || "").trim().slice(0, MAX_TEMPLATE_NAME_LENGTH) || "Untitled",
    description: (description || "").trim().slice(0, MAX_TEMPLATE_DESCRIPTION_LENGTH) || null,
    category: category || "personal",
    tags: normalizeTags(tags),
    createdAt: now,
    updatedAt: now,
    createdFromProjectId,
    pageCount,
    objectCount,
    groupCount,
    assetCount: (assetIds || []).length,
    pageWidth: pageWidth ?? null,
    pageHeight: pageHeight ?? null,
    thumbnail,
    previewSnapshot: buildPreviewSnapshot(data),
    data,
    assetIds: assetIds || [],
    favorite: false,
    usageCount: 0,
    lastUsedAt: null,
    builtIn,
    protected: protectedFlag,
    validationStatus: "ok",
    status,
    publishedAt: status === "published" ? now : null,
    createdBy,
    tier,
    // Gallery/admin-grid display order (project kind only — see
    // reorderTemplates below). New templates default to "append to the
    // end": `Date.now()` is far larger than any built-in's small
    // index-based sortOrder (seedBuiltInTemplatesOnce) or any already
    // manually-reordered template's sequential value, so a fresh template
    // lands last until an admin drags it somewhere else.
    sortOrder: now,
  });
  await withStore("readwrite", (store) => store.put(template));
  return template;
}

// Metadata-only-ish update (name/description/category/tags/favorite) — spec
// §27/§49: never rewrites the full payload or touches the checksum's
// covered content beyond these fields, and never regenerates the
// thumbnail just because of this.
export async function updateTemplateMetadata(id, patch) {
  const existing = await getTemplateById(id);
  if (!existing || existing.builtIn) return null;
  const next = withChecksum({
    ...existing,
    checksum: undefined,
    name: patch.name !== undefined ? (patch.name || "").trim().slice(0, MAX_TEMPLATE_NAME_LENGTH) || existing.name : existing.name,
    description: patch.description !== undefined ? (patch.description || "").trim().slice(0, MAX_TEMPLATE_DESCRIPTION_LENGTH) || null : existing.description,
    category: patch.category ?? existing.category,
    tags: patch.tags !== undefined ? normalizeTags(patch.tags) : existing.tags,
    updatedAt: Date.now(),
  });
  await withStore("readwrite", (store) => store.put(next));
  return next;
}

// Admin "Template settings" dialog (AdminTemplateFormDialog, edit mode) —
// like updateTemplateMetadata above, but also covers the two fields that
// dialog additionally exposes: background color (folded into the page
// inside `data`, the one place background already lives — see
// builtinTemplates.js's `page()`helper) and a manually-uploaded thumbnail.
// Status is deliberately NOT handled here — publishing has its own
// validation (see publishTemplate/unpublishTemplate below) and must not be
// silently grantable through a generic metadata patch.
export async function updateTemplateSettings(id, { name, description, category, tags, background, thumbnail, tier }) {
  const existing = await getTemplateById(id);
  if (!existing) return null;
  const data =
    background !== undefined && existing.data?.pages?.length
      ? { ...existing.data, pages: existing.data.pages.map((page, i) => (i === 0 ? { ...page, background } : page)) }
      : existing.data;
  let next = withChecksum({
    ...existing,
    checksum: undefined,
    name: name !== undefined ? (name || "").trim().slice(0, MAX_TEMPLATE_NAME_LENGTH) || existing.name : existing.name,
    description: description !== undefined ? (description || "").trim().slice(0, MAX_TEMPLATE_DESCRIPTION_LENGTH) || null : existing.description,
    category: category ?? existing.category,
    tags: tags !== undefined ? normalizeTags(tags) : existing.tags,
    tier: tier ?? existing.tier ?? "free",
    data,
    previewSnapshot: data !== existing.data ? buildPreviewSnapshot(data) : existing.previewSnapshot,
    thumbnail: thumbnail !== undefined ? thumbnail : existing.thumbnail,
    updatedAt: Date.now(),
  });
  if (isCloudSynced(next) && next.status === "published") {
    next = withChecksum({ ...next, checksum: undefined, assetUrls: await syncTemplateAssetsToCloud(next) });
  }
  await withStore("readwrite", (store) => store.put(next));
  if (isCloudSynced(next) && next.status === "published") await publishTemplateToCloud(next);
  return next;
}

export async function setTemplateFavorite(id, favorite) {
  const existing = await getTemplateById(id);
  if (!existing) return null;
  const next = withChecksum({ ...existing, checksum: undefined, favorite: !!favorite });
  await withStore("readwrite", (store) => store.put(next));
  return next;
}

// Full payload replacement for an existing user template (spec §25) —
// keeps the same id/created metadata, bumps updatedAt, regenerates the
// checksum. Caller is responsible for creating a backup beforehand if it
// wants one (App.jsx does, via a plain getTemplateById snapshot kept in a
// ref until this resolves).
export async function updateTemplatePayload(id, { data, assetIds, pageCount, objectCount, groupCount, thumbnail, pageWidth, pageHeight }) {
  const existing = await getTemplateById(id);
  if (!existing) return null;
  let next = withChecksum({
    ...existing,
    checksum: undefined,
    data,
    previewSnapshot: buildPreviewSnapshot(data),
    assetIds: assetIds || [],
    assetCount: (assetIds || []).length,
    pageCount: pageCount ?? existing.pageCount,
    objectCount: objectCount ?? existing.objectCount,
    groupCount: groupCount ?? existing.groupCount,
    thumbnail: thumbnail ?? existing.thumbnail,
    pageWidth: pageWidth ?? data?.pages?.[0]?.width ?? existing.pageWidth,
    pageHeight: pageHeight ?? data?.pages?.[0]?.height ?? existing.pageHeight,
    updatedAt: Date.now(),
  });
  // Any image the admin uploaded/replaced while editing this template needs
  // to reach Storage before other browsers can render it — see
  // syncTemplateAssetsToCloud's own comment for why this is best-effort.
  if (isCloudSynced(next) && next.status === "published") {
    next = withChecksum({ ...next, checksum: undefined, assetUrls: await syncTemplateAssetsToCloud(next) });
  }
  await withStore("readwrite", (store) => store.put(next));
  if (isCloudSynced(next) && next.status === "published") await publishTemplateToCloud(next);
  return next;
}

// --- publish workflow (Template Management Admin) ---

// Mirrors handleSaveAsTemplate's own validation in App.jsx: a template
// can't go live with no name, no content, or no thumbnail. Returns a
// human-readable reason so the UI can show *why* Publish is blocked rather
// than failing silently.
export function templatePublishBlockedReason(template) {
  if (!template?.name?.trim()) return "Give this template a name before publishing.";
  const report = validateProject(template.data);
  if (report.status === "fatal" || !(template.data?.items?.length > 0)) {
    return "This template's canvas is empty or invalid. Add content before publishing.";
  }
  if (!template.thumbnail) {
    return "A thumbnail couldn't be generated. Add content to the canvas or upload a cover image.";
  }
  return null;
}

// Publishing makes a template immediately visible in the end-user gallery
// (App.jsx's refreshTemplateLists() filters to status:"published" on every
// open, so there's no separate cache to invalidate). Unpublishing hides it
// from the gallery without deleting it — anyone who already used it keeps
// their own independent copy regardless (see idRemap.js's
// cloneWorkspaceDataWithNewIds, used by useTemplate()).
export async function publishTemplate(id) {
  const existing = await getTemplateById(id);
  if (!existing) return { ok: false, error: "Template not found." };
  const reason = templatePublishBlockedReason(existing);
  if (reason) return { ok: false, error: reason };
  let next = withChecksum({ ...existing, checksum: undefined, status: "published", publishedAt: Date.now() });
  if (isCloudSynced(next)) {
    next = withChecksum({ ...next, checksum: undefined, assetUrls: await syncTemplateAssetsToCloud(next) });
  }
  await withStore("readwrite", (store) => store.put(next));
  if (isCloudSynced(next)) await publishTemplateToCloud(next);
  return { ok: true, template: next };
}

export async function unpublishTemplate(id) {
  const existing = await getTemplateById(id);
  if (!existing) return null;
  // Clear assetUrls along with the Storage objects they point to — leaving
  // stale entries would make a later republish's syncTemplateAssetsToCloud
  // skip re-uploading images it thinks are already there.
  const next = withChecksum({ ...existing, checksum: undefined, status: "draft", publishedAt: null, assetUrls: {} });
  await withStore("readwrite", (store) => store.put(next));
  try {
    if (existing.builtIn) {
      // A built-in is re-seeded fresh (status:"published") into every OTHER
      // browser's own local IndexedDB independently — removing the
      // Firestore doc (as below) would leave nothing to override that
      // local fallback with, so it'd stay visible everywhere else. A
      // published "draft" tombstone under its own stable id is what
      // templateSummaries' cloud-wins-for-built-ins merge rule (App.jsx)
      // picks up to actually hide it.
      await publishTemplateToCloud(next);
    } else if (isCloudSynced(next)) {
      await removeTemplateFromCloud(id);
      await deleteTemplateAssets(id, existing.assetIds);
    }
  } catch {
    // Best-effort — local unpublish already succeeded above; a failed
    // cloud mirror (e.g. a non-admin session, offline) shouldn't surface
    // as a broken action for whoever clicked it.
  }
  return next;
}

// --- read ---

// Metadata-only listing (no `data` payload) — spec §3/§11/§52.
export async function listTemplateSummaries(kind) {
  const all = await withStore("readonly", (store) => {
    if (kind) {
      const index = store.index("by_kind");
      return requestToPromise(index.getAll(kind));
    }
    return requestToPromise(store.getAll());
  });
  const resolved = await all;
  return resolved
    .map(({ data, checksum, ...meta }) => meta)
    .sort((a, b) => {
      // Admin-controlled display order (reorderTemplates below) only
      // applies to "project" templates — reusable pages/sections have no
      // such concept and keep the original recency sort.
      if (a.kind === "project" && b.kind === "project") {
        const aOrder = typeof a.sortOrder === "number" ? a.sortOrder : Number.MAX_SAFE_INTEGER;
        const bOrder = typeof b.sortOrder === "number" ? b.sortOrder : Number.MAX_SAFE_INTEGER;
        if (aOrder !== bOrder) return aOrder - bOrder;
      }
      return b.updatedAt - a.updatedAt;
    });
}

export async function getTemplateById(id) {
  if (!id) return null;
  const record = await withStore("readonly", (store) => requestToPromise(store.get(id)));
  return (await record) || null;
}

export async function deleteTemplate(id) {
  const existing = await getTemplateById(id);
  if (!existing) return false;
  await withStore("readwrite", (store) => store.delete(id));
  await removeFromRecent(id);
  try {
    if (existing.builtIn) {
      // See unpublishTemplate's own comment — a built-in needs an explicit
      // cloud tombstone, not a Firestore doc removal, to actually disappear
      // from OTHER browsers (each has its own independently re-seeded local
      // copy to otherwise fall back to).
      await publishTemplateToCloud(withChecksum({ ...existing, checksum: undefined, status: "draft", publishedAt: null }));
    } else if (isCloudSynced(existing) && (existing.status || "published") === "published") {
      await removeTemplateFromCloud(id);
      await deleteTemplateAssets(id, existing.assetIds);
    }
  } catch {
    // Best-effort — this browser's own copy is already gone (the point of
    // "delete" for whoever clicked it); a failed cloud mirror (e.g. a
    // non-admin deleting their own personal template, which Firestore's
    // rules never let write to publishedTemplates in the first place)
    // shouldn't surface as a broken delete action.
  }
  return true;
}

export async function duplicateTemplate(id) {
  const existing = await getTemplateById(id);
  if (!existing) return null;
  const now = Date.now();
  const duplicate = withChecksum({
    ...existing,
    checksum: undefined,
    id: crypto.randomUUID(),
    name: `${existing.name} copy`,
    builtIn: false,
    protected: false,
    favorite: false,
    usageCount: 0,
    lastUsedAt: null,
    createdAt: now,
    updatedAt: now,
  });
  await withStore("readwrite", (store) => store.put(duplicate));
  return duplicate;
}

// --- manual display order (Template Management Admin) ---

// Rewrites every listed template's `sortOrder` to match `orderedIds`'
// position, spaced out (not 0/1/2/…) purely so a future "insert between
// two neighbors" feature could compute a midpoint without a full rewrite —
// nothing here relies on that yet. `orderedIds` must be every "project"
// template currently visible in the admin grid (AdminDashboard.jsx only
// allows dragging when no filters are active, so "visible" really does
// mean "all") — a partial list would silently leave the rest wherever
// their old sortOrder put them, interleaved unpredictably with the ones
// just rewritten.
export async function reorderTemplates(orderedIds) {
  const results = [];
  for (const [index, id] of orderedIds.entries()) {
    const existing = await getTemplateById(id);
    if (!existing) continue;
    const next = withChecksum({ ...existing, checksum: undefined, sortOrder: index * 1000 });
    // eslint-disable-next-line no-await-in-loop
    await withStore("readwrite", (store) => store.put(next));
    if (isCloudSynced(next) && next.status === "published") {
      try {
        // eslint-disable-next-line no-await-in-loop
        await publishTemplateToCloud(next);
      } catch {
        // Best-effort per template — one failed mirror write shouldn't
        // abort reordering the rest of the drag.
      }
    }
    results.push(next);
  }
  return results;
}

// --- usage tracking (spec §30/§50 — only after a successful use) ---

export async function recordTemplateUsed(id) {
  const existing = await getTemplateById(id);
  if (!existing) return;
  const next = withChecksum({
    ...existing,
    checksum: undefined,
    usageCount: (existing.usageCount || 0) + 1,
    lastUsedAt: Date.now(),
  });
  await withStore("readwrite", (store) => store.put(next));

  try {
    const raw = localStorage.getItem(RECENT_TEMPLATES_KEY);
    const recent = raw ? JSON.parse(raw) : [];
    const filtered = recent.filter((entry) => entry.id !== id);
    filtered.unshift({ id, lastUsedAt: next.lastUsedAt });
    localStorage.setItem(RECENT_TEMPLATES_KEY, JSON.stringify(filtered.slice(0, MAX_RECENT_TEMPLATES)));
  } catch {
    // Recent-list tracking is a convenience, not required for correctness.
  }
}

export function listRecentTemplateIds() {
  try {
    const raw = localStorage.getItem(RECENT_TEMPLATES_KEY);
    return raw ? JSON.parse(raw).map((entry) => entry.id) : [];
  } catch {
    return [];
  }
}

async function removeFromRecent(id) {
  try {
    const raw = localStorage.getItem(RECENT_TEMPLATES_KEY);
    if (!raw) return;
    const recent = JSON.parse(raw).filter((entry) => entry.id !== id);
    localStorage.setItem(RECENT_TEMPLATES_KEY, JSON.stringify(recent));
  } catch {
    // best-effort
  }
}

// --- built-in seeding (spec §42 — never reseeds duplicates) ---

// Module-level guard against a double-invoked caller (React 18 StrictMode
// runs mount effects twice in dev) racing the same read-then-write check
// and each independently deciding "not seeded yet" before either has
// finished — without this, both would insert the full built-in set.
let seedingPromise = null;

export function ensureBuiltInTemplatesSeeded() {
  if (!seedingPromise) seedingPromise = seedBuiltInTemplatesOnce();
  return seedingPromise;
}

async function seedBuiltInTemplatesOnce() {
  const seededVersion = Number(localStorage.getItem(SEED_FLAG_KEY) || 0);
  if (seededVersion >= BUILT_IN_SEED_VERSION) return;

  const existingBuiltIns = await listTemplateSummaries("project");
  const existingByKey = new Map(existingBuiltIns.filter((t) => t.builtIn).map((t) => [t.builtInKey, t]));

  // v3 migration: a built-in seeded before ids were stable has a random
  // crypto.randomUUID() id — move it to `builtin-${builtInKey}` (delete +
  // reinsert, since `id` is the IndexedDB keyPath) so it lines up with
  // every other browser's copy of the same built-in and an admin's
  // Firestore-mirrored override can find it. Carries over anything
  // browser-local about the record (favorite, usageCount, an already
  // manually-set sortOrder, …) instead of resetting it.
  for (const [key, summary] of existingByKey) {
    const stableId = `builtin-${key}`;
    if (summary.id === stableId) continue;
    const full = await getTemplateById(summary.id);
    if (!full) continue;
    const migrated = withChecksum({ ...full, checksum: undefined, id: stableId });
    // eslint-disable-next-line no-await-in-loop
    await withStore("readwrite", (store) => store.delete(summary.id));
    // eslint-disable-next-line no-await-in-loop
    await withStore("readwrite", (store) => store.put(migrated));
    existingByKey.set(key, migrated);
  }

  // v5 refresh: a built-in seeded before its design elements existed gets
  // the redesigned content (data + preview), keeping everything
  // browser-local about the record (id, favorite, usage, sortOrder, …).
  // Built-ins are protected (never user-edited), so there's no local
  // customization to lose; an admin's Firestore override still wins on
  // merge exactly as before.
  const seedsByKey = new Map(BUILT_IN_TEMPLATES.map((seed) => [seed.builtInKey, seed]));
  for (const [key, summary] of existingByKey) {
    const seed = seedsByKey.get(key);
    if (!seed || !seed.data.items.some((it) => it.type === "element")) continue;
    // eslint-disable-next-line no-await-in-loop
    const full = await getTemplateById(summary.id);
    if (!full || !full.data || full.data.items?.some((it) => it.type === "element")) continue;
    const refreshed = withChecksum({
      ...full,
      checksum: undefined,
      data: seed.data,
      previewSnapshot: buildPreviewSnapshot(seed.data),
      thumbnail: seed.thumbnail ?? full.thumbnail ?? null,
      objectCount: seed.data.items.length,
      pageCount: seed.data.pages.length,
      updatedAt: Date.now(),
    });
    // eslint-disable-next-line no-await-in-loop
    await withStore("readwrite", (store) => store.put(refreshed));
  }

  for (const [index, seed] of BUILT_IN_TEMPLATES.entries()) {
    if (existingByKey.has(seed.builtInKey)) continue;
    const now = Date.now();
    const template = withChecksum({
      // Stable, not random — every browser seeds this exact same id for
      // the same built-in, which is what lets an admin's Firestore-mirrored
      // reorder/unpublish/delete (isCloudSynced now covers built-ins too)
      // actually override this browser's own independently-seeded local
      // default when templateSummaries merges the two (App.jsx).
      id: `builtin-${seed.builtInKey}`,
      builtInKey: seed.builtInKey,
      kind: "project",
      templateFormatVersion: TEMPLATE_FORMAT_VERSION,
      schemaVersion: PROJECT_SCHEMA_VERSION,
      name: seed.name,
      description: seed.description || null,
      category: seed.category,
      subcategory: seed.subcategory ?? null,
      tags: normalizeTags(seed.tags),
      createdAt: now,
      updatedAt: now,
      createdFromProjectId: null,
      pageCount: seed.data.pages.length,
      objectCount: seed.data.items.length,
      groupCount: seed.data.items.filter((it) => it.type === "group").length,
      assetCount: 0,
      pageWidth: seed.data.pages[0]?.width ?? null,
      pageHeight: seed.data.pages[0]?.height ?? null,
      thumbnail: seed.thumbnail ?? null,
      previewSnapshot: buildPreviewSnapshot(seed.data),
      data: seed.data,
      assetIds: [],
      favorite: false,
      usageCount: 0,
      lastUsedAt: null,
      builtIn: true,
      protected: true,
      validationStatus: "ok",
      status: "published",
      publishedAt: now,
      createdBy: "system",
      // Small index-based value (see createTemplate's own sortOrder
      // comment) — keeps built-ins in their catalog order, ahead of any
      // template created afterward, until an admin drags something.
      sortOrder: index,
    });
    // eslint-disable-next-line no-await-in-loop
    await withStore("readwrite", (store) => store.put(template));
  }
  try {
    localStorage.setItem(SEED_FLAG_KEY, String(BUILT_IN_SEED_VERSION));
  } catch {
    // Storage full/blocked — seeding just re-checks next load (idempotent puts).
  }
}
