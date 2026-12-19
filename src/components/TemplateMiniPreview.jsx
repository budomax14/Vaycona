import React, { useEffect, useState } from "react";
import { useLanguage } from "../languageContext";
import { DIALOG_STRINGS } from "../i18n/dialogs";
import { getElementImage } from "../elements/elementSvg";

// A library design element drawn as a small recolored image — shares the
// canvas renderer's cached SVG pipeline, at a thumbnail-sized raster.
function ElementPreviewImage({ item, style }) {
  const [url, setUrl] = useState(null);
  const colorKey = JSON.stringify(item.colorMap || null);
  useEffect(() => {
    let cancelled = false;
    // Thumbnails are tiny: a 256px long side is plenty and keeps a grid
    // of template cards cheap to decode.
    const ratio = Math.max(1, item.width || 100) / Math.max(1, item.height || 100);
    const width = ratio >= 1 ? 256 : Math.max(1, Math.round(256 * ratio));
    const height = ratio >= 1 ? Math.max(1, Math.round(256 / ratio)) : 256;
    getElementImage(item.src, { colorMap: item.colorMap, width, height }).then((img) => {
      if (!cancelled) setUrl(img?.src || null);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.src, colorKey]);
  if (!url) return null;
  const flip = `${item.flipX ? "scaleX(-1) " : ""}${item.flipY ? "scaleY(-1)" : ""}`.trim();
  return (
    <img
      src={url}
      alt=""
      draggable={false}
      style={{ ...style, objectFit: "fill", transform: [style.transform, flip].filter(Boolean).join(" ") || undefined }}
    />
  );
}

// Just the element items of a preview snapshot, positioned over a page
// box — used to layer the new design elements onto a template card whose
// thumbnail is a static image made before they existed.
// `cover` mirrors an object-cover thumbnail inside a square card: the page
// box is scaled to cover the card and cropped evenly, same as the image.
export function TemplateElementOverlay({ page, items, className = "", cover = true }) {
  if (!page) return null;
  const elements = (items || []).filter((it) => it.type === "element" && it.pageId === page.id && !it.hidden && it.src);
  if (!elements.length) return null;
  const aspect = Math.max(1, page.width) / Math.max(1, page.height);
  const boxStyle = cover
    ? {
        position: "absolute",
        left: "50%",
        top: "50%",
        width: aspect >= 1 ? `${aspect * 100}%` : "100%",
        height: aspect >= 1 ? "100%" : `${100 / aspect}%`,
        transform: "translate(-50%, -50%)",
      }
    : { position: "absolute", inset: 0 };
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div style={boxStyle}>
      {elements.map((item) => (
        <ElementPreviewImage
          key={item.id}
          item={item}
          style={{
            position: "absolute",
            left: `${(item.x / page.width) * 100}%`,
            top: `${(item.y / page.height) * 100}%`,
            width: `${(item.width / page.width) * 100}%`,
            height: `${(item.height / page.height) * 100}%`,
            opacity: item.opacity ?? 1,
            transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
          }}
        />
      ))}
      </div>
    </div>
  );
}

// Lightweight, real (not fake) preview built directly from a template's
// own page background + first few objects, scaled into a fixed-aspect
// box — used wherever a full Konva-rendered thumbnail isn't available yet
// (built-ins, or a user template before its first captured screenshot).
// Deliberately simple: a handful of absolutely-positioned boxes/text, not
// a full render — see Phase 8 completion notes on why a full off-screen
// Konva thumbnail pipeline was out of scope for this checkpoint.
export default function TemplateMiniPreview({ page, items, className = "" }) {
  const { language } = useLanguage();
  const t = DIALOG_STRINGS[language].templateMiniPreview;
  if (!page) {
    return <div className={`flex items-center justify-center bg-gray-100 text-gray-300 ${className}`}>{t.placeholder}</div>;
  }
  const scaleX = 100 / page.width;
  const scaleY = 100 / page.height;
  // Up to 12 ordinary objects (stack order kept) plus every design
  // element, so decorations never crowd a template's own text out.
  let budget = 12;
  const visible = (items || []).filter((it) => {
    if (it.pageId !== page.id || it.hidden) return false;
    if (it.type === "element") return true;
    budget -= 1;
    return budget >= 0;
  });

  return (
    <div className={`relative overflow-hidden ${className}`} style={{ backgroundColor: page.background || "#ffffff" }}>
      {visible.map((item) => {
        const style = {
          position: "absolute",
          left: `${item.x * scaleX}%`,
          top: `${item.y * scaleY}%`,
          width: `${Math.max(item.width * scaleX, 1)}%`,
          height: `${Math.max(item.height * scaleY, 1)}%`,
          opacity: item.opacity ?? 1,
          transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
        };
        if (item.type === "text") {
          return (
            <div
              key={item.id}
              style={{ ...style, color: item.fill || "#111827", fontSize: Math.max(2, (item.fontSize || 16) * scaleY * 3), fontWeight: item.fontWeight, textAlign: item.align, overflow: "hidden" }}
            >
              {item.text}
            </div>
          );
        }
        if (item.type === "shape" || item.type === "frame") {
          return (
            <div
              key={item.id}
              style={{
                ...style,
                backgroundColor: item.fill || "#e5e7eb",
                borderRadius: item.shapeKind === "circle" ? "50%" : item.cornerRadius ? Math.min(item.cornerRadius * scaleY, 12) : 0,
              }}
            />
          );
        }
        if (item.type === "element") {
          return <ElementPreviewImage key={item.id} item={item} style={style} />;
        }
        if (item.type === "icon") {
          return <div key={item.id} style={{ ...style, backgroundColor: item.fill || "#9ca3af", borderRadius: "20%" }} />;
        }
        return null;
      })}
    </div>
  );
}
