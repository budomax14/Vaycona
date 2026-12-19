import React, { useEffect, useState } from "react";
import { Group, Image as KonvaImage, Rect } from "react-konva";
import { elementRasterSize, getElementImage } from "../elements/elementSvg";

// Registry renderer for type:"element" — a reusable library design element
// (see elements/elementLibrary.js). The element stays vector data: its
// sanitized SVG is recolored per item.colorMap and rasterized on demand at
// a size matched to how large it is actually drawn (bucketed, capped on
// mobile), so it stays crisp when scaled up without holding a huge bitmap.
//
// Same structure as ImageNode: ONE stable outer <Group> carries
// commonProps (the node registerNode/Transformer/drag attach to) and only
// the inner content swaps, so async loading never detaches the
// Transformer. Flip mirrors the inner image only — the outer node's
// scaleX/scaleY are left alone because handleTransformEnd reads them as
// the resize factor.
export default function ElementNode({ item, commonProps, shadowProps }) {
  const width = Math.max(1, item.width || 100);
  const height = Math.max(1, item.height || 100);
  const [stageScale, setStageScale] = useState(1);
  const [image, setImage] = useState(null);
  const [failed, setFailed] = useState(false);

  // Export stages are scaled by the export pixel ratio and the editor stage
  // by its render scale — read it so a 4× export or a deep zoom gets a
  // sharp raster, not an upscaled screen-sized one.
  useEffect(() => {
    const stage = commonProps.ref?.current?.getStage?.();
    const s = stage ? Math.abs(stage.scaleX() || 1) : 1;
    if (Math.abs(s - stageScale) > 0.01) setStageScale(s);
  });

  const raster = elementRasterSize(width, height, { pixelScale: stageScale });
  const colorKey = JSON.stringify(item.colorMap || null);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    getElementImage(item.src, { colorMap: item.colorMap, width: raster.width, height: raster.height }).then((img) => {
      if (cancelled) return;
      if (img) setImage(img);
      else {
        setImage(null);
        setFailed(true);
      }
    });
    return () => {
      cancelled = true;
    };
    // colorKey stands in for item.colorMap's contents.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.src, colorKey, raster.width, raster.height]);

  return (
    <Group {...commonProps} width={width} height={height}>
      {/* Full-box hit target: thin lines/ornaments stay easy to grab. */}
      <Rect width={width} height={height} fill="transparent" />
      {image ? (
        <KonvaImage
          image={image}
          x={item.flipX ? width : 0}
          y={item.flipY ? height : 0}
          width={width}
          height={height}
          scaleX={item.flipX ? -1 : 1}
          scaleY={item.flipY ? -1 : 1}
          listening={false}
          {...(shadowProps || {})}
        />
      ) : failed ? (
        <Rect width={width} height={height} stroke="#d1d5db" strokeWidth={1} dash={[6, 4]} listening={false} />
      ) : null}
    </Group>
  );
}
