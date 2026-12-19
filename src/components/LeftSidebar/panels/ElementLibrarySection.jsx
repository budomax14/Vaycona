import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, Search, X } from "lucide-react";
import { loadElementLibrary, searchElements } from "../../../elements/elementLibrary";
import { useLanguage } from "../../../languageContext";
import { PANEL_STRINGS } from "../../../i18n/panels";

const PAGE_SIZE = 60; // tiles rendered per "page" of an endless grid
const PREVIEW_PER_CATEGORY = 6; // tiles per category row on the browse view

// What a drag carries to the canvas — exactly the fields addElementItem
// stores, so dropping never needs the catalog to be loaded in App.jsx.
function dragPayload(entry) {
  return JSON.stringify({ key: entry.key, src: entry.src, name: entry.name, width: entry.width, height: entry.height });
}

function ElementTile({ entry, onAdd, t }) {
  return (
    <button
      type="button"
      className="group flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-1.5 hover:border-amber-400 hover:bg-amber-50"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("application/x-vaycona-element", dragPayload(entry));
        event.dataTransfer.effectAllowed = "copy";
      }}
      onClick={() => onAdd(entry)}
      title={`${entry.name} — ${t.clickOrDrag}`}
      aria-label={t.addElementAria(entry.name)}
    >
      {/* PNG preview only (never the SVG) — lazy so a long grid only
          fetches what scrolls into view. */}
      <img
        src={entry.thumbUrl}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        width={96}
        height={96}
        className="pointer-events-none h-full w-full object-contain"
      />
    </button>
  );
}

// Renders `entries` in growing pages: only PAGE_SIZE tiles exist in the DOM
// at first, and a sentinel below the grid adds the next page as it scrolls
// near view — keeps the panel responsive with thousands of elements.
function IncrementalGrid({ entries, onAdd, t }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const sentinelRef = useRef(null);

  useEffect(() => setVisible(PAGE_SIZE), [entries]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || visible >= entries.length || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (records) => {
        if (records.some((r) => r.isIntersecting)) setVisible((v) => Math.min(entries.length, v + PAGE_SIZE));
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, entries.length]);

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {entries.slice(0, visible).map((entry) => (
          <ElementTile key={entry.key} entry={entry} onAdd={onAdd} t={t} />
        ))}
      </div>
      {visible < entries.length && <div ref={sentinelRef} className="h-8" aria-hidden="true" />}
    </>
  );
}

// "Design elements" library inside the Elements panel: search, category
// chips, per-category browse rows with "See all", and an all-elements grid.
// `onBrowseChange(true)` tells the parent a full-height results view is
// open, so it can hide its own shape/line/chart sections meanwhile.
export default function ElementLibrarySection({ onAddElement, onBrowseChange }) {
  const { language } = useLanguage();
  const t = PANEL_STRINGS[language].elements;
  const [library, setLibrary] = useState(null);
  const [status, setStatus] = useState("loading");
  const [query, setQuery] = useState("");
  const [categoryKey, setCategoryKey] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    loadElementLibrary()
      .then((lib) => {
        if (cancelled) return;
        setLibrary(lib);
        setStatus("ready");
      })
      .catch((error) => {
        console.warn("[Elements] library failed to load:", error);
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const trimmedQuery = query.trim();
  const browsing = showAll || !!categoryKey || !!trimmedQuery;
  useEffect(() => onBrowseChange?.(browsing), [browsing, onBrowseChange]);

  const results = useMemo(
    () => (library && browsing ? searchElements(library.entries, { query: trimmedQuery, categoryKey }) : []),
    [library, browsing, trimmedQuery, categoryKey]
  );

  const labelFor = (category) => t.categoryLabels?.[category.id] || category.label;
  const multipleCollections = (library?.collections.length || 0) > 1;
  const activeCategory = library?.categories.find((c) => c.key === categoryKey) || null;

  function resetBrowse() {
    setQuery("");
    setCategoryKey(null);
    setShowAll(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {browsing ? (
          <button type="button" className="flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800" onClick={resetBrowse}>
            <ArrowLeft size={13} />
            {t.back}
          </button>
        ) : (
          <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{t.designElements}</span>
        )}
        {status === "ready" && !browsing && (
          <button type="button" className="text-xs font-medium text-amber-700 hover:text-amber-800" onClick={() => setShowAll(true)}>
            {t.seeAll}
          </button>
        )}
        {status === "ready" && browsing && <span className="text-[10px] text-gray-400">{t.resultCount(results.length)}</span>}
      </div>

      <label className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 focus-within:border-amber-400 focus-within:bg-white">
        <Search size={14} className="shrink-0 text-gray-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.searchElements}
          aria-label={t.searchElements}
          className="min-w-0 flex-1 bg-transparent text-sm text-gray-700 outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button type="button" className="text-gray-400 hover:text-gray-600" onClick={() => setQuery("")} aria-label={t.clearSearch}>
            <X size={14} />
          </button>
        )}
      </label>

      {status === "ready" && (
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
          <button
            type="button"
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              !categoryKey && browsing ? "border-amber-400 bg-amber-50 text-amber-700" : "border-gray-200 text-gray-600 hover:border-amber-300"
            }`}
            onClick={() => {
              setCategoryKey(null);
              setShowAll(true);
            }}
            aria-pressed={!categoryKey && browsing}
          >
            {t.all}
          </button>
          {library.categories.map((category) => (
            <button
              key={category.key}
              type="button"
              className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                categoryKey === category.key ? "border-amber-400 bg-amber-50 text-amber-700" : "border-gray-200 text-gray-600 hover:border-amber-300"
              }`}
              onClick={() => setCategoryKey(categoryKey === category.key ? null : category.key)}
              aria-pressed={categoryKey === category.key}
            >
              {labelFor(category)}
            </button>
          ))}
        </div>
      )}

      {status === "loading" && (
        <div className="flex items-center gap-2 py-4 text-xs text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          {t.loadingElements}
        </div>
      )}

      {status === "error" && (
        <div className="flex flex-col items-start gap-1.5 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-600">
          <span>{t.loadError}</span>
          <button type="button" className="font-semibold underline" onClick={() => setReloadToken((n) => n + 1)}>
            {t.retry}
          </button>
        </div>
      )}

      {status === "ready" && browsing && (
        <>
          {activeCategory && <h4 className="text-xs font-semibold text-gray-700">{labelFor(activeCategory)}</h4>}
          {results.length === 0 ? (
            <p className="py-3 text-xs text-gray-400">{t.noResults(trimmedQuery)}</p>
          ) : (
            <IncrementalGrid entries={results} onAdd={onAddElement} t={t} />
          )}
        </>
      )}

      {status === "ready" && !browsing && (
        <div className="flex flex-col gap-3">
          {library.categories.map((category) => {
            const preview = library.entries.filter((e) => e.categoryKey === category.key).slice(0, PREVIEW_PER_CATEGORY);
            return (
              <div key={category.key} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-700">
                    {labelFor(category)}
                    {multipleCollections && <span className="ml-1 text-[10px] font-normal text-gray-400">· {category.collectionId}</span>}
                  </span>
                  {category.count > PREVIEW_PER_CATEGORY && (
                    <button type="button" className="text-[11px] font-medium text-amber-700 hover:text-amber-800" onClick={() => setCategoryKey(category.key)}>
                      {t.seeAll}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {preview.map((entry) => (
                    <ElementTile key={entry.key} entry={entry} onAdd={onAddElement} t={t} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
