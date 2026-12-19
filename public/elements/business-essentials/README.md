# Vaycona Business Essentials Vol. 1

250 original, programmatically designed professional graphic elements, each supplied as an SVG and transparent PNG (500 image files total). The ten category folders each contain svg/ and png/ subfolders. PNG dimensions are 768px on the longest edge (512px for icons). Each standalone SVG uses a viewBox, no embedded fonts, no remote assets, and no scripts. The QR-style icon is decorative; it is not a working QR code.

## Integrate with Vaycona
Copy this folder into public/elements/business-essentials/ (or upload its contents to Firebase Storage). Use catalog.json to render a searchable asset library. PNGs work immediately as Konva images; SVG files can be loaded as images or parsed by an SVG-aware vector workflow. The catalog's relative svg and png paths are relative to this folder.

Example:
```js
const base = '/elements/business-essentials/';
const { assets } = await fetch(base + 'catalog.json').then(r => r.json());
const entries = assets.map(a => ({ ...a, thumbnail: base + a.png, src: base + a.svg }));
```

To add a Konva image node, load the resolved src with an Image object, then create a Konva.Image with that image and scale it proportionally. For Firebase, use your authorized storage URL or getDownloadURL and configure cross-origin access for export. Store the asset ID and asset URL with your saved design.

### Recoloring
SVG files using flat colors expose fill/stroke colors listed in the catalog. Recolor by parsing the SVG as XML and replacing known paint values before rendering to a Konva image. Do not use untrusted SVG markup without sanitization. Gradient assets have editable stop colors in the SVG, but are marked editableColors=false because they need a gradient-aware editor. PNGs are raster previews/alternatives, not layered or directly vector-recolorable. The catalog is a starting schema; adapt it to your actual data model.

### Usage
Elements are intended for reuse in business cards, flyers, invitations and other Vaycona designs. The pack contains decorative assets, not full templates, logos or brand marks. Some assets are style/color variants of the same original motif.
