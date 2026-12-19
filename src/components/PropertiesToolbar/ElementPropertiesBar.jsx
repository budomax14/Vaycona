import React, { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ColorField, IconButton, SliderField, ToolbarDivider } from "./toolbarUi";
import OverflowToolbar from "../OverflowToolbar/OverflowToolbar";
import ObjectMoreMenu from "./ObjectMoreMenu";
import { useLanguage } from "../../languageContext";
import { OBJECT_PROPERTIES_STRINGS } from "../../i18n/objectProperties";
import { analyzeElementSvg, loadElementSvgText } from "../../elements/elementSvg";

// Reads the element's editable paints (flat fills, strokes, gradient
// stops) from its sanitized SVG — the same cached text the canvas renderer
// already fetched, so opening the toolbar costs no extra network request.
function useElementPaints(src) {
  const [state, setState] = useState({ loading: true, paints: [] });
  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, paints: [] });
    loadElementSvgText(src).then((markup) => {
      if (cancelled) return;
      const info = markup ? analyzeElementSvg(markup) : null;
      setState({ loading: false, paints: info?.paints || [] });
    });
    return () => {
      cancelled = true;
    };
  }, [src]);
  return state;
}

export default function ElementPropertiesBar({
  item,
  unit,
  onChange,
  onDuplicate,
  onDelete,
  onForward,
  onBackward,
  onToggleLock,
  onToggleHidden,
  onAlignToPage,
  animationPanelOpen,
  onToggleAnimationPanel,
  hasAnimations,
}) {
  const { language } = useLanguage();
  const t = OBJECT_PROPERTIES_STRINGS[language].element;
  const { loading, paints } = useElementPaints(item.src);
  const colorMap = item.colorMap || {};
  const hasOverrides = Object.keys(colorMap).length > 0;

  const roleLabel = { fill: t.fill, stroke: t.stroke, gradient: t.gradient };
  const roleTotals = paints.reduce((acc, p) => ((acc[p.role] = (acc[p.role] || 0) + 1), acc), {});
  const roleSeen = {};
  const swatches = paints.map((paint) => {
    roleSeen[paint.role] = (roleSeen[paint.role] || 0) + 1;
    const label = roleTotals[paint.role] > 1 ? t.numbered(roleLabel[paint.role], roleSeen[paint.role]) : roleLabel[paint.role];
    return { ...paint, label, value: colorMap[paint.key] || paint.color };
  });

  function setPaint(key, original, value) {
    const next = { ...colorMap };
    if (!value || value.toUpperCase() === original) delete next[key];
    else next[key] = value;
    onChange({ colorMap: Object.keys(next).length ? next : null });
  }

  return (
    <OverflowToolbar className="w-full" innerClassName="justify-start gap-3">
      {loading && (
        <OverflowToolbar.Item keepOnMobile>
          <span className="shrink-0 text-xs text-gray-400">{t.loadingColors}</span>
        </OverflowToolbar.Item>
      )}

      {swatches.map((swatch, index) => (
        <OverflowToolbar.Item key={swatch.key} keepOnMobile={index < 2}>
          <ColorField label={swatch.label} value={swatch.value} onChange={(value) => setPaint(swatch.key, swatch.color, value)} />
        </OverflowToolbar.Item>
      ))}

      {hasOverrides && (
        <OverflowToolbar.Item>
          <IconButton icon={RotateCcw} onClick={() => onChange({ colorMap: null })} title={t.resetColorsTitle} label={t.resetColors} />
        </OverflowToolbar.Item>
      )}

      <OverflowToolbar.Item>
        <>
          <ToolbarDivider />
          <SliderField label={t.opacity} value={item.opacity ?? 1} min={0.1} max={1} onChange={(value) => onChange({ opacity: value })} />
        </>
      </OverflowToolbar.Item>

      <OverflowToolbar.Item keepOnMobile>
        <>
          <ToolbarDivider />
          <ObjectMoreMenu
            showTransform
            item={item}
            unit={unit}
            onChange={onChange}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            onForward={onForward}
            onBackward={onBackward}
            onToggleLock={onToggleLock}
            onToggleHidden={onToggleHidden}
            onAlignToPage={onAlignToPage}
            animationPanelOpen={animationPanelOpen}
            onToggleAnimationPanel={onToggleAnimationPanel}
            hasAnimations={hasAnimations}
          />
        </>
      </OverflowToolbar.Item>
    </OverflowToolbar>
  );
}
