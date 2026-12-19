import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Group, Layer, Line, Rect, Stage, Transformer } from "react-konva";
import DesignNode from "./DesignNode";
import CanvasOverlays from "./CanvasOverlays";
import ContextMenu from "./ContextMenu";
import SelectionToolbar from "./components/SelectionToolbar";
import RotationIndicator from "./components/RotationIndicator";
import TopNavBar from "./components/TopNavBar";
import PropertiesToolbar from "./components/PropertiesToolbar/PropertiesToolbar";
import LeftSidebar, { SECTIONS, MOBILE_ADD_KEY } from "./components/LeftSidebar/LeftSidebar";
import MobileBottomBar from "./components/Mobile/MobileBottomBar";
import MobileViewSheet from "./components/Mobile/MobileViewSheet";
import { useLanguage } from "./languageContext";
import { PANEL_STRINGS } from "./i18n/panels";
import UploadsPanel from "./components/LeftSidebar/panels/UploadsPanel";
import TextPanel from "./components/LeftSidebar/panels/TextPanel";
import BrushPanel from "./components/LeftSidebar/panels/BrushPanel";
import BackgroundsPanel from "./components/LeftSidebar/panels/BackgroundsPanel";
import ElementsPanel from "./components/LeftSidebar/panels/ElementsPanel";
import IconsPanel from "./components/LeftSidebar/panels/IconsPanel";
import IllustrationsPanel from "./components/LeftSidebar/panels/IllustrationsPanel";
import LayersPanel from "./components/LeftSidebar/panels/LayersPanel";
import PagesPanel from "./components/LeftSidebar/panels/PagesPanel";
import ComingSoonPanel from "./components/LeftSidebar/panels/ComingSoonPanel";
import StatusBar from "./components/StatusBar/StatusBar";
import Workspace from "./components/Workspace/Workspace";
import PageStrip from "./components/Workspace/PageStrip";
import ResizeModal from "./components/ResizeModal";
import PricingModal from "./components/PricingModal";
import AccountRequiredDialog from "./components/AccountRequiredDialog";
import BusinessInfoPage from "./components/BusinessInfoPage";
import PlanStatusBanner from "./components/PlanStatusBanner";
import ChartDataEditor from "./components/ChartDataEditor";
import { RecentColorsProvider } from "./recentColorsContext";
import {
  createHistory,
  pushHistoryEntry,
  canUndo as historyCanUndo,
  canRedo as historyCanRedo,
  undoLabel,
  redoLabel,
  HISTORY_LIMIT,
} from "./history";
import LineEndpointHandles, { getLineEndpointsContent } from "./components/LineEndpointHandles";
import TableEditChrome from "./components/TableEditChrome";
import TableCellEditOverlay from "./components/TableCellEditOverlay";
import { getApplyMatrix, getDefaultProps, getTransforms } from "./objectRegistry";
import { OBJECT_PROPERTIES_STRINGS } from "./i18n/objectProperties";
import {
  computeTableLayout,
  cloneTableData,
  insertRow as insertTableRow,
  deleteRow as deleteTableRow,
  insertColumn as insertTableColumn,
  deleteColumn as deleteTableColumn,
  mergeCellRange,
  unmergeCell,
  canMergeRange,
  setColumnWidth as setTableColumnWidth,
  setRowHeight as setTableRowHeight,
  setCellsStyle,
  setCellText,
  clearCellsRange,
  resizeTableToFit,
  applyPastedGrid,
  normalizeRange,
  getMergeMap,
  resolveCellStyle,
  MAX_TABLE_DIM,
} from "./tableUtils";
import { parseDelimitedText } from "./tableParse";
import {
  expandToLeafIds,
  getAncestorChain,
  getDescendantIds,
  isEffectivelyHidden,
  isEffectivelyLocked as isEffectivelyLockedByItem,
  recomputeAffectedGroupBounds,
  reorderLayerItems,
  repairHierarchy,
  resolveClickSelection,
} from "./hierarchy";
import { SHAPE_KIND_ORDER } from "./shapeKinds";
import { LINE_KIND_ORDER } from "./lineKinds";
import { findIconByName } from "./iconCatalog";
import { FRAME_KIND_ORDER } from "./frameKinds";
import { CHART_KINDS } from "./chartKinds";
import TextEditOverlay from "./components/TextEditOverlay";
import CropOverlay from "./components/CropOverlay";
import ImageFillOverlay from "./components/ImageFillOverlay";
import FadeOverlay from "./components/FadeOverlay";
import GrabItOverlay from "./components/GrabItOverlay";
import useGrabIt from "./grabIt/useGrabIt";
import { extractGrabItRegionBlob } from "./grabIt/grabItExtraction";
import { clampTextScale, ensureRichText, isValidRichText as isValidRichTextShape, measureAutoHeight, measureFlexibleTextBox, plainTextOf, textStretch } from "./richText";
import { defaultTextEffects } from "./textEffects";
import { getPresetByKey } from "./textStyles";
import { borderDashProps } from "./borderStyles";
import { getItemBounds, rectsIntersect, unionBounds } from "./bounds";
import { screenToContent, contentToScreen } from "./viewport";
import { applyCanvasPixelBudget, isIOSWebKit, isMobileDevice } from "./canvasPixelBudget";
import { isMobileApp, isNativeApp } from "./platform";
import { logCanvasDebug, isCanvasDebugEnabled, logPriorCrashDiagnostic } from "./canvasDebug";
import { collectSnapCandidates, computeSnap, snapResizeEdge, thresholdForScale } from "./snapping";
import { alignItems, alignToPage, distributeItems, distributeItemsWithGap, computeCurrentGap, inferDistributeAxis } from "./alignment";
import {
  normalizeGuide,
  createGuide,
  normalizePagePrecision,
  defaultPagePrecision,
  MAX_GUIDES_PER_PAGE,
} from "./precisionDefaults";
import { isSupportedUnit, DEFAULT_UNIT } from "./measurement";
import { loadPrecisionPrefs, savePrecisionPrefs, normalizePrecisionPrefs } from "./precisionPreferences";
import GuideManagerDialog from "./components/GuideManagerDialog";
import PrecisionSettingsDialog from "./components/PrecisionSettingsDialog";
import { isTypingTarget, useKeyboardShortcuts } from "./useKeyboardShortcuts";
import { useBreakpoint } from "./useBreakpoint";
import { usePointerCapability } from "./usePointerCapability";
import {
  putAsset,
  putAssetWithId,
  deleteAsset,
  getAssetBlob,
  getAssetMeta,
  listAssetIndex,
  listAssets,
  regenerateAssetThumbnail,
  migrateLocalAssetsToCloud,
  syncAssetIndexFromCloud,
} from "./assetStore";
import { deleteUserAssetCloud } from "./cloudAssetStorage";
import { auth } from "./firebase";
import { createAutosaveService, SAVE_STATUS, readSavedRecord, checkStorageQuota } from "./autosaveService";
import {
  createSnapshot,
  getNewestValidSnapshot,
  listSnapshotSummaries,
  getSnapshotById,
  deleteSnapshot,
  removeObsoleteSnapshots,
  isSnapshotShapeValid,
  markSessionOpen,
  heartbeatSession,
  markSessionClosed,
  wasPriorSessionUnclean,
  recordSessionDiagnostic,
  getPriorSessionDiagnostic,
  HEARTBEAT_INTERVAL,
  consumeSkipRecoveryFlag,
  consumeForceRecoveryFlag,
} from "./recoveryService";
import RecoveryDialog from "./components/RecoveryDialog";
import RecoveryCenter from "./components/RecoveryCenter";
import ExportDialog from "./components/ExportDialog";
import MockupPreviewDialog from "./components/MockupPreviewDialog";
import PreviewDialog from "./components/PreviewDialog";
import { isGarmentPreviewPage } from "./preview/previewProducts";
import { hasAnyMockupPage } from "./mockup/mockupRegistry";
import { isFontResolved, loadFont } from "./fontLibrary";
import CardPanelBar from "./components/PrintLayout/CardPanelBar";
import PrintSettingsDialog from "./components/PrintLayout/PrintSettingsDialog";
import CardPreviewDialog from "./components/PrintLayout/CardPreviewDialog";
import { adaptCardToPaper, createCardPages, getCardProject, isPanelPage, withCardSettings } from "./print/cardProject";
import LabelSheetBar from "./components/LabelSheet/LabelSheetBar";
import LabelSheetNavigator from "./components/LabelSheet/LabelSheetNavigator";
import LabelPrintDialog from "./components/LabelSheet/LabelPrintDialog";
import LabelTemplatePicker from "./components/LabelSheet/LabelTemplatePicker";
import BookTypePicker from "./components/BookTypePicker";
import { bookWrapRegions, createBookCoverPages } from "./mockup/bookMockup";
import { BOOK_STRINGS } from "./i18n/books";
import { LABEL_STRINGS } from "./i18n/labels";
import {
  addLabelPage,
  clearAllLabels,
  createLabelSheetPages,
  fillAllLabels,
  getLabelSheetProject,
  makeLabelsIndividual,
  makeLabelsSame,
  withLabelSettings,
} from "./print/labelProject";
import { traceLabelShape } from "./print/labelSheet";
import { BLEED_IN, SAFE_MARGIN_IN, panelEdges } from "./print/printProducts";
import { defaultPaperSizeKey, inchesToPx } from "./print/paperSizes";
import { buildExportRequest } from "./export/exportRequest";
import { runExport, downloadExportResult } from "./export/exportService";
import {
  analyzeExportAssets,
  exportProjectPackage,
  downloadBlob,
  inspectProjectPackage,
  validateAndRepairImportedProject,
  importPackageAssets,
  applyAssetRemap,
} from "./projectPackage";
import { getWorkspaceId, resetWorkspaceId } from "./recoveryService";
import ExportProjectDialog from "./components/ExportProjectDialog";
import ImportProjectDialog from "./components/ImportProjectDialog";
import {
  createVersion,
  listVersionSummaries,
  getVersionById,
  renameVersion,
  deleteVersion,
  isVersionShapeValid,
  estimateVersionStorageBytes,
} from "./versionHistoryService";
import { validateProject, repairProject } from "./projectValidator";
import VersionHistoryPanel from "./components/VersionHistoryPanel";
import ProjectSafetyPanel from "./components/ProjectSafetyPanel";
import {
  ensureBuiltInTemplatesSeeded,
  listTemplateSummaries,
  getTemplateById,
  createTemplate,
  setTemplateFavorite,
  deleteTemplate,
  duplicateTemplate,
  recordTemplateUsed,
  isTemplateShapeValid,
  updateTemplatePayload,
  publishTemplate,
} from "./templateService";
import { subscribeToPublishedTemplates, getPublishedTemplateFromCloud } from "./firestoreTemplates";
import {
  createSavedProject,
  updateSavedProject,
  renameSavedProject,
  deleteSavedProject,
  listSavedProjectSummaries,
  getSavedProjectById,
  isSavedProjectShapeValid,
} from "./savedProjectsService";
import ProjectsPanel from "./components/LeftSidebar/panels/ProjectsPanel";
import ToolsPanel from "./components/LeftSidebar/panels/ToolsPanel";
import { cloneWorkspaceDataWithNewIds, cloneItemsForInsertion, cloneGuidesForPage, recenterItems } from "./idRemap";
import TemplateBrowser from "./components/TemplateBrowser";
import HomePage from "./components/HomePage";
import TemplatePreviewDialog from "./components/TemplatePreviewDialog";
import SaveAsTemplateDialog from "./components/SaveAsTemplateDialog";
import AdminTemplateEditorToolbar from "./components/Admin/AdminTemplateEditorToolbar";
import ConfirmDeleteTemplateDialog from "./components/Admin/ConfirmDeleteTemplateDialog";
import {
  DEFAULT_CROP,
  DEFAULT_FOCAL_CROP,
  cropToBox,
  deriveImageDisplayRect,
  largestCropRectForAspect,
  legacyFocalCropToRect,
  legacyInsetsToCropRect,
  normalizeCrop,
  normalizeFocalCrop,
} from "./imageCrop";
import { normalizeImageFill } from "./imageFill";
import { DEFAULT_ADJUSTMENTS, normalizeAdjustments } from "./imageEffects";
import { normalizeOpacityMask } from "./opacityMask";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PASTEBOARD_MARGIN_PX,
  RENDER_SCALE_CAP,
  WORKSPACE_STORAGE_KEY,
  ADMIN_TEMPLATE_DRAFT_STORAGE_KEY_PREFIX,
  PROJECT_SCHEMA_VERSION,
  AUTOSAVE_DEBOUNCE_MS,
  MAX_IMAGE_DIMENSION,
  TOUCH_ANCHOR_HIT_PAD,
} from "./constants";

// --- Phase 11: Brand Kit / design tokens ---
import { DocumentColorsProvider } from "./documentColorsContext";
import { useBrandKits } from "./brandKitContext";
import { useSubscription, FREE_PROJECT_LIMIT } from "./subscriptionContext";
import { useAuth } from "./authContext";
import {
  addResource,
  updateResource,
  getBrandKitById,
  createObjectStyle,
  createImageStyle,
  createTypographyToken,
  createLogoResource,
  recordBrandKitUsed,
} from "./brandKitService";
import {
  applyColorToken,
  detachColor,
  applyTypographyStyle as resolveApplyTypographyStyle,
  detachTypographyStyle,
  typographyTokenFromItem,
  applyObjectStyle as resolveApplyObjectStyle,
  detachObjectStyle,
  objectStylePropsFromItem,
  applyImageStyle as resolveApplyImageStyle,
  detachImageStyle,
  imageStylePropsFromItem,
  applyBackgroundStyle as resolveApplyBackgroundStyle,
} from "./brandApply";
import { planThemeApplication, applyThemeToProject } from "./themeApply";
import { applyColorReplacement } from "./colorReplace";
import { applyFontReplacement, planFontReplacement } from "./fontReplace";
import { validateSvgSafety, sanitizeSvg, extractSvgDimensions, rasterizeSvgToPngBlob } from "./svgSafety";
import QRCode from "qrcode";
import JsBarcode from "jsbarcode";
import { DEFAULT_PAGE_NUMBERS, normalizePageNumbers, renumberAutoPageNames } from "./pageNumbering";
import PageNumberLabel from "./components/Workspace/PageNumberLabel";
import BrandPanel from "./components/LeftSidebar/panels/BrandPanel";
import BrandKitManagerDialog from "./components/BrandKit/BrandKitManagerDialog";
import ThemeApplyDialog from "./components/BrandKit/ThemeApplyDialog";
import ReplaceColorsDialog from "./components/BrandKit/ReplaceColorsDialog";
import ReplaceFontsDialog from "./components/BrandKit/ReplaceFontsDialog";
import BrandAuditDialog from "./components/BrandKit/BrandAuditDialog";
// --- Phase 12: animation / timeline / presentation / animated export ---
import {
  computeAnimatedItems,
  latestAnimationEndTime,
  applyAnimationToItem,
  removeAnimationById,
  removeStageAnimations,
  removeAllAnimations,
  updateAnimation,
  computeStaggerStartTimes,
  resolveStaticExportItems,
} from "./animation/animationService";
import { createPlaybackEngine } from "./animation/playbackService";
import { clampPageDuration, DEFAULT_PAGE_DURATION_MS, clampTransition, defaultTransition, clampPresentationSettings, defaultPresentationSettings } from "./animation/animationSchema";
import { useReducedMotion } from "./useReducedMotion";
import AnimationPanel from "./components/Animation/AnimationPanel";
import Timeline from "./components/Timeline/Timeline";
import PresentationMode from "./components/Presentation/PresentationMode";
import ExportAnimationDialog from "./components/ExportAnimationDialog";
import PersonalizationPanel from "./components/Personalization/PersonalizationPanel";
import PersonalizationDashboard from "./components/Personalization/PersonalizationDashboard";

// Konva's own transform is pinned at this fixed value forever (see plan
// notes in Workspace.jsx / constants.js) — actual zoom is a CSS transform
// applied on top, so this never changes and can be a plain constant.
//
// This is content-space -> `canvasFrameRef`-local Konva-pixel space, used
// everywhere a DOM overlay (rulers, guides, selection toolbar, text/crop
// overlays...) positions itself relative to that div. `canvasFrameRef`
// itself is always exactly page-sized/positioned — content (0,0) is its
// own local (0,0) — regardless of the pasteboard below, so x/y stay 0.
const KONVA_VIEWPORT = { scale: RENDER_SCALE_CAP, x: 0, y: 0 };
// Which leaf ids a drag that starts on `id` moves — shared by the Konva
// drag (onItemDragStart) and the phone preview drag. A grouped leaf always
// drags its whole top-level group; a leaf inside the current selection
// drags the whole (group-expanded) selection; anything else drags alone.
function getDragMoveIds(items, id, selectedIds) {
  const chain = getAncestorChain(items, id);
  const topGroupId = chain.length > 1 ? chain[chain.length - 1] : null;
  if (topGroupId) return expandToLeafIds(items, [topGroupId]);
  const expandedSelected = expandToLeafIds(items, selectedIds);
  return expandedSelected.includes(id) ? expandedSelected : [id];
}

// Phone selection handles, in on-screen CSS px (see phoneHandlePx).
const PHONE_ANCHOR_SIZE = 14;
const PHONE_ANCHOR_HIT_PAD = 14;

// content-space -> the live Stage's own ABSOLUTE pixel space. NOT the same
// as KONVA_VIEWPORT above: the Stage is rendered PASTEBOARD_MARGIN_PX
// larger than the page and shifted via its own x/y (see renderActivePage)
// so pasteboard content stays visible, which means the Stage's absolute
// pixel origin sits PASTEBOARD_MARGIN_PX*RENDER_SCALE_CAP away from content
// (0,0). Konva APIs that hand back/expect ABSOLUTE stage-pixel positions
// directly — currently only dragBoundFunc's return value — need this one
// instead of KONVA_VIEWPORT, or the dragged node lands off by exactly the
// pasteboard margin (the bounding box/Transformer, which Konva keeps in
// perfect sync with the node's real x/y, ends up in the wrong place while
// still perfectly containing its own text — this is what read as
// "container and text out of sync" but was really the whole node landing
// somewhere it shouldn't).
const STAGE_ABSOLUTE_VIEWPORT = {
  scale: RENDER_SCALE_CAP,
  x: PASTEBOARD_MARGIN_PX * RENDER_SCALE_CAP,
  y: PASTEBOARD_MARGIN_PX * RENDER_SCALE_CAP,
};

// Phase 10 §58: the increment itself is now configurable (precisionPrefs.
// rotationSnapIncrement, default 15°) rather than a fixed 45° set — the
// old MAJOR_ROTATION_SNAPS constant is superseded by buildRotationSnaps()
// below. Shift still requests a finer subdivision than whatever the
// configured increment is, same modifier semantics as before.
function buildRotationSnaps(stepDeg) {
  const step = Math.max(1, Math.min(90, stepDeg || 15));
  const count = Math.round(360 / step);
  return Array.from({ length: count }, (_, i) => i * step);
}
const FINE_ROTATION_STEP = 5;

const starterItems = [
  {
    id: crypto.randomUUID(),
    type: "text",
    text: "Create something amazing",
    x: 190,
    y: 90,
    width: 520,
    height: 80,
    fontSize: 46,
    fontFamily: "Arial",
    fill: "#111827",
    align: "center",
    rotation: 0,
    opacity: 1,
  },
  {
    id: crypto.randomUUID(),
    type: "text",
    text: "Your personal Vaycona",
    x: 250,
    y: 175,
    width: 400,
    height: 50,
    fontSize: 24,
    fontFamily: "Arial",
    fill: "#6b7280",
    align: "center",
    rotation: 0,
    opacity: 1,
  },
];

// Fills safe defaults for any missing/malformed field so older or partial
// saved data never crashes rendering/interaction math that assumes these
// fields exist. Phase 3 also folds the old standalone "circle" type into
// "shape" + shapeKind:"circle" here (one-time, non-breaking migration —
// see the Phase 3 completion notes for why no schemaVersion bump is
// needed: every change is additive/defaulting, not a breaking format
// change) and normalizes unknown shape/line/frame kinds to a safe default.
function validateItem(raw, fallbackPageId) {
  if (!raw || typeof raw !== "object" || !raw.type) return null;
  const now = Date.now();

  let normalized = raw;
  if (normalized.type === "circle") {
    normalized = { ...normalized, type: "shape", shapeKind: "circle" };
  }
  if (normalized.type === "shape" && !SHAPE_KIND_ORDER.includes(normalized.shapeKind)) {
    normalized = { ...normalized, shapeKind: "rectangle" };
  }
  if (normalized.type === "shape") {
    normalized = { ...normalized, opacityMask: normalizeOpacityMask(normalized.opacityMask) };
  }
  if (normalized.type === "line" && !LINE_KIND_ORDER.includes(normalized.lineKind)) {
    normalized = { ...normalized, lineKind: "straight" };
  }
  if (normalized.type === "frame" && !FRAME_KIND_ORDER.includes(normalized.frameKind)) {
    normalized = { ...normalized, frameKind: "rectangle" };
  }
  if (normalized.type === "icon" && !findIconByName(normalized.iconName)) {
    normalized = { ...normalized, iconName: "Star" };
  }
  if (normalized.type === "element") {
    const colorMap = normalized.colorMap && typeof normalized.colorMap === "object" && !Array.isArray(normalized.colorMap) ? normalized.colorMap : null;
    normalized = { ...getDefaultProps("element"), ...normalized, colorMap };
  }
  if (normalized.type === "image") {
    // Phase 6 fields, additive/defaulting only (same pattern as the text
    // block below — no schemaVersion bump). Legacy `src` (a pre-Phase-6
    // data URL) and a legacy {top,right,bottom,left}-shaped `crop` are
    // deliberately left AS-IS here rather than normalized away — IndexedDB
    // is async, so the actual conversion (data URL -> asset, legacy insets
    // -> the new crop shape) happens in the post-mount
    // migrateLegacyImageAssets effect, which needs to see the original
    // values. A crop already in the current rect shape (or absent) is
    // normalized immediately as usual; a crop in the shape the Crop tool
    // used before it became an Apple-style rect (the focal-point + zoom
    // model, still `frame.crop`'s shape today — see imageCrop.js) has
    // both the box dims (already spread in below) and, usually,
    // naturalWidth/Height available right here, so it converts
    // synchronously via legacyFocalCropToRect rather than needing the
    // async migration effect.
    const imageDefaults = getDefaultProps("image");
    const looksLegacyInsetCrop = normalized.crop && typeof normalized.crop === "object" && ("top" in normalized.crop || "left" in normalized.crop);
    const looksLegacyFocalCrop = normalized.crop && typeof normalized.crop === "object" && ("fit" in normalized.crop || "focalX" in normalized.crop);
    normalized = {
      ...imageDefaults,
      ...normalized,
      crop: looksLegacyInsetCrop
        ? normalized.crop
        : looksLegacyFocalCrop
          ? legacyFocalCropToRect(normalized.crop, normalized.width, normalized.height, normalized.naturalWidth, normalized.naturalHeight)
          : normalizeCrop(normalized.crop),
      adjustments: normalizeAdjustments(normalized.adjustments),
      opacityMask: normalizeOpacityMask(normalized.opacityMask),
    };
  }
  if (normalized.type === "frame") {
    // contentSrc (a pre-Phase-6 data URL placeholder reservation, never
    // actually populated by any real feature) is likewise left as-is for
    // migrateLegacyImageAssets to convert into contentAssetId. Frame
    // content keeps the focal-crop model (see imageCrop.js's file header).
    const frameDefaults = getDefaultProps("frame", normalized.frameKind);
    normalized = {
      ...frameDefaults,
      ...normalized,
      crop: normalizeFocalCrop(normalized.crop),
      adjustments: normalizeAdjustments(normalized.adjustments),
      opacityMask: normalizeOpacityMask(normalized.opacityMask),
    };
  }
  if (normalized.type === "text") {
    // Phase 4 fields, additive/defaulting only (see Phase 4 completion
    // notes — no schemaVersion bump). Malformed richText (wrong shape)
    // is dropped rather than kept broken — ensureRichText() synthesizes
    // a valid one from the legacy flat fields on next read, so one bad
    // object never breaks project load.
    const textDefaults = getDefaultProps("text");
    normalized = {
      ...textDefaults,
      ...normalized,
      richText: isValidRichTextShape(normalized.richText) ? normalized.richText : undefined,
      background: { ...textDefaults.background, ...(normalized.background || {}) },
      border: { ...textDefaults.border, ...(normalized.border || {}) },
      effects: {
        ...defaultTextEffects(),
        ...(normalized.effects || {}),
        shadow: { ...defaultTextEffects().shadow, ...(normalized.effects?.shadow || {}) },
        outline: { ...defaultTextEffects().outline, ...(normalized.effects?.outline || {}) },
        glow: { ...defaultTextEffects().glow, ...(normalized.effects?.glow || {}) },
      },
    };
  }

  return {
    ...normalized,
    id: typeof normalized.id === "string" ? normalized.id : crypto.randomUUID(),
    pageId: typeof normalized.pageId === "string" ? normalized.pageId : fallbackPageId,
    // Phase 5: real parent/child hierarchy replaces the old flat groupId
    // tag. `groupId` (if present) is intentionally left in the spread
    // above so migrateFlatGroupsToGroupObjects (array-level, run once at
    // load) can still read it and synthesize real group items from it;
    // validateItem itself only needs to make sure parentId is well-typed.
    parentId: typeof normalized.parentId === "string" ? normalized.parentId : null,
    x: typeof normalized.x === "number" ? normalized.x : 0,
    y: typeof normalized.y === "number" ? normalized.y : 0,
    width: typeof normalized.width === "number" && normalized.width > 0 ? normalized.width : 100,
    height: typeof normalized.height === "number" && normalized.height >= 0 ? normalized.height : 100,
    rotation: typeof normalized.rotation === "number" ? normalized.rotation : 0,
    opacity: typeof normalized.opacity === "number" ? normalized.opacity : 1,
    locked: !!normalized.locked,
    hidden: !!normalized.hidden,
    createdAt: typeof normalized.createdAt === "number" ? normalized.createdAt : now,
    updatedAt: typeof normalized.updatedAt === "number" ? normalized.updatedAt : now,
  };
}

// Phase 5: folds the old flat groupId tag (Phase 2's convenience
// multi-select marker) into real group objects with parent/child
// hierarchy — a one-time, non-breaking migration (additive, no
// schemaVersion bump, consistent with every prior phase's approach).
// Group members were never guaranteed contiguous under the old flat
// model, so migrated members are placed contiguously at the position of
// their first-encountered member — a documented, minor z-order shuffle
// limited to previously-grouped items, not a data-loss concern.
function migrateFlatGroupsToGroupObjects(items) {
  const byGroupTag = new Map();
  items.forEach((item) => {
    if (item.groupId) {
      if (!byGroupTag.has(item.groupId)) byGroupTag.set(item.groupId, []);
      byGroupTag.get(item.groupId).push(item);
    }
  });
  if (byGroupTag.size === 0) return items.map(({ groupId, ...rest }) => rest);

  const now = Date.now();
  const next = [];
  const emittedGroupTags = new Set();
  items.forEach((item) => {
    const { groupId: tag, ...rest } = item;
    if (!tag || !byGroupTag.has(tag)) {
      next.push(rest);
      return;
    }
    if (emittedGroupTags.has(tag)) return;
    emittedGroupTags.add(tag);
    const members = byGroupTag.get(tag);
    const newGroupId = crypto.randomUUID();
    members.forEach((member) => {
      const { groupId: _drop, ...memberRest } = member;
      next.push({ ...memberRest, parentId: newGroupId });
    });
    const box = unionBounds(members.map(getItemBounds));
    next.push({
      id: newGroupId,
      type: "group",
      pageId: rest.pageId,
      parentId: null,
      name: "Group",
      x: box.left,
      y: box.top,
      width: box.width,
      height: box.height,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      createdAt: now,
      updatedAt: now,
    });
  });
  return next;
}

// Phase 5: background moves from one global value to a per-page field.
// Migration copies the existing global value onto every existing page
// (non-destructive — nothing visually changes on first load).
function migratePageBackgrounds(pages, legacyGlobalBackground) {
  return pages.map((page) => ({
    background: typeof page.background === "string" ? page.background : legacyGlobalBackground || "#ffffff",
    ...page,
  }));
}

// Phase 10: every page gets its own grid/margins/safeArea/bleed/layoutGrid/
// baselineGrid settings object, additive/defaulting like every prior
// page-level migration (Phase 5's background) — no schemaVersion bump.
function migratePagePrecision(pages) {
  return pages.map((page) => ({ ...page, ...normalizePagePrecision(page) }));
}

// Phase 10: guides gain pageId/color/locked/hidden/label. A guide that
// predates this (no pageId at all) becomes a GLOBAL guide (pageId: null —
// still renders/snaps on every page, exactly matching its old behavior)
// rather than guessing which single page it "belonged" to.
//
// Ruler-dragged guides are always global now (App.jsx beginGuideDrag), so
// any pre-existing page-scoped guide here predates that and is forced to
// global too — otherwise it would be stuck on the one page it was dragged
// onto and never show up on pages added afterward.
function migrateGuides(rawGuides) {
  if (!Array.isArray(rawGuides)) return [];
  return rawGuides.map((g) => normalizeGuide(g)).filter(Boolean).map((g) => ({ ...g, pageId: null }));
}

// Recovery snapshots (Phase 7C) reference assets by the same stable IDs
// the project already uses — never binary data. Computed fresh from a
// given items array (rather than reusing the `usedAssetIds` useMemo)
// so callers reading from itemsRef.current inside a timer always get the
// truly-current set, not one captured at whatever render defined it.
function usedAssetIdsFrom(items) {
  const set = new Set();
  items.forEach((item) => {
    if (item.assetId) set.add(item.assetId);
    if (item.contentAssetId) set.add(item.contentAssetId);
  });
  return [...set];
}

function buildFallbackWorkspace() {
  const fallbackPage = {
    id: crypto.randomUUID(),
    name: "Page 1",
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    background: "#ffffff",
    ...defaultPagePrecision(),
  };
  const now = Date.now();
  // Routed through the same validator as any loaded project so the
  // starter content always has every field's safe defaults too (not just
  // whatever starterItems happened to hardcode at the time it was written).
  const fallbackItems = starterItems
    .map((item) => validateItem({ ...item, pageId: fallbackPage.id, createdAt: now, updatedAt: now }, fallbackPage.id))
    .filter(Boolean);
  return {
    pages: [fallbackPage],
    activePageId: fallbackPage.id,
    scale: 1,
    hasManualZoomOrPan: false,
    items: fallbackItems,
    guides: [],
    snapToGuides: true,
    pageNumbers: { ...DEFAULT_PAGE_NUMBERS },
    preferredUnit: undefined,
    presentationSettings: defaultPresentationSettings(),
    projectName: null,
    savedProjectId: null,
    projectKey: null,
  };
}

// Shared by loadWorkspaceState (normal boot) and recovery restoration
// (Phase 7C) — the same validate/migrate/repair pipeline either way, so a
// recovery snapshot's data is loaded exactly as safely as a normal save.
// Returns null if `parsed` isn't a usable workspace shape at all (caller
// falls back further — to .backup, a recovery snapshot, or starter
// content).
function normalizeParsedWorkspace(parsed) {
  if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length === 0) return null;
  const activePageId = parsed.pages.some((page) => page.id === parsed.activePageId)
    ? parsed.activePageId
    : parsed.pages[0].id;
  const fallbackPageId = parsed.pages[0].id;
  let items = Array.isArray(parsed.items) ? parsed.items.map((item) => validateItem(item, fallbackPageId)).filter(Boolean) : [];
  items = migrateFlatGroupsToGroupObjects(items);
  items = repairHierarchy(items);
  let pages = migratePageBackgrounds(parsed.pages, parsed.background);
  pages = migratePagePrecision(pages);
  return {
    pages,
    activePageId,
    scale: typeof parsed.scale === "number" ? parsed.scale : 1,
    hasManualZoomOrPan: true,
    items,
    guides: migrateGuides(parsed.guides),
    snapToGuides: parsed.snapToGuides ?? true,
    pageNumbers: normalizePageNumbers(parsed.pageNumbers),
    preferredUnit: isSupportedUnit(parsed.preferredUnit) ? parsed.preferredUnit : undefined,
    presentationSettings: clampPresentationSettings(parsed.presentationSettings),
    projectName: typeof parsed.projectName === "string" ? parsed.projectName : null,
    savedProjectId: parsed.savedProjectId ?? null,
    projectKey: typeof parsed.projectKey === "string" ? parsed.projectKey : null,
  };
}

// Phase 7B wraps a saved record as {schemaVersion, revision, updatedAt,
// checksum, data}; readSavedRecord verifies the checksum and returns null
// on a corrupt/absent read. Records written before Phase 7B are the raw
// {pages, items, ...} object with no wrapper — recognized by the absence
// of `data`/`schemaVersion` and used as-is.
function unwrapWorkspaceRecord(record) {
  return record.data && record.schemaVersion ? record.data : record;
}

// `storageKey`/`seedData` (Template Management Admin): the normal editor
// always calls this with WORKSPACE_STORAGE_KEY and no seed, exactly as
// before. The admin template editor calls it with a per-template draft key
// (crash-safety staging, never WORKSPACE_STORAGE_KEY — see App()'s
// `workspaceStorageKey`) and the template's own `data` as `seedData`, used
// only when no draft record exists yet for this template (first time
// opening it, or after a clean Save Draft/Publish elsewhere).
function loadWorkspaceState(storageKey = WORKSPACE_STORAGE_KEY, seedData = null) {
  const fallback = seedData ? normalizeParsedWorkspace(seedData) || buildFallbackWorkspace() : buildFallbackWorkspace();
  try {
    const primary = readSavedRecord(storageKey);
    if (primary) {
      const normalized = normalizeParsedWorkspace(unwrapWorkspaceRecord(primary));
      if (normalized) return { ...normalized, sourceRevision: primary.revision ?? null, sourceUpdatedAt: primary.updatedAt ?? null };
    }

    // Primary is missing or failed validation/checksum. If a raw value is
    // present at all, it means the primary write is CORRUPT (not just
    // "never saved") — fall back to the .backup record before giving up
    // (spec §14) rather than silently discarding it.
    const primaryRaw = localStorage.getItem(storageKey);
    if (primaryRaw) {
      const backup = readSavedRecord(`${storageKey}.backup`);
      if (backup) {
        const normalized = normalizeParsedWorkspace(unwrapWorkspaceRecord(backup));
        if (normalized) {
          return { ...normalized, sourceRevision: backup.revision ?? null, sourceUpdatedAt: backup.updatedAt ?? null, usedBackup: true };
        }
      }
    }
    return fallback;
  } catch {
    return fallback;
  }
}

// `editorMode`/`templateSession` (Template Management Admin) — everything
// below defaults to exactly today's behavior when omitted; every new
// branch these introduce is additive and gated on `editorMode === "template"`.
// See AdminApp.jsx for the caller and src/components/Admin/ for the UI.
export default function App({ editorMode = "workspace", templateSession = null } = {}) {
  // Phase 11 — brand kit context is provided by AppRoot.jsx (an ancestor
  // of App), so it's safe to consume it here directly.
  const { activeBrandKit, activeBrandKitId, refresh: refreshBrandKits } = useBrandKits();
  const { tier: subscriptionTier, canEdit, isTrialing, currentPeriodEnd, freeProjectKeys, claimFreeProject } = useSubscription();
  const { user, isGuest, signOut } = useAuth();
  const { language } = useLanguage();

  // Mirrors the itemsRef/pagesRef pattern below: several handlers that
  // consult this were memoized with empty dep arrays at mount, so a plain
  // closure over `canEdit` would go stale the moment a trial lapses mid
  // session — the ref is always current regardless of which render's
  // closure is calling it.
  const canEditRef = useRef(canEdit);
  useEffect(() => {
    canEditRef.current = canEdit;
  }, [canEdit]);

  // Runs once when the editor mounts (AppRoot's Gate only renders App once
  // signed in, so a user is always present here). syncAssetIndexFromCloud
  // repopulates the Uploads panel's list from this user's permanent
  // library if the local cache is empty/was cleared; migrateLocalAssetsToCloud
  // backs up any asset that predates this migration (or whose cloud sync
  // failed earlier) — see assetStore.js for why both are safe to re-run.
  useEffect(() => {
    syncAssetIndexFromCloud();
    migrateLocalAssetsToCloud();
  }, []);

  // Shadows the imported isEffectivelyLocked for every call site in this
  // file (all ~18 of them: drag, text/crop/table edit entry, delete/
  // duplicate/align/distribute filtering, frame drop targets...) so a
  // lapsed trial behaves like every item is locked, with zero changes to
  // those call sites. This is UX polish (dragging looks disabled, double-
  // click won't open a text cursor that silently fails to save) — the
  // actual enforcement is the canEditRef guard inside commit/commitPages/
  // commitBoth/commitGuides/updateItem below, since property-toolbar edits
  // (color/font/etc via updateItems) never consult per-item lock state.
  function isEffectivelyLocked(item, itemsById) {
    return !canEditRef.current || isEffectivelyLockedByItem(item, itemsById);
  }

  // Template Management Admin — the ONE place "which storage key does this
  // mount's autosave/initial-load use" is decided. Never WORKSPACE_STORAGE_KEY
  // in template mode, so editing a template can never read from or write to
  // the user's personal project (see constants.js's comment on this key).
  const workspaceStorageKey =
    editorMode === "template" && templateSession
      ? `${ADMIN_TEMPLATE_DRAFT_STORAGE_KEY_PREFIX}:${templateSession.templateId}`
      : WORKSPACE_STORAGE_KEY;
  const [isBrandManagerOpen, setIsBrandManagerOpen] = useState(false);
  const [isThemeDialogOpen, setIsThemeDialogOpen] = useState(false);
  const [isReplaceColorsOpen, setIsReplaceColorsOpen] = useState(false);
  const [isReplaceFontsOpen, setIsReplaceFontsOpen] = useState(false);
  const [isBrandAuditOpen, setIsBrandAuditOpen] = useState(false);

  const stageRef = useRef(null);
  const transformerRef = useRef(null);
  const canvasFrameRef = useRef(null);
  const workspaceRef = useRef(null);
  const nodesMapRef = useRef(new Map());
  const clipboardRef = useRef([]);
  // Marker written to the system clipboard on each in-app copy (see
  // copySelection / handleWindowCopy) so paste can tell it apart from
  // content copied in another app.
  const clipboardTokenRef = useRef(null);
  const internalCopyPendingRef = useRef(false);
  const pasteFallbackTimerRef = useRef(null);
  const pasteClipboardRef = useRef(null);
  const windowPasteHandlerRef = useRef(null);
  const dragOriginsRef = useRef(null);
  // iOS-only: dragBoundFunc fires on every native touchmove — up to ~120/sec
  // on a ProMotion iPhone — and each call was pushing new alignment-line/
  // distance-label state straight to React. Even with the no-op guard above
  // (setAlignmentLines etc.), showMeasurementLabels defaults on, so the
  // labels' rounded distance changes on nearly every frame, forcing a full
  // app re-render (Layers panel, sidebars, toolbar, the lot) up to 120x/sec
  // while dragging — heavy enough that Safari's WebContent process gets
  // killed mid-drag ("A problem repeatedly occurred"). High-refresh-rate
  // Android phones can fire touchmove just as fast, so this now applies to
  // any phone, not just iOS — desktop pointer input never approaches that
  // rate, so it stays untouched. Coalesce the overlay's *visual* state to a
  // lower, fixed cadence on phones only; the dragged node itself still
  // tracks the finger every frame via the imperative node.position() calls
  // in onItemDragMove, so the drag stays 1:1 with the touch — only the
  // guide-line/label overlay updates less often.
  const iosOverlayThrottleRef = useRef({ timer: null, pending: null, lastCommit: 0 });
  const IOS_OVERLAY_THROTTLE_MS = 50; // ~20/sec, well below the render cost that was crashing the tab
  // Phone drag-crash investigation — throttled so the diagnostic write
  // itself (a synchronous localStorage read+stringify+write) never runs at
  // pointer-move frequency; see recordDragDiagnostic below and
  // recoveryService.js's recordSessionDiagnostic.
  const dragDiagnosticLastWriteRef = useRef(0);
  const DRAG_DIAGNOSTIC_THROTTLE_MS = 400;
  // Phase 10 — coalesces a burst of held-down-arrow-key nudges into ONE
  // history entry (spec §55/§76/§123): each keypress live-updates items
  // immediately (so it still feels instant) and (re)starts a short idle
  // timer; only once the key is released long enough does a single commit
  // land, carrying the movable ids from the START of the burst.
  const nudgeSessionRef = useRef(null);
  const draggingGuideRef = useRef(null);
  const lineDragRef = useRef(null);
  const marqueeStartRef = useRef(null);
  const emptyLongPressTimerRef = useRef(null);
  const emptyLongPressStartRef = useRef(null);
  // Captures each selected group's bounds + line-member ids at gesture
  // start, so handleTransformEnd can carry line/arrow descendants along
  // via a computed delta (they opt out of the shared Transformer).
  const groupTransformStartRef = useRef([]);

  const initialWorkspace = useMemo(
    () => loadWorkspaceState(workspaceStorageKey, templateSession?.initialData ?? null),
    // Intentionally the initial mount's storageKey/seed only — AdminTemplateEditorRoute
    // remounts App with a fresh `key={templateId}` when switching templates
    // (see AdminApp.jsx), so this never needs to react to prop changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [items, setItems] = useState(initialWorkspace.items);
  const [selectedIds, setSelectedIds] = useState([]);
  // History snapshots capture {items, pages} together (Phase 5 widens the
  // existing items-only history so page actions — add/duplicate/delete/
  // reorder/resize/background — are undoable too; see commit/commitPages
  // below). Background is now a per-page field (page.background), not a
  // separate top-level state. Phase 7A adds per-entry metadata (type/
  // label/timestamp/affected ids), a no-op guard, and a size limit — see
  // history.js.
  const [historyState, setHistoryState] = useState(() => createHistory(initialWorkspace.items, initialWorkspace.pages, initialWorkspace.guides));
  const [projectName, setProjectName] = useState(initialWorkspace.projectName || "My Design");
  // Which entry in the personal "My Projects" store (savedProjectsService.js)
  // the live workspace is currently linked to, if any — null means the
  // workspace has never been saved as a named project (or was created via
  // "New design"/a template, which never link one). Persisted through
  // autosave/reload via buildCurrentProjectData/normalizeParsedWorkspace so
  // "Save project" keeps updating the SAME record across sessions instead
  // of silently starting a fresh one every reload.
  const [savedProjectId, setSavedProjectId] = useState(initialWorkspace.savedProjectId ?? null);
  // Stable id of the design being edited, independent of whether it's been
  // saved to My Projects — what the free plan's 2-project allowance counts
  // (functions/freeProjects.js). New designs/templates get a fresh key;
  // reopening a saved project or restoring a version keeps its key.
  const [projectKey, setProjectKey] = useState(
    () => initialWorkspace.projectKey || (initialWorkspace.savedProjectId ? `saved-${initialWorkspace.savedProjectId}` : crypto.randomUUID())
  );
  const [savedProjects, setSavedProjects] = useState([]);
  // Free plan: FREE_PROJECT_LIMIT projects save/print without the
  // watermark (functions/freeProjects.js). null = paid plan or guest.
  const freeProjectStatus =
    subscriptionTier !== "free" || isGuest
      ? null
      : freeProjectKeys.includes(projectKey)
        ? { kind: "claimed", used: freeProjectKeys.length, limit: FREE_PROJECT_LIMIT }
        : freeProjectKeys.length < FREE_PROJECT_LIMIT
          ? { kind: "available", used: freeProjectKeys.length, limit: FREE_PROJECT_LIMIT }
          : { kind: "usedUp", used: freeProjectKeys.length, limit: FREE_PROJECT_LIMIT };
  const [status, setStatus] = useState("");
  // Centralized autosave's reported status (Phase 7B) — see autosaveRef
  // below, the single source of truth for what gets written to
  // WORKSPACE_STORAGE_KEY. Distinct from `status` above (a transient toast
  // message for one-off actions like manual Save/Load).
  const [saveStatus, setSaveStatus] = useState({ status: SAVE_STATUS.SAVED, lastSavedAt: null, lastError: null });
  // Set only when local storage is estimated >90% full (spec §12) — checked
  // on save failure and manual Save, never polled.
  const [storageWarning, setStorageWarning] = useState(null);
  // Phase 7C recovery — null unless the startup comparison finds a
  // recovery snapshot worth offering. `null` reason means no dialog.
  const [recoveryOffer, setRecoveryOffer] = useState(null);
  // Phone drag-crash investigation — whatever recordSessionDiagnostic last
  // wrote before the prior session died uncleanly, surfaced read-only in
  // RecoveryDialog so a phone with no devtools can still screenshot it.
  const [crashDiagnostic, setCrashDiagnostic] = useState(null);
  const [isRecoveryCenterOpen, setIsRecoveryCenterOpen] = useState(false);
  const [recoverySnapshots, setRecoverySnapshots] = useState([]);

  // Phase 7D project import/export — kept distinct from saveStatus (spec
  // §40): exporting a file or opening the import dialog says nothing
  // about whether the LOCAL project is saved.
  const [exportDialogStage, setExportDialogStage] = useState(null); // null = closed
  const [exportError, setExportError] = useState(null);
  // Phase 9 — design export (PNG/JPEG/PDF/SVG), fully distinct from the
  // .canvasproject package export dialog state directly above.
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [exportDialogFormat, setExportDialogFormat] = useState(null);
  const [isMockupPreviewOpen, setIsMockupPreviewOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [importStage, setImportStage] = useState("idle");
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState(null);
  const [importProgress, setImportProgress] = useState(null);

  // Phase 7E — local version history + Project Safety. Separate from
  // undo/redo, autosave, recovery snapshots, and exported packages.
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);
  const [versions, setVersions] = useState([]);
  const [isProjectSafetyOpen, setIsProjectSafetyOpen] = useState(false);
  const [validationReport, setValidationReport] = useState(null);
  const [isValidating, setIsValidating] = useState(false);
  const [unusedAssetInfo, setUnusedAssetInfo] = useState(null);
  const [storageEstimate, setStorageEstimate] = useState(null);
  const [isCleaning, setIsCleaning] = useState(false);

  // Phase 8 — templates + reusable pages/sections. Separate from version
  // history/recovery (spec: templates never carry undo/redo, recovery
  // snapshots, or version records).
  const [isTemplateBrowserOpen, setIsTemplateBrowserOpen] = useState(false);
  // Local (IndexedDB, this browser only) published "project" templates,
  // plus the live Firestore mirror of every admin-published template from
  // ANY browser (see firestoreTemplates.js) — merged below into the one
  // list every consumer (HomePage, TemplateBrowser) reads, so an admin's
  // publish/edit/unpublish shows up here automatically, no refresh needed.
  const [localTemplateSummaries, setLocalTemplateSummaries] = useState([]);
  const [cloudTemplateSummaries, setCloudTemplateSummaries] = useState([]);
  const templateSummaries = useMemo(() => {
    const merged = new Map(cloudTemplateSummaries.map((t) => [t.id, t]));
    localTemplateSummaries.forEach((t) => {
      // Built-ins are re-seeded fresh (default order/status, stable
      // `builtin-${builtInKey}` id — templateService.js) into every
      // browser's own local IndexedDB independently. Once the admin has
      // published a cloud override for one (reorder/unpublish/delete), that
      // override must win here; only a non-built-in's LOCAL copy (this
      // browser's own draft/edit in progress) should ever take precedence
      // over what's mirrored to Firestore.
      if (t.builtIn && merged.has(t.id)) return;
      merged.set(t.id, t); // local wins on id collision (this browser's own freshest copy)
    });
    // Admin-controlled display order (templateService.reorderTemplates) —
    // missing sortOrder (pre-migration records) sorts last, tie-broken by
    // recency, matching this list's behavior before manual ordering existed.
    return Array.from(merged.values()).sort((a, b) => {
      const aOrder = typeof a.sortOrder === "number" ? a.sortOrder : Number.MAX_SAFE_INTEGER;
      const bOrder = typeof b.sortOrder === "number" ? b.sortOrder : Number.MAX_SAFE_INTEGER;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return b.updatedAt - a.updatedAt;
    });
  }, [localTemplateSummaries, cloudTemplateSummaries]);
  const [reusablePages, setReusablePages] = useState([]);
  const [reusableSections, setReusableSections] = useState([]);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [isSaveAsTemplateOpen, setIsSaveAsTemplateOpen] = useState(false);
  const [deleteTemplateTarget, setDeleteTemplateTarget] = useState(null);
  const [saveTemplateError, setSaveTemplateError] = useState(null);

  // Landing page (Home) — shown before the canvas in normal workspace mode
  // so picking a design is a real first step, not skippable. Never shown
  // in template-editing mode (AdminApp already put the user on a specific
  // template; there's nothing to "pick").
  //
  // Skipped when the PRIOR session ended uncleanly (see recoveryService's
  // wasPriorSessionUnclean — reads the still-unoverwritten marker from
  // before markSessionOpen's later effect runs). Otherwise a mid-edit
  // Safari memory-pressure reload (the "add stuff and it crashes" class of
  // bug elsewhere in canvasPixelBudget.js/useImageElement.js) drops the
  // user straight onto this HomePage gate on the next boot — and because
  // it's an early return above the rest of the tree, RecoveryDialog never
  // even mounts to offer restoring what was lost. It reads like "the app
  // just kicked me back to the main page" with no crash message and no way
  // back in, instead of the real WebKit reload it actually was. Landing in
  // the workspace instead lets the normal recovery-offer flow do its job.
  const [showHomePage, setShowHomePage] = useState(() => editorMode === "workspace" && !wasPriorSessionUnclean());

  useEffect(() => {
    if (editorMode === "workspace") refreshTemplateLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "My Projects" (personal saved projects) is a workspace-only concept —
  // an admin's template-draft session (editorMode:"template") never touches
  // the personal saved-projects store, same guard as createRecoverySnapshotNow.
  useEffect(() => {
    if (editorMode === "workspace") refreshSavedProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live admin-published template gallery (workspace mode only — the admin's
  // own template-editing session, editorMode:"template", has no use for it).
  // Strips `data`/`checksum` to match listTemplateSummaries()'s summary
  // shape; handleSelectTemplate fetches the full cloud record on demand.
  useEffect(() => {
    if (editorMode !== "workspace") return undefined;
    const unsubscribe = subscribeToPublishedTemplates(
      (cloudTemplates) => {
        setCloudTemplateSummaries(cloudTemplates.map(({ data, checksum, ...meta }) => meta));
      },
      (error) => console.error("Live template sync failed:", error)
    );
    return unsubscribe;
  }, [editorMode]);

  const [pages, setPages] = useState(initialWorkspace.pages);
  const [activePageId, setActivePageId] = useState(initialWorkspace.activePageId);
  const [scale, setScale] = useState(initialWorkspace.scale);
  const [hasManualZoomOrPan, setHasManualZoomOrPan] = useState(initialWorkspace.hasManualZoomOrPan);
  const [isResizeOpen, setIsResizeOpen] = useState(false);
  const [isExportAnimationOpen, setIsExportAnimationOpen] = useState(false);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  // The iOS/Android apps never offer purchases (App Store / Play rules for
  // payments outside in-app purchase): subscriptions are bought on the
  // website and simply unlock here after login. Every upgrade prompt goes
  // through this, so in the apps those buttons don't render at all.
  const [isAccountRequiredOpen, setIsAccountRequiredOpen] = useState(false);
  const openPricing = isMobileApp ? undefined : isGuest ? () => setIsAccountRequiredOpen(true) : () => setIsPricingOpen(true);

  // Guests (no account) can design but not save, export, print or share.
  // Returns true when it blocked the action (and showed the sign-up prompt).
  function requireAccount() {
    if (!isGuest) return false;
    setIsAccountRequiredOpen(true);
    return true;
  }

  // Apps send people to the website to sign up; on the website itself the
  // guest session ends and the sign-up screen opens (AppRoot reads ?signup).
  async function handleGuestSignUp() {
    if (isMobileApp) {
      // Capacitor opens off-app navigations in the system browser.
      window.location.href = "https://vaycona.com/?signup=1";
    } else if (isNativeApp) {
      window.open("https://vaycona.com/?signup=1", "_blank");
    } else {
      await signOut();
      window.location.assign("/?signup=1");
    }
  }

  async function handleGuestLogIn() {
    setIsAccountRequiredOpen(false);
    autosaveRef.current.flush();
    await signOut();
    if (!isNativeApp) window.location.assign("/?login=1");
  }
  const [isBusinessInfoOpen, setIsBusinessInfoOpen] = useState(false);
  // Client Personalization (Business plan) — editor side panel + dashboard.
  // The server re-checks the plan on every publish/manage call; this only
  // decides whether to show the tools or the locked/upgrade state.
  const [isPersonalizationOpen, setIsPersonalizationOpen] = useState(false);
  const [isPersonalizationDashboardOpen, setIsPersonalizationDashboardOpen] = useState(false);
  const hasBusinessPersonalization = !isGuest && subscriptionTier === "business" && canEdit;
  const personalizationBlockedReason = isGuest ? "guest" : subscriptionTier === "business" ? "payment" : "upgrade";
  const [editingChartId, setEditingChartId] = useState(null);
  const [chartStyleOpenRequest, setChartStyleOpenRequest] = useState(0);

  // Table cell-edit mode — parallel in shape to editingTextId/croppingItemId
  // above: the table stays selected (selectedIds still holds its id) while
  // editingTableId is set, and a separate cell-range selection layer opens
  // up on top (spec §5/§43). activeTableCell tracks which single cell (if
  // any) currently has its DOM contentEditable overlay mounted for typing.
  const [editingTableId, setEditingTableId] = useState(null);
  const [tableCellSelection, setTableCellSelection] = useState(null);
  const [activeTableCell, setActiveTableCell] = useState(null);
  const tableCellClipboardRef = useRef(null);

  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [isShiftDown, setIsShiftDown] = useState(false);
  const [isAltDown, setIsAltDown] = useState(false);
  const [cursorPos, setCursorPos] = useState(null);
  const [marquee, setMarquee] = useState(null);
  // Explicit, centralized "what's happening right now" signal — additive
  // alongside the existing per-gesture refs (dragOriginsRef etc, which keep
  // doing their own bookkeeping), set at the start/end of each gesture
  // rather than inferred from scattered booleans. Panning is tracked
  // separately inside Workspace.jsx, since it's fully self-contained there.
  const [interactionMode, setInteractionMode] = useState("idle");
  const [rotationAngle, setRotationAngle] = useState(0);

  // Brush tool state. Active only while activeSidebarSection === "brush"
  // (see handleStageMouseDown) — draw/erase are a continuous canvas mode,
  // not a one-shot "add" like the other panels, so they don't live in the
  // items array until a stroke/erase gesture actually finishes.
  const [brushColor, setBrushColor] = useState("#111827");
  const [brushSize, setBrushSize] = useState(8);
  const [brushMode, setBrushMode] = useState("draw"); // "draw" | "erase"
  const [liveStroke, setLiveStroke] = useState(null); // { points: [x1,y1,x2,y2,...] } while drawing
  const [erasePreviewIds, setErasePreviewIds] = useState(() => new Set()); // hidden immediately, deleted on release
  const [isEyedropperActive, setIsEyedropperActive] = useState(false);
  const brushDrawingRef = useRef(false);
  const brushPointsRef = useRef([]);
  const eraseDrawingRef = useRef(false);
  const pendingEraseIdsRef = useRef(new Set());

  const [guides, setGuides] = useState(initialWorkspace.guides);
  const [snapToGuides, setSnapToGuides] = useState(initialWorkspace.snapToGuides);
  const [pageNumbers, setPageNumbers] = useState(initialWorkspace.pageNumbers || DEFAULT_PAGE_NUMBERS);
  const [alignmentLines, setAlignmentLinesRaw] = useState({ vertical: [], horizontal: [] });
  const [equalSpacing, setEqualSpacingRaw] = useState({ horizontal: null, vertical: null });
  const [distanceLabels, setDistanceLabelsRaw] = useState([]);
  // dragBoundFunc reports these on every pointer move. A fresh-but-equal
  // value is a new object, so React re-rendered this whole component (and
  // reconciled every canvas node) each frame even when nothing changed —
  // heavy enough on an iPhone to contribute to Safari killing the tab
  // mid-drag. Keep the previous state when the content is identical.
  const setAlignmentLines = useCallback((next) => setAlignmentLinesRaw((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next)), []);
  const setEqualSpacing = useCallback((next) => setEqualSpacingRaw((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next)), []);
  const setDistanceLabels = useCallback((next) => setDistanceLabelsRaw((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next)), []);

  // Phase 10 — precision layout tools. `preferredUnit` is durable PROJECT
  // state (spec §6/§69), persisted like scale/guides; `precisionPrefs` is
  // application-level (spec §69's other category — ruler/smart-guide
  // visibility, snap sensitivity, nudge increments, measurement-label
  // visibility, default unit), loaded once from its own localStorage key
  // (see precisionPreferences.js) and never round-tripped through the
  // project file. Per-page grid/margins/safeArea/bleed/layoutGrid/
  // baselineGrid settings live ON the page object itself (see
  // precisionDefaults.js) — already durable and already undoable for free
  // via the existing pages/commitPages machinery, no new plumbing needed.
  const [preferredUnit, setPreferredUnit] = useState(initialWorkspace.preferredUnit || DEFAULT_UNIT);
  // Phase 12 — presentation settings (autoplay/loop/speed/navigation mode)
  // are durable project data (spec §3) but, like preferredUnit above,
  // aren't part of undo history — changing them is a view/behavior
  // preference, not a content edit.
  const [presentationSettings, setPresentationSettings] = useState(
    () => clampPresentationSettings(initialWorkspace.presentationSettings) || defaultPresentationSettings()
  );
  const presentationSettingsRef = useRef(presentationSettings);
  presentationSettingsRef.current = presentationSettings;
  const { reducedMotion, override: reducedMotionOverride, setOverride: setReducedMotionOverride } = useReducedMotion();
  // Runtime-only editor preview state (spec §3/§56/§57 — never serialized,
  // never part of history/autosave). A single playbackService engine drives
  // BOTH the Timeline's playhead and any in-canvas page preview — see spec
  // §43 "one playback loop drives the current preview".
  const [previewTimeMs, setPreviewTimeMs] = useState(0);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [animationPanelOpen, setAnimationPanelOpen] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const previewEngineRef = useRef(null);
  if (!previewEngineRef.current) {
    previewEngineRef.current = createPlaybackEngine({
      duration: DEFAULT_PAGE_DURATION_MS,
      onTick: (t) => setPreviewTimeMs(t),
      onEnded: () => setIsPreviewPlaying(false),
      loop: false,
    });
  }
  useEffect(() => () => previewEngineRef.current?.destroy(), []);
  const [precisionPrefs, setPrecisionPrefs] = useState(() => loadPrecisionPrefs());
  const [selectedGuideId, setSelectedGuideId] = useState(null);
  const [isGuideManagerOpen, setIsGuideManagerOpen] = useState(false);
  const [isPrecisionSettingsOpen, setIsPrecisionSettingsOpen] = useState(false);
  const activeUnit = preferredUnit || precisionPrefs.defaultUnit;
  const [contextMenu, setContextMenu] = useState(null);

  const [activeSidebarSection, setActiveSidebarSection] = useState(null);

  // Leaving the brush panel mid-gesture (clicking another sidebar section,
  // undo/redo, etc.) should abandon whatever in-progress stroke/erase was
  // live rather than leave it stuck — nothing has been committed yet at
  // this point, so there's nothing to finalize, just clear the preview.
  useEffect(() => {
    if (activeSidebarSection === "brush") return;
    brushDrawingRef.current = false;
    brushPointsRef.current = [];
    setLiveStroke(null);
    eraseDrawingRef.current = false;
    pendingEraseIdsRef.current = new Set();
    setErasePreviewIds(new Set());
    setIsEyedropperActive(false);
  }, [activeSidebarSection]);

  const breakpoint = useBreakpoint();
  const { isCompact } = breakpoint;
  const isPhone = breakpoint.isMobile;
  const hasSelection = selectedIds.length > 0;
  // A plain tap-select no longer force-opens the full Edit panel here — it
  // shows SelectionToolbar's small floating popup above the element instead
  // (see SelectionToolbar.jsx), matching desktop. The bottom bar's Edit
  // button still opens the full panel on demand (see its onToggleEdit), and
  // entering text-edit/crop/etc. still opens it directly (see the
  // propertiesToolbarElement render condition below). Deselecting still
  // closes it — only on an actual selection → no-selection change (not
  // when isPhone flickers during a rotation), and not when the panel was
  // opened with nothing selected: then deselecting returns to the canvas
  // options the user asked for.
  const hadSelectionRef = useRef(hasSelection);
  const mobileEditForCanvasRef = useRef(false);
  useEffect(() => {
    const hadSelection = hadSelectionRef.current;
    hadSelectionRef.current = hasSelection;
    if (isPhone && hadSelection && !hasSelection && !mobileEditForCanvasRef.current) setMobileEditOpen(false);
  }, [isPhone, hasSelection]);
  const { hasCoarsePointer } = usePointerCapability();
  useEffect(() => {
    document.documentElement.classList.toggle("touch-input", hasCoarsePointer);
  }, [hasCoarsePointer]);


  // Inline text-edit mode — parallel to selectedIds (the item stays
  // selected while its edit-mode id is set), see enterTextEdit/exitTextEdit.
  const [editingTextId, setEditingTextId] = useState(null);
  // Which list type (bullet/numbered/null) the text caret currently sits
  // inside, kept in sync by TextEditOverlay while editing — backs
  // TextListMenu's active-state indicator (see onSelectionListStateChange
  // below); reset whenever edit mode isn't active so a stale value never
  // lingers once the overlay unmounts.
  const [activeListType, setActiveListType] = useState(null);
  const pendingCaretPointRef = useRef(null);
  const overlayRef = useRef(null);
  const [copiedTextStyle, setCopiedTextStyle] = useState(null);

  // Group "entry" (drill-down) state — parallel in shape to editingTextId.
  // See hierarchy.js's resolveClickSelection for the exact click model.
  const [enteredGroupId, setEnteredGroupId] = useState(null);

  // Crop mode (Phase 6) — parallel in shape to editingTextId/enteredGroupId.
  // A snapshot of the crop value at entry is kept so Cancel can restore it
  // exactly without needing an undo step (only Apply commits to history).
  const [croppingItemId, setCroppingItemId] = useState(null);
  const cropEntrySnapshotRef = useRef(null);

  // Image Fill position/zoom drag mode — parallel in shape to crop mode
  // above: entry snapshots the pre-gesture fillImage so Cancel can restore
  // it without an undo step, live drag/zoom (ImageFillOverlay.jsx) calls
  // updateItem(...,false), and a single commit lands the whole gesture as
  // one history entry.
  const [imageFillEditItemId, setImageFillEditItemId] = useState(null);
  const imageFillEntrySnapshotRef = useRef(null);

  // Fade (opacity mask) on-canvas edit mode — parallel in shape to crop
  // mode above: entry snapshots the pre-gesture opacityMask so Cancel can
  // restore it without an undo step, live handle drags (FadeOverlay.jsx)
  // call updateItem(...,false), and a single commit lands the whole
  // gesture as one history entry.
  const [fadeEditItemId, setFadeEditItemId] = useState(null);
  const fadeEntrySnapshotRef = useRef(null);

  // Grab It on-canvas mode — parallel in shape to crop/fade/image-fill
  // above, but simpler: nothing on the source item is mutated live (hover/
  // click only READ detected regions), so there's no entry snapshot to
  // restore on exit. Detection itself (regions, cache, settings, hover
  // state) lives in useGrabIt below, not here.
  const [grabItEditItemId, setGrabItEditItemId] = useState(null);
  // Phone layout (see useBreakpoint's `isMobile`): the properties row and the
  // View panel only show when asked for, instead of always sitting on screen.
  const [mobileEditOpen, setMobileEditOpen] = useState(false);
  useEffect(() => {
    if (!mobileEditOpen) mobileEditForCanvasRef.current = false;
  }, [mobileEditOpen]);
  // The "..." page-thumbnail strip under the canvas: hidden until asked for,
  // and closed again as soon as the user starts editing the canvas.
  const [pageStripOpen, setPageStripOpen] = useState(false);
  const isEditingCanvas = Boolean(
    hasSelection || mobileEditOpen || editingTextId || croppingItemId || imageFillEditItemId || fadeEditItemId || grabItEditItemId
  );
  useEffect(() => {
    if (isEditingCanvas) setPageStripOpen(false);
  }, [isEditingCanvas]);
  // True while a phone preview drag is in flight (hides the selection pill).
  const [phoneDragging, setPhoneDragging] = useState(false);
  // Touch screens (phone/tablet): the floating SelectionToolbar only shows
  // after one long press on an object, not on every tap. It closes again
  // once the selection changes. `touchToolbarIdsRef` holds the selection it
  // was opened for (null right after opening, until that's known).
  const [touchToolbarOpen, setTouchToolbarOpen] = useState(false);
  const touchToolbarIdsRef = useRef(null);
  const objectLongPressTimerRef = useRef(null);
  const objectLongPressStartRef = useRef(null);
  // Set when a long press opened the toolbar, so the tap that ends that
  // same press doesn't also count as a (re)select.
  const objectLongPressFiredRef = useRef(false);
  useEffect(() => {
    if (!touchToolbarOpen) return;
    const key = selectedIds.join(",");
    if (touchToolbarIdsRef.current === null) touchToolbarIdsRef.current = key;
    else if (key !== touchToolbarIdsRef.current) setTouchToolbarOpen(false);
  }, [selectedIds, touchToolbarOpen]);
  const lastPhoneDragEndRef = useRef(0);
  // Fingers currently on screen (phone) — see handleTransformStart.
  const phoneTouchCountRef = useRef(0);
  const [mobileViewOpen, setMobileViewOpen] = useState(false);
  const [grabItExtracting, setGrabItExtracting] = useState(false);

  // One-way "please open" signal for the Shape fill panel (ShapePropertiesBar
  // owns isColorPanelOpen locally, toggled by its own swatch button) — the
  // floating SelectionToolbar's "Shape fill" button lives outside that
  // component, so rather than lifting the panel's full open/closed state
  // here, it just bumps this counter; ShapePropertiesBar watches it and
  // opens the panel whenever it changes. Starts at 0 (falsy) so the effect
  // never fires on mount, only on a real click.
  const [shapeFillOpenRequest, setShapeFillOpenRequest] = useState(0);

  // Tracks the async remove-background job (triggered from the right-click
  // context menu) so the menu can show a busy state and a stray second
  // click can't kick off a duplicate job for the same item.
  const [removingBackgroundId, setRemovingBackgroundId] = useState(null);

  const activePage = pages.find((page) => page.id === activePageId) || pages[0];
  // Print Layout (greeting cards): the card-level view of this project's
  // panel pages, or null for an ordinary design. See print/cardProject.js.
  const cardProject = useMemo(() => getCardProject(pages), [pages]);
  const [isCardPrintOpen, setIsCardPrintOpen] = useState(false);
  const [isCardPreviewOpen, setIsCardPreviewOpen] = useState(false);
  // Static (animation-resolved) items for the card dialogs — memoized so
  // their panel previews only re-render when content actually changes.
  const cardDialogItems = useMemo(
    () => (cardProject && (isCardPrintOpen || isCardPreviewOpen) ? resolveStaticExportItems(items, pages) : null),
    [cardProject, isCardPrintOpen, isCardPreviewOpen, items, pages]
  );
  // Label sheets: the sheet-level view of this project's label pages, or
  // null. See print/labelProject.js.
  const labelSheet = useMemo(() => getLabelSheetProject(pages), [pages]);
  const [isLabelPickerOpen, setIsLabelPickerOpen] = useState(false);
  const [isBookPickerOpen, setIsBookPickerOpen] = useState(false);
  const [isLabelPrintOpen, setIsLabelPrintOpen] = useState(false);
  const [isLabelMapOpen, setIsLabelMapOpen] = useState(true);
  const labelDialogItems = useMemo(
    () => (labelSheet && isLabelPrintOpen ? resolveStaticExportItems(items, pages) : null),
    [labelSheet, isLabelPrintOpen, items, pages]
  );
  const activeLabelIndex = labelSheet && labelSheet.pageIds.has(activePage?.id) && labelSheet.mode === "individual" ? activePage.printLayout.labelIndex : null;
  // Background is a per-page field now (Phase 5) — kept as a same-named
  // local so every existing consumer (CanvasPropertiesBar, BackgroundsPanel)
  // keeps working with zero prop-shape changes.
  const background = activePage?.background ?? "#ffffff";

  // Ref mirrors so the handlers passed to the memoized DesignNode (below)
  // can stay referentially stable via useCallback([]) while still reading
  // live values every drag frame.
  const itemsRef = useRef(items);
  const pagesRef = useRef(pages);
  const activePageRef = useRef(activePage);
  const activePageIdRef = useRef(activePageId);
  const guidesRef = useRef(guides);
  const snapToGuidesRef = useRef(snapToGuides);
  const pageNumbersRef = useRef(pageNumbers);
  const preferredUnitRef = useRef(preferredUnit);
  const precisionPrefsRef = useRef(precisionPrefs);
  const selectedIdsRef = useRef(selectedIds);
  const scaleRef = useRef(scale);
  const isAltDownRef = useRef(isAltDown);
  const editingTextIdRef = useRef(editingTextId);
  const enteredGroupIdRef = useRef(enteredGroupId);
  const croppingItemIdRef = useRef(croppingItemId);
  const imageFillEditItemIdRef = useRef(imageFillEditItemId);
  const fadeEditItemIdRef = useRef(fadeEditItemId);
  const grabItEditItemIdRef = useRef(grabItEditItemId);
  const grabItExtractingRef = useRef(grabItExtracting);
  const editingTableIdRef = useRef(editingTableId);
  const tableCellSelectionRef = useRef(tableCellSelection);
  const interactionModeRef = useRef(interactionMode);
  const projectNameRef = useRef(projectName);
  const savedProjectIdRef = useRef(savedProjectId);
  const projectKeyRef = useRef(projectKey);
  // Mirrors historyState, but also updated SYNCHRONOUSLY by commit/
  // commitPages/commitBoth/undo/redo (not just after render, like the
  // mirrors above) — needed so a flush-then-undo happening in the same
  // event-handler tick (e.g. Cmd+Z while still inside an active text edit,
  // see useKeyboardShortcuts wiring below) sees the just-flushed entry
  // rather than the previous render's stale index.
  const historyStateRef = useRef(historyState);
  itemsRef.current = items;
  pagesRef.current = pages;
  activePageRef.current = activePage;
  activePageIdRef.current = activePageId;
  projectNameRef.current = projectName;
  savedProjectIdRef.current = savedProjectId;
  projectKeyRef.current = projectKey;
  guidesRef.current = guides;
  snapToGuidesRef.current = snapToGuides;
  pageNumbersRef.current = pageNumbers;
  preferredUnitRef.current = preferredUnit;
  precisionPrefsRef.current = precisionPrefs;
  selectedIdsRef.current = selectedIds;
  scaleRef.current = scale;
  isAltDownRef.current = isAltDown;
  editingTextIdRef.current = editingTextId;
  enteredGroupIdRef.current = enteredGroupId;
  croppingItemIdRef.current = croppingItemId;
  imageFillEditItemIdRef.current = imageFillEditItemId;
  fadeEditItemIdRef.current = fadeEditItemId;
  grabItEditItemIdRef.current = grabItEditItemId;
  grabItExtractingRef.current = grabItExtracting;
  editingTableIdRef.current = editingTableId;
  tableCellSelectionRef.current = tableCellSelection;
  interactionModeRef.current = interactionMode;

  // Phase 10 — application-level precision prefs persist to their own
  // localStorage key (never the project file) on every change, mirroring
  // recentColorsContext.jsx's own small-preference pattern rather than
  // going through the autosave service.
  useEffect(() => {
    savePrecisionPrefs(precisionPrefs);
  }, [precisionPrefs]);

  // Every assetId/contentAssetId currently referenced anywhere in the
  // project (all pages, not just the active one) — backs the Uploads
  // panel's "warn before removing a used asset" behavior (spec §5).
  const usedAssetIds = useMemo(() => {
    const set = new Set();
    items.forEach((item) => {
      if (item.assetId) set.add(item.assetId);
      if (item.contentAssetId) set.add(item.contentAssetId);
    });
    return set;
  }, [items]);

  // One-time, async, non-undoable bookkeeping pass (mirrors the existing
  // migrateFlatGroupsToGroupObjects/migratePageBackgrounds philosophy) that
  // converts any pre-Phase-6 data-URL image (`item.src` / `item.contentSrc`)
  // into a real IndexedDB asset, and legacy inset-shaped crops into the new
  // crop model. Can't run synchronously in loadWorkspaceState() like the
  // other migrations because IndexedDB access is inherently async.
  useEffect(() => {
    let cancelled = false;
    async function migrateLegacySrc(dataUrl, name) {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      return putAsset(blob, { name: name || "Untitled image", sourceType: "duplicate" });
    }
    async function run() {
      const current = itemsRef.current;
      const legacyImages = current.filter((it) => it.type === "image" && it.src && !it.assetId);
      const legacyFrames = current.filter((it) => it.type === "frame" && it.contentSrc && !it.contentAssetId);
      if (legacyImages.length === 0 && legacyFrames.length === 0) return;

      const updatesById = new Map();
      for (const item of legacyImages) {
        const meta = await migrateLegacySrc(item.src, item.name);
        if (cancelled) return;
        if (meta.id) {
          const looksLegacyCrop = item.crop && typeof item.crop === "object" && ("top" in item.crop || "left" in item.crop);
          updatesById.set(item.id, {
            assetId: meta.id,
            src: undefined,
            crop: looksLegacyCrop ? legacyInsetsToCropRect(item.crop) : normalizeCrop(item.crop),
          });
        }
      }
      for (const item of legacyFrames) {
        const meta = await migrateLegacySrc(item.contentSrc, item.name);
        if (cancelled) return;
        if (meta.id) updatesById.set(item.id, { contentAssetId: meta.id, contentSrc: undefined });
      }
      if (cancelled || updatesById.size === 0) return;
      setItems((prev) => prev.map((it) => (updatesById.has(it.id) ? { ...it, ...updatesById.get(it.id) } : it)));
    }
    run();
    return () => {
      cancelled = true;
    };
    // Runs once at mount, like the other load-time migrations — items can
    // change afterward for many unrelated reasons that shouldn't re-trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One-time built-in template seed check (Phase 8, spec §42) — cheap
  // (an IndexedDB read + a localStorage version flag), never reseeds
  // duplicates, and never blocks the editor becoming interactive.
  useEffect(() => {
    // Refresh once seeding lands so newly added built-ins (e.g. a seed
    // version bump) show up without a reload — the mount-time
    // refreshTemplateLists above usually runs before seeding finishes.
    ensureBuiltInTemplatesSeeded().then(() => {
      if (editorMode === "workspace") refreshTemplateLists();
    });
  }, []);

  // Centralized autosave service (Phase 7B) — the single writer of the
  // workspace record; nothing else in this file calls
  // localStorage.setItem(WORKSPACE_STORAGE_KEY, ...) directly. Created
  // once (lazy ref init, not useMemo — must never be recreated) with a
  // `serialize` closure that reads refs, not render-scope state, since
  // it's called later from a timer, not from this render.
  const autosaveRef = useRef(null);
  if (!autosaveRef.current) {
    autosaveRef.current = createAutosaveService({
      storageKey: workspaceStorageKey,
      schemaVersion: PROJECT_SCHEMA_VERSION,
      debounceMs: AUTOSAVE_DEBOUNCE_MS,
      serialize: () => buildCurrentProjectData(),
      onStatusChange: (next) => {
        setSaveStatus(next);
        // Recovery snapshots/quota warnings are a workspace-only concern —
        // the admin template editor has its own durability (this same
        // autosave service, just pointed at a per-template draft key
        // above) and its own explicit Save Draft/Publish commit point;
        // see templateSession handling further down this file.
        if (editorMode !== "workspace") return;
        // On-demand only (spec §12) — checked right when a failure makes
        // quota relevant, not polled continuously.
        if (next.status === SAVE_STATUS.ERROR) {
          checkStorageQuota().then((estimate) => {
            if (estimate && estimate.percentUsed > 0.9) setStorageWarning(estimate);
          });
          // A failed normal save should create or preserve a recovery
          // snapshot (spec §6) — the autosave service itself stays
          // unaware of recovery; this is the integration boundary.
          createRecoverySnapshotNow("save-failure");
        } else if (next.status === SAVE_STATUS.SAVED) {
          // Successful autosave makes equivalent periodic snapshots
          // redundant (spec §6/§21) — best-effort, never blocks anything.
          removeObsoleteSnapshots(buildCurrentProjectData()).catch(() => {});
        }
      },
    });
  }

  // Skips the very first run (the state that just LOADED isn't a new,
  // unsaved change) — every run after that schedules a debounced save.
  const isFirstAutosaveRunRef = useRef(true);
  useEffect(() => {
    if (isFirstAutosaveRunRef.current) {
      isFirstAutosaveRunRef.current = false;
      return;
    }
    // historyState changes exactly once per committed transaction (and on
    // undo/redo) — see history.js's no-op guard — so this already follows
    // "save after a committed change", not every keystroke/drag frame
    // (spec §4/§5). guides are now PART of historyState (Phase 10) but are
    // listed again here defensively; snapToGuides/scale/activePageId/
    // preferredUnit aren't part of undo history but are still persisted
    // project/view state.
    autosaveRef.current.scheduleSave();
  }, [historyState, guides, snapToGuides, pageNumbers, scale, activePageId, preferredUnit, presentationSettings]);

  // Best-effort — most browsers don't await async work in `beforeunload`,
  // but a pending localStorage write is synchronous, so flushing here
  // reliably lands the newest state if a save was still debouncing.
  useEffect(() => {
    function handleBeforeUnload(event) {
      const wasPending = autosaveRef.current.getStatus().dirty;
      autosaveRef.current.flush();
      const status = autosaveRef.current.getStatus();
      if (wasPending && status.status === SAVE_STATUS.ERROR) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Commits any active compatible edit, then flushes/forces an immediate
  // save — used by the toolbar's Save control, Cmd/Ctrl+S, and (below)
  // failure Retry. Crop mode is left alone: forcing an Apply as a save
  // side effect would be a surprising, unrequested edit (spec §14).
  function saveNow() {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    autosaveRef.current.saveNow();
    checkStorageQuota().then((estimate) => {
      if (estimate && estimate.percentUsed > 0.9) setStorageWarning(estimate);
    });
  }

  function retrySave() {
    autosaveRef.current.retry();
  }

  // --- Phase 7C: crash recovery ---
  // Separate from autosave (above) on purpose — creating/restoring a
  // snapshot here never touches WORKSPACE_STORAGE_KEY directly and never
  // changes the Phase 7B save-status label by itself.

  const sessionIdRef = useRef(null);
  const snapshotCommitCounterRef = useRef(0);
  const COMMIT_SNAPSHOT_THRESHOLD = 20;
  const PERIODIC_SNAPSHOT_INTERVAL_MS = 45000;

  // Best-effort safety net — a failure here must never surface as an
  // editor error or interrupt anything else in progress.
  // Single source for "the current committed project as a plain data
  // object" — used by autosave's serializer, recovery snapshots, versions,
  // export, and validation, so they can never quietly drift apart.
  function buildCurrentProjectData() {
    return {
      pages: pagesRef.current,
      activePageId: activePageIdRef.current,
      scale: scaleRef.current,
      items: itemsRef.current,
      guides: guidesRef.current,
      snapToGuides: snapToGuidesRef.current,
      pageNumbers: pageNumbersRef.current,
      preferredUnit: preferredUnitRef.current,
      presentationSettings: presentationSettingsRef.current,
      projectName: projectNameRef.current,
      savedProjectId: savedProjectIdRef.current,
      projectKey: projectKeyRef.current,
    };
  }

  async function createRecoverySnapshotNow(reason, protectedFlag = false) {
    // Recovery snapshots are a workspace-only concept (spec: template
    // drafts get their own durability, see the autosave block above) —
    // guarding this one definition covers every call site in this file.
    if (editorMode !== "workspace") return;
    try {
      const data = buildCurrentProjectData();
      await createSnapshot({
        reason,
        data,
        baseRevision: autosaveRef.current.getStatus().revision,
        projectUpdatedAt: Date.now(),
        assetIds: usedAssetIdsFrom(itemsRef.current),
        protectedFlag,
      });
    } catch {
      // IndexedDB unavailable/full — recovery is a safety net, not a
      // requirement; normal autosave is unaffected either way.
    }
  }

  async function refreshRecoverySnapshotList() {
    setRecoverySnapshots(await listSnapshotSummaries());
  }

  // --- Phase 7E: local version history ---
  // Separate store/purpose from recovery snapshots above (spec §2) —
  // meaningful, named/system milestones meant to be browsed and kept
  // around, not constant background safety copies.

  async function createAutoMilestone(type) {
    try {
      const data = buildCurrentProjectData();
      const assetIds = usedAssetIdsFrom(data.items);
      const assetIndex = listAssetIndex();
      await createVersion({
        type,
        data,
        sourceRevision: autosaveRef.current.getStatus().revision,
        assetIds,
        missingAssetCount: assetIds.filter((id) => !assetIndex[id]).length,
        protectedFlag: true,
      });
    } catch {
      // Best-effort, same as recovery snapshots — never blocks the
      // operation it's protecting.
    }
  }

  async function refreshVersionList() {
    setVersions(await listVersionSummaries());
  }

  function openVersionHistory() {
    refreshVersionList();
    setIsVersionHistoryOpen(true);
  }

  async function handleCreateManualVersion(name, note) {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    autosaveRef.current.flush();
    const data = buildCurrentProjectData();
    const assetIds = usedAssetIdsFrom(data.items);
    const assetIndex = listAssetIndex();
    await createVersion({
      type: "manual",
      name,
      note,
      data,
      sourceRevision: autosaveRef.current.getStatus().revision,
      assetIds,
      missingAssetCount: assetIds.filter((id) => !assetIndex[id]).length,
    });
    refreshVersionList();
    setStatus(`Version "${name}" created.`);
    window.setTimeout(() => setStatus(""), 2500);
  }

  async function handleRestoreVersionAction(id) {
    const version = await getVersionById(id);
    if (!version || !isVersionShapeValid(version)) {
      setStatus("That version could not be validated and was skipped.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const confirmed = window.confirm(
      `Restore "${version.name || "this version"}"? The current document will be replaced. A recovery snapshot will be created first, current unsaved changes will be saved if possible, and this version will remain available afterward.`
    );
    if (!confirmed) return;

    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    autosaveRef.current.flush();
    await createRecoverySnapshotNow("before-replacement", true);
    await createAutoMilestone("before-version-restore");

    const normalized = normalizeParsedWorkspace(version.data);
    if (!normalized) {
      setStatus("That version's data could not be loaded.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }

    loadWorkspaceDataIntoEditor(normalized);

    autosaveRef.current.markDirty();
    autosaveRef.current.saveNow();
    const saveResult = autosaveRef.current.getStatus();
    setIsVersionHistoryOpen(false);
    setStatus(
      saveResult.status === SAVE_STATUS.SAVED
        ? "Version restored and saved."
        : "Version restored, but saving failed. Your previous state is safely backed up in Recovery."
    );
    window.setTimeout(() => setStatus(""), 4000);
  }

  async function handleRenameVersionAction(id, name) {
    await renameVersion(id, name);
    refreshVersionList();
  }

  async function handleDeleteVersionAction(id) {
    if (!window.confirm("Delete this version? This cannot be undone.")) return;
    await deleteVersion(id);
    refreshVersionList();
  }

  // --- Phase 7E: Project Safety (overview + validation + cleanup) ---

  async function refreshStorageEstimate() {
    const [quotaInfo, versionBytes, allAssets] = await Promise.all([
      checkStorageQuota(),
      estimateVersionStorageBytes(),
      listAssets(),
    ]);
    const assetBytes = allAssets.reduce((sum, a) => sum + (a.size || 0), 0);
    const recoverySummaries = await listSnapshotSummaries();
    let recoveryBytes = 0;
    for (const summary of recoverySummaries) {
      const full = await getSnapshotById(summary.id);
      if (full?.data) recoveryBytes += JSON.stringify(full.data).length;
    }
    setStorageEstimate({
      assets: assetBytes,
      recovery: recoveryBytes,
      versions: versionBytes,
      total: quotaInfo?.usage ?? assetBytes + recoveryBytes + versionBytes,
      quota: quotaInfo?.quota ?? 0,
    });
  }

  function openProjectSafety() {
    setIsProjectSafetyOpen(true);
    refreshRecoverySnapshotList();
    refreshVersionList();
    setValidationReport(null);
    setUnusedAssetInfo(null);
    refreshStorageEstimate();
  }

  function handleValidateProject() {
    setIsValidating(true);
    const data = buildCurrentProjectData();
    const assetIndex = listAssetIndex();
    const report = validateProject(data, { assetIndex });
    setValidationReport(report);
    setIsValidating(false);
  }

  async function handleApplyRepairs() {
    if (!validationReport || validationReport.repairs.length === 0) return;
    const confirmed = window.confirm(
      `Apply ${validationReport.repairs.length} safe repair(s)? A recovery snapshot and a safety version will be created first.`
    );
    if (!confirmed) return;
    autosaveRef.current.flush();
    await createRecoverySnapshotNow("before-repair", true);
    await createAutoMilestone("before-repair");

    const repaired = repairProject(buildCurrentProjectData());
    // Routed through the normal history system (spec §25 step 8: "mark
    // the project Unsaved") — repairs are a real, undoable document edit,
    // not a silent background rewrite.
    commitBoth(repaired.items, repaired.pages, { type: "repair", label: "Apply safe repairs" });

    const revalidation = validateProject(repaired, { assetIndex: listAssetIndex() });
    setValidationReport(revalidation);
    setStatus("Safe repairs applied.");
    window.setTimeout(() => setStatus(""), 3000);
  }

  // Every asset id referenced anywhere this browser knows about: the live
  // workspace, recovery snapshots, version history, and (when in workspace
  // mode) every OTHER saved project — otherwise "Delete unused assets"
  // could silently break images in some other saved project, and cloud
  // deletion (removeAssetFromLibrary below) could delete a permanent copy
  // still in use elsewhere. Extracted from findUnusedAssetIds so both the
  // bulk cleanup flow and a single-asset safety check share one
  // definition of "used".
  async function buildReferencedAssetIdSet() {
    const [recoverySummaries, versionSummaries, savedProjectSummaries] = await Promise.all([
      listSnapshotSummaries(),
      listVersionSummaries(),
      editorMode === "workspace" ? listSavedProjectSummaries() : Promise.resolve([]),
    ]);
    const referenced = new Set(usedAssetIdsFrom(itemsRef.current));
    recoverySummaries.forEach((s) => (s.assetIds || []).forEach((id) => referenced.add(id)));
    versionSummaries.forEach((v) => (v.assetIds || []).forEach((id) => referenced.add(id)));
    savedProjectSummaries.forEach((p) => (p.assetIds || []).forEach((id) => referenced.add(id)));
    return referenced;
  }

  async function findUnusedAssetIds() {
    const [allAssets, referenced] = await Promise.all([listAssets(), buildReferencedAssetIdSet()]);
    return allAssets.filter((asset) => !referenced.has(asset.id));
  }

  async function handleCheckUnusedAssets() {
    const unused = await findUnusedAssetIds();
    setUnusedAssetInfo({
      ids: unused.map((a) => a.id),
      count: unused.length,
      approxBytes: unused.reduce((sum, a) => sum + (a.size || 0), 0),
    });
  }

  async function handleDeleteUnusedAssets() {
    if (!unusedAssetInfo || unusedAssetInfo.count === 0) return;
    if (!window.confirm(`Delete ${unusedAssetInfo.count} unused uploaded asset(s)? This cannot be undone.`)) return;
    setIsCleaning(true);
    const uid = auth.currentUser?.uid;
    for (const id of unusedAssetInfo.ids) {
      // eslint-disable-next-line no-await-in-loop
      await deleteAsset(id);
      // These ids were just confirmed unused (by the same reference check
      // removeAssetFromLibrary uses below), so their permanent cloud copy
      // is safe to remove too.
      // eslint-disable-next-line no-await-in-loop
      if (uid) await deleteUserAssetCloud(uid, id);
    }
    setUnusedAssetInfo(null);
    await refreshStorageEstimate();
    setIsCleaning(false);
  }

  async function handleRebuildThumbnails() {
    const allAssets = await listAssets();
    for (const asset of allAssets) {
      // eslint-disable-next-line no-await-in-loop
      await regenerateAssetThumbnail(asset.id);
    }
  }

  // --- Phase 8: templates + reusable pages/sections ---
  // A "project"-kind template IS just a workspace data payload (spec §16
  // integrates with, not competes with, the existing serializer/validator/
  // ID model) — creating a project from one reuses the exact same
  // normalizeParsedWorkspace + loadWorkspaceDataIntoEditor + resetWorkspaceId
  // path project import's "Open as new" already established in Phase 7D.

  async function refreshTemplateLists() {
    const [projects, pageTemplates, sectionTemplates] = await Promise.all([
      listTemplateSummaries("project"),
      listTemplateSummaries("page"),
      listTemplateSummaries("section"),
    ]);
    // Template Management Admin — the end-user gallery only ever shows
    // published templates. Existing records with no `status` field yet
    // (pre-dating this feature) default to published, matching their prior
    // behavior exactly (see templateService.createTemplate's default).
    setLocalTemplateSummaries(projects.filter((t) => (t.status || "published") === "published"));
    setReusablePages(pageTemplates);
    setReusableSections(sectionTemplates);
  }

  function openTemplateBrowser() {
    refreshTemplateLists();
    setIsTemplateBrowserOpen(true);
  }

  // Local first (this browser's own copy, if any) — falls back to the
  // Firestore mirror for templates that only exist because some OTHER
  // user's admin session published them (this browser's IndexedDB never
  // had them to begin with).
  async function handleSelectTemplate(id) {
    const full = (await getTemplateById(id)) || (await getPublishedTemplateFromCloud(id));
    setPreviewTemplate(full);
  }

  async function handleToggleTemplateFavorite(id) {
    const current = templateSummaries.find((t) => t.id === id) || previewTemplate;
    await setTemplateFavorite(id, !current?.favorite);
    refreshTemplateLists();
    if (previewTemplate?.id === id) setPreviewTemplate(await getTemplateById(id));
  }

  function handleDeleteTemplateAction(id) {
    const target = templateSummaries.find((t) => t.id === id);
    if (!target || target.builtIn) return;
    setDeleteTemplateTarget(target);
  }

  async function confirmDeleteTemplate() {
    if (!deleteTemplateTarget) return;
    await deleteTemplate(deleteTemplateTarget.id);
    setDeleteTemplateTarget(null);
    refreshTemplateLists();
  }

  async function handleDuplicateTemplateAction(id) {
    await duplicateTemplate(id);
    refreshTemplateLists();
  }

  // Template package export (spec §40) reuses projectPackage.js's exact
  // packaging/validation pipeline rather than a second archive format —
  // a template's `data` is already the same workspace shape a project
  // export packages, so this is the same function with the template's
  // own name/asset list standing in for the live project's.
  async function handleExportTemplate(id) {
    const template = await getTemplateById(id);
    if (!template) return;
    const result = await exportProjectPackage({
      data: template.data,
      projectName: template.name,
      workspaceId: template.id,
    });
    if (result.ok) downloadBlob(result.blob, result.filename);
    else setStatus("Could not export this template.");
    window.setTimeout(() => setStatus(""), 3000);
  }

  // MIN/MAX guard against pathological sizes (spec §32) — reuses the same
  // ceiling image uploads already respect.
  function clampPageDimension(value, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return fallback;
    return Math.round(Math.min(Math.max(n, 20), MAX_IMAGE_DIMENSION));
  }

  // Shared "replace the single active workspace with fresh data" sequence
  // — used by both blank-design creation and create-project-from-template,
  // matching the safety pattern project import's replace/open-as-new
  // already uses (flush, protect, fresh workspace identity, fresh history).
  async function replaceWorkspaceWith(data, { projectName: nextProjectName, savedProjectId: nextSavedProjectId } = {}) {
    autosaveRef.current.flush();
    await createRecoverySnapshotNow("before-replacement", true);
    resetWorkspaceId();
    loadWorkspaceDataIntoEditor(data, {
      savedProjectId: nextSavedProjectId,
      projectKey: nextSavedProjectId ? data.projectKey || `saved-${nextSavedProjectId}` : crypto.randomUUID(),
    });
    setProjectName(nextProjectName);
    projectNameRef.current = nextProjectName;
    autosaveRef.current.markDirty();
    autosaveRef.current.saveNow();
    return autosaveRef.current.getStatus();
  }

  async function createBlankDesign(width, height, label) {
    const pageId = crypto.randomUUID();
    const safeWidth = clampPageDimension(width, 1080);
    const safeHeight = clampPageDimension(height, 1080);
    const data = {
      pages: [{ id: pageId, name: "Page 1", width: safeWidth, height: safeHeight, background: "#ffffff", ...defaultPagePrecision() }],
      activePageId: pageId,
      scale: 1,
      items: [],
      guides: [],
      snapToGuides: true,
      pageNumbers: { ...DEFAULT_PAGE_NUMBERS },
      preferredUnit,
    };
    const result = await replaceWorkspaceWith(data, { projectName: label || "Untitled Design" });
    setIsTemplateBrowserOpen(false);
    setShowHomePage(false);
    setStatus(result.status === SAVE_STATUS.SAVED ? "Blank design created." : "Created, but saving failed.");
    window.setTimeout(() => setStatus(""), 2500);
  }

  // Greeting Card (HomePage / New design): a blank half-fold card — four
  // panel pages (Front, Inside Left, Inside Right, Back) on the user's
  // default paper size. Everything else about it is a normal project.
  async function createGreetingCard() {
    const cardPages = createCardPages({ settings: { paperSize: defaultPaperSizeKey() }, extraPageFields: () => defaultPagePrecision() });
    const data = {
      pages: cardPages,
      activePageId: cardPages[0].id,
      scale: 1,
      items: [],
      guides: [],
      snapToGuides: true,
      pageNumbers: { ...DEFAULT_PAGE_NUMBERS },
      preferredUnit,
    };
    const result = await replaceWorkspaceWith(data, { projectName: "Greeting Card" });
    setHasManualZoomOrPan(false);
    setIsTemplateBrowserOpen(false);
    setShowHomePage(false);
    setStatus(result.status === SAVE_STATUS.SAVED ? "Greeting card created." : "Created, but saving failed.");
    window.setTimeout(() => setStatus(""), 2500);
  }

  // Labels & Stickers (HomePage / New design → template picker): one label
  // design page in "same on every label" mode, sized for the chosen sheet.
  async function createLabelSheet(templateId) {
    const labelPages = createLabelSheetPages({ templateId, extraPageFields: defaultPagePrecision() });
    const data = {
      pages: labelPages,
      activePageId: labelPages[0].id,
      scale: 1,
      items: [],
      guides: [],
      snapToGuides: true,
      pageNumbers: { ...DEFAULT_PAGE_NUMBERS },
      preferredUnit,
    };
    const result = await replaceWorkspaceWith(data, { projectName: "Labels" });
    setHasManualZoomOrPan(false);
    setIsLabelPickerOpen(false);
    setIsTemplateBrowserOpen(false);
    setShowHomePage(false);
    setIsLabelMapOpen(true);
    setStatus(result.status === SAVE_STATUS.SAVED ? LABEL_STRINGS[language].status.created : "Created, but saving failed.");
    window.setTimeout(() => setStatus(""), 2500);
  }

  // Book (HomePage → book type picker): the cover pages at the chosen trim
  // size — Front cover, Back cover and (bound books) Spine, or for the
  // one-page layout a single back | spine | front page with locked guides
  // at the spine — tagged with the book type so Preview shows them on that
  // type's photo (mockup/bookMockup.js).
  async function createBookCover(typeId, sizeId, layout) {
    const t = BOOK_STRINGS[language];
    const { pages: coverPages, guides: coverGuides } = createBookCoverPages({
      typeId,
      sizeId,
      layout,
      names: t.pages,
      guideLabels: t.guides,
      extraPageFields: defaultPagePrecision(),
    });
    const data = {
      pages: coverPages,
      activePageId: coverPages[0].id,
      scale: 1,
      items: [],
      guides: coverGuides,
      snapToGuides: true,
      pageNumbers: { ...DEFAULT_PAGE_NUMBERS },
      preferredUnit,
    };
    const result = await replaceWorkspaceWith(data, { projectName: t.projectName(t.types[typeId]) });
    setHasManualZoomOrPan(false);
    setIsBookPickerOpen(false);
    setIsTemplateBrowserOpen(false);
    setShowHomePage(false);
    setStatus(result.status === SAVE_STATUS.SAVED ? t.created : "Created, but saving failed.");
    window.setTimeout(() => setStatus(""), 2500);
  }

  // "Standard Document" (Start a new design box, HomePage.jsx only) — a
  // Word-like page: US Letter size with 1" margins, pre-populated with one
  // full-page-width text box that's immediately put into edit mode, so
  // typing can start right away with no text tool/box selection step. This
  // is the one design type that behaves this way — every other blank
  // design/template still starts with an empty canvas as before.
  async function createStandardDocument() {
    const pageId = crypto.randomUUID();
    const textId = crypto.randomUUID();
    const width = 816; // US Letter @ 96dpi (8.5in), matches Word's default page size
    const height = 1056; // 11in
    const margin = 96; // 1in, matches Word's default margins
    const now = Date.now();
    const data = {
      pages: [{ id: pageId, name: "Page 1", width, height, background: "#ffffff", ...defaultPagePrecision() }],
      activePageId: pageId,
      scale: 1,
      items: [
        {
          id: textId,
          pageId,
          type: "text",
          ...getDefaultProps("text"),
          documentBody: true,
          x: margin,
          y: margin,
          width: width - margin * 2,
          height: height - margin * 2,
          text: "",
          fontFamily: "Arial",
          fontSize: 14,
          fontWeight: "normal",
          align: "left",
          // "top" keeps typed content anchored at the top margin from the
          // first keystroke — the default "middle" made TextEditOverlay's
          // flexbox centering (justifyContent) visually re-center the whole
          // block after every line while typing into an almost-empty page,
          // since its box is a full page tall.
          verticalAlign: "top",
          lineHeight: 2,
          // "fixed" keeps the box pinned to the margin width at all times —
          // the flexible auto-height/auto-width modes re-measure width to
          // fit content as you type (measureFlexibleTextBox), which made
          // the box visibly grow/shrink horizontally and ignored the right
          // margin entirely. "show" (not the "fixed" default of "clip")
          // means content typed past the initial height still renders
          // instead of being cut off — see the matching `documentBody`
          // guard in SimpleTextNode.jsx/RichTextNode.jsx that also hides
          // the normal "overflowing" corner badge for this one item, so
          // typing past a page of text doesn't show that either.
          autoSize: "fixed",
          overflow: "show",
          fill: "#111827",
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          createdAt: now,
          updatedAt: now,
        },
      ],
      guides: [],
      snapToGuides: true,
      pageNumbers: { ...DEFAULT_PAGE_NUMBERS },
      preferredUnit,
    };
    const result = await replaceWorkspaceWith(data, { projectName: "Untitled Document" });
    setIsTemplateBrowserOpen(false);
    setShowHomePage(false);
    setStatus(result.status === SAVE_STATUS.SAVED ? "Document created." : "Created, but saving failed.");
    window.setTimeout(() => setStatus(""), 2500);
    enterTextEdit(textId);
  }

  // Standard Document extras (the page bar's Header / Footer / Line
  // spacing / word count, see CanvasPropertiesBar's `document` prop). A
  // header or footer is a real text item — so it exports and prints like
  // everything else — also flagged `documentBody`, which gives it the body
  // text's "fixed on the page, never dragged or nudged" behavior
  // everywhere, plus `documentBand` saying which one it is. Turning one on
  // adds it to every page; editing it on one page updates it on every
  // other page (see commitEditingText).
  const DOCUMENT_BAND_HEIGHT = 32;
  const DOCUMENT_BAND_EDGE = 40;

  function isDocumentBodyText(item) {
    return !!item.documentBody && !item.documentBand;
  }

  // `template` (that page's body text) lines the band up with the body's
  // margins; `source` (an existing band) is copied — text and styling —
  // onto `page` instead of starting from the defaults.
  function makeDocumentBand(kind, page, template, source) {
    const now = Date.now();
    const strings = OBJECT_PROPERTIES_STRINGS[language].canvas;
    const base = source || {
      type: "text",
      ...getDefaultProps("text"),
      documentBody: true,
      documentBand: kind,
      text: kind === "header" ? strings.header : strings.footer,
      fontFamily: template?.fontFamily || "Arial",
      fontSize: 11,
      fontWeight: "normal",
      align: kind === "header" ? "left" : "center",
      verticalAlign: kind === "header" ? "bottom" : "top",
      lineHeight: 1.2,
      autoSize: "fixed",
      overflow: "show",
      fill: "#6b7280",
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
    };
    return {
      ...base,
      id: crypto.randomUUID(),
      pageId: page.id,
      parentId: null,
      x: template?.x ?? 96,
      width: template?.width ?? page.width - 192,
      y: kind === "header" ? DOCUMENT_BAND_EDGE : page.height - DOCUMENT_BAND_EDGE - DOCUMENT_BAND_HEIGHT,
      height: DOCUMENT_BAND_HEIGHT,
      createdAt: now,
      updatedAt: now,
    };
  }

  function toggleDocumentBand(kind) {
    const current = itemsRef.current;
    const existingIds = new Set(current.filter((it) => it.documentBand === kind).map((it) => it.id));
    if (existingIds.size) {
      if (editingTextIdRef.current && existingIds.has(editingTextIdRef.current)) exitTextEdit();
      commit((prev) => prev.filter((it) => !existingIds.has(it.id)), {
        type: "delete-object",
        label: kind === "header" ? "Remove header" : "Remove footer",
        itemIds: [...existingIds],
      });
      setSelectedIds((prev) => prev.filter((id) => !existingIds.has(id)));
      return;
    }
    const bodyByPage = new Map();
    current.forEach((it) => {
      if (isDocumentBodyText(it) && !bodyByPage.has(it.pageId)) bodyByPage.set(it.pageId, it);
    });
    const fallbackBody = current.find(isDocumentBodyText);
    const added = pagesRef.current.map((page) => makeDocumentBand(kind, page, bodyByPage.get(page.id) || fallbackBody));
    commit((prev) => [...prev, ...added], {
      type: "add-object",
      label: kind === "header" ? "Add header" : "Add footer",
      itemIds: added.map((it) => it.id),
    });
  }

  function setDocumentLineSpacing(lineHeight) {
    const bodyIds = itemsRef.current.filter(isDocumentBodyText).map((it) => it.id);
    if (!bodyIds.length) return;
    const now = Date.now();
    commit((prev) => prev.map((it) => (isDocumentBodyText(it) ? { ...it, lineHeight, updatedAt: now } : it)), {
      type: "text-format",
      label: "Line spacing",
      itemIds: bodyIds,
    });
  }

  // A template published from a DIFFERENT browser (any admin-edited
  // template, since this browser never uploaded those pictures itself) only
  // carries `assetId` references in `data` — the actual bytes live in
  // template.assetUrls (Firebase Storage, see templateAssetStorage.js).
  // Downloads and caches into this browser's own local assetStore.js
  // IndexedDB anything the template needs that isn't there yet, so the
  // normal assetId -> useAsset() -> <img> rendering path just works with no
  // changes of its own. Best-effort per asset: a failed download just means
  // that one picture still shows the existing "missing image" placeholder.
  async function ensureTemplateAssetsAvailable(template) {
    const assetIds = template.assetIds || [];
    if (!assetIds.length || !template.assetUrls) return;
    await Promise.all(
      assetIds.map(async (assetId) => {
        const url = template.assetUrls[assetId];
        if (!url) return;
        const existing = await getAssetMeta(assetId);
        if (existing) return;
        try {
          const response = await fetch(url);
          if (!response.ok) return;
          const blob = await response.blob();
          await putAssetWithId(assetId, blob, { sourceType: "template-sync" });
        } catch {
          // best-effort — see comment above
        }
      })
    );
  }

  async function useTemplate(templateId) {
    const template = (await getTemplateById(templateId)) || (await getPublishedTemplateFromCloud(templateId));
    if (!template || !isTemplateShapeValid(template)) {
      setStatus("That template could not be validated and was skipped.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    await ensureTemplateAssetsAvailable(template);
    const report = validateProject(template.data);
    if (report.status === "fatal") {
      setStatus("This template's data is invalid and can't be used.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const safeData = report.repairs.length > 0 ? repairProject(template.data) : template.data;
    const normalized = normalizeParsedWorkspace(safeData);
    if (!normalized) {
      setStatus("This template's data could not be loaded.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }

    // Every page/object/group ID is regenerated together (spec §16/§17) —
    // the template record itself is never mutated by this.
    let { data: cloned } = cloneWorkspaceDataWithNewIds(normalized);
    // Card templates are designed on US Letter; re-fit to A4 for users
    // whose paper is A4 (print/cardProject.js adaptCardToPaper).
    const templateCard = getCardProject(cloned.pages);
    if (templateCard && templateCard.paperSize !== defaultPaperSizeKey()) {
      const adapted = adaptCardToPaper(cloned.pages, cloned.items, defaultPaperSizeKey());
      cloned = { ...cloned, pages: adapted.pages, items: adapted.items };
    }
    const result = await replaceWorkspaceWith(cloned, { projectName: template.name });

    if (result.status === SAVE_STATUS.SAVED) {
      // Usage/recent tracking only after a confirmed successful creation
      // (spec §50) — never on preview, cancel, or a failed save.
      await recordTemplateUsed(templateId);
    }
    setPreviewTemplate(null);
    setIsTemplateBrowserOpen(false);
    setShowHomePage(false);
    setStatus(result.status === SAVE_STATUS.SAVED ? `Created from "${template.name}".` : "Created, but saving failed. Your previous project is backed up in Recovery.");
    window.setTimeout(() => setStatus(""), 3500);
  }

  function openSaveAsTemplateDialog() {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    setSaveTemplateError(null);
    setIsSaveAsTemplateOpen(true);
  }

  async function handleSaveAsTemplate({ name, description, category, tags }) {
    autosaveRef.current.flush();
    const data = buildCurrentProjectData();
    const report = validateProject(data);
    if (report.status === "fatal") {
      setSaveTemplateError("This project has an issue and can't be saved as a template right now.");
      return;
    }
    const assetIds = usedAssetIdsFrom(data.items);
    let thumbnail = null;
    try {
      thumbnail = captureStagePng();
    } catch {
      // Thumbnail is best-effort (spec §45/§15) — a failure here must not
      // block saving the template itself.
    }
    try {
      await createTemplate({
        kind: "project",
        name,
        description,
        category,
        tags,
        data,
        assetIds,
        pageCount: data.pages.length,
        objectCount: data.items.length,
        groupCount: data.items.filter((it) => it.type === "group").length,
        pageWidth: data.pages[0]?.width,
        pageHeight: data.pages[0]?.height,
        thumbnail,
        createdFromProjectId: getWorkspaceId(),
      });
      setIsSaveAsTemplateOpen(false);
      setStatus(`Template "${name}" saved.`);
      window.setTimeout(() => setStatus(""), 2500);
    } catch (err) {
      // Current project (undo/redo/save state) is completely untouched by
      // this whole function — a failure here can't affect it either.
      setSaveTemplateError(`Could not save template: ${err?.message || "storage error"}.`);
    }
  }

  // --- Personal "My Projects" (savedProjectsService.js) ---
  // Private, per-browser saved projects — separate from "Save as template"
  // above (kind:"project" templates are shareable/published to every user
  // via Firestore; a saved project here never leaves this browser). Shown
  // in LeftSidebar's Projects panel.

  async function refreshSavedProjects() {
    setSavedProjects(await listSavedProjectSummaries());
  }

  // Updates the linked saved project in place, or — the first time a
  // workspace is saved — asks for a name and creates one, linking the live
  // workspace to it (see savedProjectIdRef/buildCurrentProjectData).
  async function handleSaveProject() {
    if (requireAccount()) return;
    autosaveRef.current.flush();
    const data = buildCurrentProjectData();
    const report = validateProject(data);
    if (report.status === "fatal") {
      setStatus("This project has an issue and can't be saved right now.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const assetIds = usedAssetIdsFrom(data.items);
    let thumbnail = null;
    try {
      thumbnail = captureStagePng();
    } catch {
      // Thumbnail is best-effort, same as handleSaveAsTemplate above.
    }

    const existing = savedProjectIdRef.current ? await getSavedProjectById(savedProjectIdRef.current) : null;
    if (existing) {
      await updateSavedProject(existing.id, {
        data,
        assetIds,
        thumbnail,
        pageCount: data.pages.length,
        objectCount: data.items.length,
      });
      setStatus(`"${existing.name}" saved.`);
      window.setTimeout(() => setStatus(""), 2500);
      refreshSavedProjects();
      return;
    }

    const name = window.prompt("Name this project:", projectName || "My Design");
    if (!name || !name.trim()) return;
    const created = await createSavedProject({
      name: name.trim(),
      data,
      assetIds,
      thumbnail,
      pageCount: data.pages.length,
      objectCount: data.items.length,
    });
    savedProjectIdRef.current = created.id;
    setSavedProjectId(created.id);
    projectNameRef.current = created.name;
    setProjectName(created.name);
    autosaveRef.current.markDirty();
    autosaveRef.current.saveNow();
    setStatus(`"${created.name}" saved to My Projects.`);
    window.setTimeout(() => setStatus(""), 2500);
    refreshSavedProjects();
  }

  // Always creates a fresh record (never updates the linked one) and
  // re-links the live workspace to the new copy — mirrors a normal
  // file browser's "Save As."
  async function handleSaveProjectAsNew() {
    if (requireAccount()) return;
    autosaveRef.current.flush();
    const previousProjectKey = projectKeyRef.current;
    projectKeyRef.current = crypto.randomUUID();
    const data = buildCurrentProjectData();
    projectKeyRef.current = previousProjectKey;
    const report = validateProject(data);
    if (report.status === "fatal") {
      setStatus("This project has an issue and can't be saved right now.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const name = window.prompt("Name this new project:", projectName || "My Design");
    if (!name || !name.trim()) return;
    const assetIds = usedAssetIdsFrom(data.items);
    let thumbnail = null;
    try {
      thumbnail = captureStagePng();
    } catch {
      // best-effort
    }
    const created = await createSavedProject({
      name: name.trim(),
      data,
      assetIds,
      thumbnail,
      pageCount: data.pages.length,
      objectCount: data.items.length,
    });
    savedProjectIdRef.current = created.id;
    setSavedProjectId(created.id);
    projectNameRef.current = created.name;
    setProjectName(created.name);
    projectKeyRef.current = data.projectKey;
    setProjectKey(data.projectKey);
    autosaveRef.current.markDirty();
    autosaveRef.current.saveNow();
    setStatus(`Saved as new project "${created.name}".`);
    window.setTimeout(() => setStatus(""), 2500);
    refreshSavedProjects();
  }

  async function handleOpenSavedProject(id) {
    const record = await getSavedProjectById(id);
    if (!record || !isSavedProjectShapeValid(record)) {
      setStatus("That project could not be validated and was skipped.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const report = validateProject(record.data);
    if (report.status === "fatal") {
      setStatus("This project's data is invalid and can't be opened.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const safeData = report.repairs.length > 0 ? repairProject(record.data) : record.data;
    const normalized = normalizeParsedWorkspace(safeData);
    if (!normalized) {
      setStatus("This project's data could not be loaded.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const result = await replaceWorkspaceWith(normalized, { projectName: record.name, savedProjectId: record.id });
    setActiveSidebarSection(null);
    setStatus(result.status === SAVE_STATUS.SAVED ? `Opened "${record.name}".` : "Opened, but saving failed.");
    window.setTimeout(() => setStatus(""), 3000);
  }

  async function handleRenameSavedProjectAction(id, name) {
    const trimmed = (name || "").trim();
    if (!trimmed) return;
    await renameSavedProject(id, trimmed);
    if (savedProjectIdRef.current === id) {
      projectNameRef.current = trimmed;
      setProjectName(trimmed);
    }
    refreshSavedProjects();
  }

  async function handleDeleteSavedProjectAction(id) {
    const target = savedProjects.find((p) => p.id === id);
    if (!window.confirm(`Delete "${target?.name || "this project"}"? This cannot be undone.`)) return;
    await deleteSavedProject(id);
    if (savedProjectIdRef.current === id) {
      savedProjectIdRef.current = null;
      setSavedProjectId(null);
      autosaveRef.current.markDirty();
      autosaveRef.current.saveNow();
    }
    refreshSavedProjects();
  }

  // --- Template Management Admin: template-editor save/publish/preview/cancel ---
  // Mirrors handleSaveAsTemplate's own pattern (flush -> buildCurrentProjectData
  // -> validate/repair -> capture thumbnail -> persist) rather than relying on
  // the per-template draft autosave above to reach the real template record on
  // its own — this is the one explicit, awaited commit point into the actual
  // gallery-visible template (see templateService.updateTemplatePayload).
  const [isPublishing, setIsPublishing] = useState(false);

  async function commitTemplateDraft() {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    autosaveRef.current.flush(); // local per-template draft safety net
    const data = buildCurrentProjectData();
    const report = validateProject(data);
    const safeData = report.status !== "fatal" && report.repairs.length > 0 ? repairProject(data) : data;
    const assetIds = usedAssetIdsFrom(safeData.items);
    let thumbnail;
    try {
      thumbnail = captureStagePng();
    } catch {
      thumbnail = undefined; // keep whatever thumbnail the template already has
    }
    await updateTemplatePayload(templateSession.templateId, {
      data: safeData,
      assetIds,
      pageCount: safeData.pages.length,
      objectCount: safeData.items.length,
      groupCount: safeData.items.filter((it) => it.type === "group").length,
      thumbnail,
      pageWidth: safeData.pages[0]?.width,
      pageHeight: safeData.pages[0]?.height,
    });
  }

  async function handleTemplateSaveDraft() {
    await commitTemplateDraft();
    templateSession.onSaveDraft?.();
  }

  async function handleTemplateSaveAndPublish() {
    setIsPublishing(true);
    await commitTemplateDraft();
    // Built-ins are always published already (templateService.js's
    // publishTemplate rejects them outright) — "Save & Publish" on one just
    // means "save," there's no draft/published transition to make.
    const result = templateSession.builtIn ? { ok: true } : await publishTemplate(templateSession.templateId);
    setIsPublishing(false);
    templateSession.onPublish?.(result);
  }

  function handleTemplateCancel() {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    autosaveRef.current.flush();
    templateSession.onCancel?.();
  }

  // Reuses the same previewTemplate state + <TemplatePreviewDialog/> the
  // end-user "New design" flow already renders below — a synthetic record
  // (no `id`) built from the live in-editor data, never persisted.
  function handleTemplatePreview() {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    const data = buildCurrentProjectData();
    setPreviewTemplate({
      name: templateSession.templateName,
      data,
      pageWidth: data.pages[0]?.width,
      pageHeight: data.pages[0]?.height,
      pageCount: data.pages.length,
      objectCount: data.items.length,
      assetCount: usedAssetIdsFrom(data.items).length,
      category: null,
      tags: [],
      favorite: false,
    });
  }

  // --- Reusable sections (spec §35/§36) ---

  async function saveSelectionAsReusableSection() {
    if (selectedIds.length === 0) return;
    const name = window.prompt("Name this reusable section:");
    if (!name || !name.trim()) return;
    const sourceItems = getExpandedSelectionItems(selectedItems);
    const bounds = unionBounds(sourceItems.map(getItemBounds));
    // Positions stored relative to the section's own origin (spec §36) —
    // remapped to an absolute page position again on insert.
    const relativeItems = sourceItems.map((it) => ({ ...it, x: it.x - bounds.left, y: it.y - bounds.top }));
    const assetIds = usedAssetIdsFrom(relativeItems);
    await createTemplate({
      kind: "section",
      name: name.trim(),
      category: "personal",
      tags: [],
      data: { items: relativeItems, bounds: { width: bounds.width, height: bounds.height } },
      assetIds,
      pageCount: 0,
      objectCount: relativeItems.length,
      groupCount: relativeItems.filter((it) => it.type === "group").length,
      pageWidth: bounds.width,
      pageHeight: bounds.height,
    });
    refreshTemplateLists();
    setStatus("Section saved.");
    window.setTimeout(() => setStatus(""), 2000);
  }

  async function insertReusableSection(id) {
    const record = await getTemplateById(id);
    if (!record) return;
    const { items: cloned, idMap } = cloneItemsForInsertion(record.data.items, activePageId);
    const bounds = unionBounds(cloned.map(getItemBounds));
    const center = { x: activePage.width / 2, y: activePage.height / 2 };
    const recentered = recenterItems(cloned, bounds, center);
    commit([...items, ...recentered], {
      type: "insert-section",
      label: `Insert "${record.name}"`,
      itemIds: [...idMap.values()],
    });
    setSelectedIds(recentered.filter((it) => !it.parentId).map((it) => it.id));
    await recordTemplateUsed(id);
    setIsTemplateBrowserOpen(false);
  }

  async function handleDeleteReusableSection(id) {
    const target = reusableSections.find((t) => t.id === id);
    if (!window.confirm(`Delete "${target?.name || "this section"}"? This cannot be undone.`)) return;
    await deleteTemplate(id);
    refreshTemplateLists();
  }

  // --- Reusable pages (spec §34) ---

  async function savePageAsReusable(pageId) {
    const sourcePage = pages.find((p) => p.id === pageId);
    if (!sourcePage) return;
    const name = window.prompt("Name this reusable page:", sourcePage.name);
    if (!name || !name.trim()) return;
    const templatePageId = "template-page";
    const pageItems = items.filter((it) => it.pageId === pageId).map((it) => ({ ...it, pageId: templatePageId }));
    // Page-scoped guides travel with the page (spec §72); global guides
    // are never captured here — they belong to the whole project, not any
    // one reusable page.
    const pageGuides = guides.filter((g) => g.pageId === pageId).map((g) => ({ ...g, pageId: templatePageId }));
    const assetIds = usedAssetIdsFrom(pageItems);
    await createTemplate({
      kind: "page",
      name: name.trim(),
      category: "personal",
      tags: [],
      data: { page: { ...sourcePage, id: templatePageId }, items: pageItems, guides: pageGuides },
      assetIds,
      pageCount: 1,
      objectCount: pageItems.length,
      groupCount: pageItems.filter((it) => it.type === "group").length,
      pageWidth: sourcePage.width,
      pageHeight: sourcePage.height,
    });
    refreshTemplateLists();
    setStatus("Page saved as reusable.");
    window.setTimeout(() => setStatus(""), 2000);
  }

  async function insertReusablePage(id) {
    const record = await getTemplateById(id);
    if (!record) return;
    const newPageId = crypto.randomUUID();
    const newPage = { ...record.data.page, id: newPageId, name: record.name };
    const { items: cloned } = cloneItemsForInsertion(record.data.items, newPageId);
    // Guides get fresh IDs and follow the new page (spec §72) — set BEFORE
    // commitBoth so the same history entry captures both (see commitBoth's
    // own comment on this pattern).
    const clonedGuides = cloneGuidesForPage(record.data.guides, newPageId);
    guidesRef.current = [...guidesRef.current, ...clonedGuides];
    setGuides(guidesRef.current);
    commitBoth([...items, ...cloned], [...pages, newPage], {
      type: "insert-page",
      label: `Insert page "${record.name}"`,
      itemIds: cloned.map((it) => it.id),
      pageIds: [newPageId],
    });
    activatePage(newPageId);
    await recordTemplateUsed(id);
    setIsTemplateBrowserOpen(false);
  }

  async function handleDeleteReusablePage(id) {
    const target = reusablePages.find((t) => t.id === id);
    if (!window.confirm(`Delete "${target?.name || "this page"}"? This cannot be undone.`)) return;
    await deleteTemplate(id);
    refreshTemplateLists();
  }

  // Loads a snapshot's data the same validated way loadWorkspaceState()
  // loads a normal save (spec §9/§12) — shared normalizeParsedWorkspace
  // pipeline, not a second ad hoc one.
  // Applies an already-`normalizeParsedWorkspace`'d data object as the
  // live document — shared by recovery restore, project import, and
  // version restore, so the exact same "replace everything, fresh
  // history, mark unsaved" sequence can't drift apart between them.
  // `savedProjectId` override: explicit callers (opening a saved project)
  // pass the target record's id directly rather than relying on whatever
  // `normalized.savedProjectId` happens to carry — a saved project's stored
  // `data` payload was captured at SAVE time and may itself be stale/null,
  // while the record's own `id` is always the source of truth for "what
  // will Save-project update now."
  function loadWorkspaceDataIntoEditor(normalized, { savedProjectId: savedProjectIdOverride, projectKey: projectKeyOverride } = {}) {
    const nextSavedProjectId = savedProjectIdOverride !== undefined ? savedProjectIdOverride : normalized.savedProjectId ?? null;
    setSavedProjectId(nextSavedProjectId);
    savedProjectIdRef.current = nextSavedProjectId;
    const nextProjectKey = projectKeyOverride || normalized.projectKey || projectKeyRef.current || crypto.randomUUID();
    setProjectKey(nextProjectKey);
    projectKeyRef.current = nextProjectKey;
    setPages(normalized.pages);
    pagesRef.current = normalized.pages;
    setItems(normalized.items);
    itemsRef.current = normalized.items;
    setActivePageId(normalized.activePageId);
    activePageIdRef.current = normalized.activePageId;
    setScale(normalized.scale);
    scaleRef.current = normalized.scale;
    setGuides(normalized.guides);
    guidesRef.current = normalized.guides;
    setSnapToGuides(normalized.snapToGuides);
    snapToGuidesRef.current = normalized.snapToGuides;
    setPageNumbers(normalized.pageNumbers || DEFAULT_PAGE_NUMBERS);
    pageNumbersRef.current = normalized.pageNumbers || DEFAULT_PAGE_NUMBERS;
    if (isSupportedUnit(normalized.preferredUnit)) {
      setPreferredUnit(normalized.preferredUnit);
      preferredUnitRef.current = normalized.preferredUnit;
    }
    setHasManualZoomOrPan(true);
    const freshHistory = createHistory(normalized.items, normalized.pages, normalized.guides);
    historyStateRef.current = freshHistory;
    setHistoryState(freshHistory);
    setSelectedIds([]);
    setEnteredGroupId(null);
  }

  async function handleRecoverLatest(snapshot) {
    if (!isSnapshotShapeValid(snapshot)) {
      setRecoveryOffer(null);
      setStatus("That recovery snapshot could not be validated and was skipped.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    const normalized = normalizeParsedWorkspace(snapshot.data);
    if (!normalized) {
      setRecoveryOffer(null);
      setStatus("That recovery snapshot could not be loaded.");
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }

    // Protect the pre-recovery state before touching anything (spec §12
    // step 4) — a manual/protected snapshot, exempt from auto-pruning.
    await createRecoverySnapshotNow("manual-safety", true);

    loadWorkspaceDataIntoEditor(normalized);

    // Marks Unsaved and drives a normal save through the existing Phase 7B
    // service (spec §12 steps 9-10) — never a direct storage write here.
    autosaveRef.current.markDirty();
    autosaveRef.current.saveNow();
    const saveResult = autosaveRef.current.getStatus();
    if (saveResult.status === SAVE_STATUS.SAVED) {
      // Only removed once represented in a successful normal save.
      await deleteSnapshot(snapshot.id);
      setStatus("Recovered work saved.");
    } else {
      setStatus("Recovered — but saving failed. Your recovery snapshot is kept safe.");
    }
    window.setTimeout(() => setStatus(""), 3000);
    setRecoveryOffer(null);
    refreshRecoverySnapshotList();
  }

  // Keeps the already-loaded saved (or .backup) version on screen — the
  // recovery snapshot is left alone, not destroyed (spec §13).
  function handleOpenSavedVersion() {
    setRecoveryOffer(null);
  }

  async function handleDeleteRecoveryOffer() {
    if (recoveryOffer?.snapshot?.id) await deleteSnapshot(recoveryOffer.snapshot.id);
    setRecoveryOffer(null);
  }

  // --- Recovery Center (File menu) ---

  function openRecoveryCenter() {
    refreshRecoverySnapshotList();
    setIsRecoveryCenterOpen(true);
  }

  async function handleRestoreFromCenter(id) {
    const snapshot = await getSnapshotById(id);
    if (!snapshot) return;
    if (!window.confirm("Restore this recovery snapshot? Your current unsaved changes will be backed up first.")) return;
    setIsRecoveryCenterOpen(false);
    await handleRecoverLatest(snapshot);
  }

  async function handleDeleteFromCenter(id) {
    if (!window.confirm("Delete this recovery snapshot? This cannot be undone.")) return;
    await deleteSnapshot(id);
    refreshRecoverySnapshotList();
  }

  async function handleDeleteAllUnprotectedFromCenter() {
    if (!window.confirm("Delete all unprotected recovery snapshots? Protected snapshots are kept.")) return;
    const summaries = await listSnapshotSummaries();
    for (const summary of summaries) {
      if (!summary.protected) await deleteSnapshot(summary.id);
    }
    refreshRecoverySnapshotList();
  }

  async function handleCreateManualSnapshotFromCenter() {
    await createRecoverySnapshotNow("manual-safety", true);
    refreshRecoverySnapshotList();
  }

  // --- Phase 7D: editable project file export ---

  async function exportProject() {
    if (requireAccount()) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode(); // commit any active compatible edit (spec §6)
    autosaveRef.current.flush();
    await createRecoverySnapshotNow("manual-safety", true); // export prep can't alter state here, but cheap insurance

    const data = buildCurrentProjectData();
    const { missingAssetIds } = await analyzeExportAssets(data.items);
    if (missingAssetIds.length > 0) {
      const proceed = window.confirm(
        `${missingAssetIds.length} referenced image(s) are missing locally and would be exported as placeholders. Export anyway?`
      );
      if (!proceed) return;
    }

    setExportError(null);
    setExportDialogStage("preparing");
    const result = await exportProjectPackage({
      data,
      projectName,
      workspaceId: getWorkspaceId(),
      onProgress: (stage) => setExportDialogStage(stage),
    });
    if (!result.ok) {
      setExportError(result.errors?.join(" ") || "Export failed.");
      setExportDialogStage("error");
      return;
    }
    downloadBlob(result.blob, result.filename);
    setExportDialogStage("done");
    // The open project is left completely unchanged (spec §6 step 13) —
    // nothing above touched items/pages/history.
  }

  // The `.canvasproject` archive a PDF export attaches, so that PDF can be
  // opened back in the editor via File > Import (see pdfProjectEmbed.js).
  async function buildEditablePdfPackage() {
    const result = await exportProjectPackage({
      data: buildCurrentProjectData(),
      projectName: projectNameRef.current,
      workspaceId: getWorkspaceId(),
    });
    return result.ok ? result.blob : null;
  }

  // --- Phase 7D: editable project file import ---

  const importInspectionRef = useRef(null);

  function openImportDialog() {
    setImportStage("idle");
    setImportError(null);
    setImportPreview(null);
    importInspectionRef.current = null;
    setIsImportDialogOpen(true);
  }

  function closeImportDialog() {
    setIsImportDialogOpen(false);
    importInspectionRef.current = null;
  }

  async function handleImportFileSelected(file) {
    setImportStage("inspecting");
    setImportError(null);
    const inspection = await inspectProjectPackage(file);
    if (!inspection.ok) {
      setImportError(inspection.message);
      setImportStage("error");
      return;
    }
    importInspectionRef.current = inspection;
    setImportPreview({
      projectName: inspection.manifest.projectName || "Untitled Project",
      pageCount: inspection.manifest.pageCount ?? inspection.projectJson.pages.length,
      objectCount: inspection.manifest.objectCount ?? inspection.projectJson.items.length,
      assetCount: inspection.manifest.assetCount ?? 0,
      fileSize: inspection.fileSize,
      exportedAt: inspection.manifest.exportedAt,
      migrationRequired: inspection.migrationRequired,
      missingAssetCount: (inspection.manifest.missingAssetIds || []).length,
      fromFlatPdf: inspection.manifest.fromFlatPdf === true,
      truncatedPageCount: inspection.manifest.truncatedPageCount || null,
      warnings: [],
    });
    setImportStage("preview");
  }

  async function finalizeImport(replacing) {
    const inspection = importInspectionRef.current;
    if (!inspection) return;

    const confirmed = window.confirm(
      replacing
        ? "Replace the current project with this imported one? Your current work will be backed up to Recovery first."
        : "Open this imported project? Your current work will be backed up to Recovery first."
    );
    if (!confirmed) return;

    setImportStage("importing");
    setImportProgress(null);

    const { errors, data: normalized } = validateAndRepairImportedProject(inspection.projectJson, normalizeParsedWorkspace);
    if (errors.length) {
      setImportError(errors.join(" "));
      setImportStage("error");
      return;
    }

    // Protect the outgoing state before touching anything (spec §21/§37) —
    // flush + protected recovery snapshot, same pattern recovery
    // restoration uses, plus an automatic milestone version (spec §6).
    autosaveRef.current.flush();
    await createRecoverySnapshotNow("before-replacement", true);
    await createAutoMilestone(replacing ? "before-replacement" : "before-import");

    let assetResult;
    try {
      assetResult = await importPackageAssets(inspection.zip, inspection.manifest, {
        onProgress: (current, total) => setImportProgress({ current, total }),
      });
    } catch (err) {
      setImportError(`Importing assets failed: ${err?.message || "storage error"}.`);
      setImportStage("error");
      return; // current project untouched — nothing was applied yet
    }

    const finalItems = applyAssetRemap(normalized.items, assetResult.remap);

    if (!replacing) resetWorkspaceId();

    loadWorkspaceDataIntoEditor({ ...normalized, items: finalItems });
    setProjectName(inspection.manifest.projectName || "Imported Project");

    autosaveRef.current.markDirty();
    autosaveRef.current.saveNow();
    const saveResult = autosaveRef.current.getStatus();

    setImportStage("done");
    setIsImportDialogOpen(false);
    importInspectionRef.current = null;
    const missingNote = assetResult.missingAssetIds.length + assetResult.corruptedAssetIds.length;
    setStatus(
      saveResult.status === SAVE_STATUS.SAVED
        ? `Project imported and saved.${missingNote ? ` ${missingNote} image(s) are missing and show as placeholders.` : ""}`
        : "Project imported, but saving failed. Your previous project is safely backed up in Recovery."
    );
    window.setTimeout(() => setStatus(""), 4500);
  }

  // Periodic snapshots — only while dirty, only at a safe (idle, not
  // typing/cropping) moment (spec §5).
  useEffect(() => {
    const interval = setInterval(() => {
      const autosaveStatus = autosaveRef.current.getStatus();
      if (!autosaveStatus.dirty) return;
      if (interactionModeRef.current !== "idle") return;
      if (editingTextIdRef.current) return;
      if (croppingItemIdRef.current) return;
      if (imageFillEditItemIdRef.current) return;
      if (fadeEditItemIdRef.current) return;
      createRecoverySnapshotNow("periodic-dirty");
    }, PERIODIC_SNAPSHOT_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  // Snapshot after a configured number of committed history actions while
  // dirty (spec §5) — counts committed transactions, not renders.
  const isFirstCommitCounterRunRef = useRef(true);
  useEffect(() => {
    if (isFirstCommitCounterRunRef.current) {
      isFirstCommitCounterRunRef.current = false;
      return;
    }
    snapshotCommitCounterRef.current += 1;
    if (autosaveRef.current.getStatus().dirty && snapshotCommitCounterRef.current >= COMMIT_SNAPSHOT_THRESHOLD) {
      snapshotCommitCounterRef.current = 0;
      createRecoverySnapshotNow("periodic-dirty");
    }
  }, [historyState]);

  // Startup comparison (spec §10) — runs once, before the session-marker
  // effect below overwrites the marker this reads via wasPriorSessionUnclean.
  useEffect(() => {
    if (editorMode !== "workspace") return undefined;
    let cancelled = false;
    async function runStartupRecoveryCheck() {
      if (consumeForceRecoveryFlag()) {
        // Set by the top-level error screen's "Recover unsaved work" —
        // skip the dialog and recover immediately on this boot.
        const snapshot = await getNewestValidSnapshot();
        if (!cancelled && snapshot) await handleRecoverLatest(snapshot);
        return;
      }
      if (consumeSkipRecoveryFlag()) return; // set by "Open last saved version" from the error screen
      const priorUnclean = wasPriorSessionUnclean();
      if (priorUnclean) {
        const diag = getPriorSessionDiagnostic();
        setCrashDiagnostic(diag);
        if (diag) {
          console.log("[crashDiagnostic] prior session's last recorded state:", diag);
          // Shows unconditionally (?canvasDebug=1) — the Recovery dialog
          // below only appears when there's a snapshot worth restoring,
          // which a hard Safari crash with nothing dirty to save won't have.
          logPriorCrashDiagnostic(diag);
        }
      }
      const snapshot = await getNewestValidSnapshot();
      if (cancelled || !snapshot) return;

      const savedUpdatedAt = initialWorkspace.sourceUpdatedAt || 0;
      const savedRevision = initialWorkspace.sourceRevision;
      const snapshotTimestamp = snapshot.projectUpdatedAt || snapshot.createdAt;
      // Avoids the "identical/older/only-viewport-differs" cases from
      // spec §10: requires the snapshot to be newer AND not already
      // represented by an equal-or-higher saved revision.
      const worthOffering =
        snapshotTimestamp > savedUpdatedAt && (savedRevision == null || snapshot.baseRevision == null || snapshot.baseRevision >= savedRevision);
      if (!worthOffering) return;

      setRecoveryOffer({ snapshot, reason: priorUnclean ? "unclean-session" : snapshot.reason });
    }
    runStartupRecoveryCheck();
    return () => {
      cancelled = true;
    };
    // Runs once at mount, like the other load-time checks (see the legacy-
    // asset migration effect above) — handleRecoverLatest only reads refs
    // and stable setters, so it's safe to call from this one-time effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Session-open/heartbeat/clean-close marker (spec §8) — supporting
  // evidence only, read by the effect above BEFORE this one overwrites it.
  useEffect(() => {
    // The session-open/heartbeat/clean-close marker is global (one key,
    // not per-workspace) and exists purely to support the workspace
    // recovery-offer heuristic above — running it from a template-editor
    // mount would incorrectly mark the NORMAL workspace's next session as
    // following an "unclean" close.
    if (editorMode !== "workspace") return undefined;
    const sessionId = markSessionOpen();
    sessionIdRef.current = sessionId;
    const heartbeatTimer = setInterval(() => heartbeatSession(sessionId), HEARTBEAT_INTERVAL);
    function handleUnload() {
      markSessionClosed(sessionId);
    }
    window.addEventListener("beforeunload", handleUnload);
    return () => {
      clearInterval(heartbeatTimer);
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, []);

  // Dev-only diagnostics (spec §15/Phase 7A) — inspect via
  // `window.__historyDebug()` in the browser console. Never included in a
  // production build (import.meta.env.DEV is compiled out by Vite).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__historyDebug = () => ({
      undoCount: historyState.index,
      redoCount: historyState.history.length - 1 - historyState.index,
      activeTransaction: editingTextId ? "text-edit" : croppingItemId ? "crop" : imageFillEditItemId ? "image-fill" : fadeEditItemId ? "fade" : null,
      lastCommitted: historyState.history[historyState.index]?.meta ?? null,
      historyLimit: HISTORY_LIMIT,
      approxSizeBytes: (() => {
        try {
          return JSON.stringify(historyState.history).length;
        } catch {
          return null;
        }
      })(),
    });
    return () => {
      delete window.__historyDebug;
    };
  }, [historyState, editingTextId, croppingItemId, imageFillEditItemId, fadeEditItemId]);

  const pageItems = useMemo(
    () => items.filter((item) => item.pageId === activePageId),
    [items, activePageId]
  );
  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.includes(item.id)),
    [items, selectedIds]
  );
  const hasGroupedSelection = selectedItems.some((item) => item.type === "group");
  const selectionIsAllElements = selectedItems.length > 0 && selectedItems.every((item) => item.type === "element");
  const itemsById = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);

  // Grab It's own detection lifecycle/cache/settings/hover state — see
  // grabIt/useGrabIt.js. Only ever analyzes the item grabItEditItemId
  // points at (null the rest of the time, so the hook is a no-op).
  const grabItItem = grabItEditItemId ? itemsById.get(grabItEditItemId) || null : null;
  const grabIt = useGrabIt({ item: grabItItem, enabled: !!grabItEditItemId });

  // Bundled cell-editing controls handed to TablePropertiesBar (spec §44) —
  // built here rather than inside PropertiesToolbar since it needs direct
  // access to tableCellSelection/editingTableId, not just the selected item.
  const editingTableItem = selectedItems.length === 1 && selectedItems[0].type === "table" ? selectedItems[0] : null;
  const tableEdit =
    editingTableItem && editingTableId === editingTableItem.id
      ? (() => {
          const sel = tableCellSelection;
          const anchorStyle = sel ? resolveCellStyle(editingTableItem, sel.endRow, sel.endCol) : {};
          const mergeMap = getMergeMap(editingTableItem);
          const anchorMerge = sel ? mergeMap.get(`${sel.endRow},${sel.endCol}`) : null;
          return {
            isEditing: true,
            hasSelection: !!sel,
            style: anchorStyle,
            canMerge: !!sel && canMergeRange(editingTableItem, sel),
            canUnmerge: !!anchorMerge,
            onApplyCellStyle: applyTableCellStyle,
            onSetCellFill: setTableCellFill,
            onMerge: mergeTableSelection,
            onUnmerge: unmergeTableSelection,
            onInsertRowAbove: () => insertTableRowAdjacent("above"),
            onInsertRowBelow: () => insertTableRowAdjacent("below"),
            onDeleteRow: deleteTableRowAtSelection,
            onInsertColLeft: () => insertTableColumnAdjacent("left"),
            onInsertColRight: () => insertTableColumnAdjacent("right"),
            onDeleteColumn: deleteTableColumnAtSelection,
          };
        })()
      : { isEditing: false };

  // Phase 12 — while the Timeline is open (scrubbing) or page preview is
  // actively playing, the CANVAS renders the ANIMATED frame at
  // previewTimeMs instead of the raw durable items (spec §8: "derive the
  // animated visual state from durable base geometry" — `items` itself is
  // never touched). Only the render loop below substitutes this; every
  // other consumer of `items`/`itemsById` (selection, properties panel,
  // layers, etc.) keeps reading the real, un-animated data.
  const showAnimatedFrame = timelineOpen || isPreviewPlaying;
  const displayItems = useMemo(
    () => (showAnimatedFrame ? computeAnimatedItems(items, activePageId, previewTimeMs, { reducedMotion }) : items),
    [items, activePageId, previewTimeMs, showAnimatedFrame, reducedMotion]
  );
  const displayPageItems = useMemo(() => displayItems.filter((item) => item.pageId === activePageId), [displayItems, activePageId]);
  const displayItemsById = useMemo(() => new Map(displayItems.map((it) => [it.id, it])), [displayItems]);
  // Page clipping (canvas-as-artboard): a selected item (and every leaf of a
  // selected group, same expansion the Transformer itself binds to — see
  // syncTransformerNodes) renders in the UNCLIPPED overlay below instead of
  // inside the page-bounded Group, so the full object — including the part
  // hanging off the page — stays visible and draggable while selected.
  // Nothing is exempted during playback/preview: that render approximates
  // the final export, which is always clipped to the page.
  //
  // An item crossing this boundary moves to a different React/Konva parent
  // (the page-clip Group vs. its sibling below) — a stable `key={item.id}`
  // doesn't help there, since React never reconciles across a parent
  // change: the old Konva node is destroyed and a new one created in the
  // new parent. If that boundary-crossing happens to an item that Konva
  // currently considers "being dragged" (its own selection just changed,
  // or a group ancestor's did), Konva's own destroy() cleanup calls
  // stopDrag() first, which synthesizes a real dragend for the OLD node —
  // arriving after this same id's entry may have already been cleared (or
  // overwritten by a newer drag) in dragOriginsRef, crashing onItemDragEnd
  // on a missing start position. Freezing an in-progress drag's ids at
  // whichever side of the boundary they started on (captured once in
  // onItemDragStart) keeps the node's parent — and identity — stable for
  // the entire gesture; it's free to cross again once the drag ends.
  const unclippedRenderIds = useMemo(() => {
    const natural = isPreviewPlaying ? new Set() : new Set(expandToLeafIds(displayItems, selectedIds));
    if (interactionMode === "dragging" && dragOriginsRef.current) {
      const { startPositions, frozenUnclippedIds } = dragOriginsRef.current;
      startPositions.forEach((_pos, id) => {
        if (frozenUnclippedIds.has(id)) natural.add(id);
        else natural.delete(id);
      });
    }
    return natural;
  }, [displayItems, selectedIds, isPreviewPlaying, interactionMode]);
  const unclippedRenderIdsRef = useRef(unclippedRenderIds);
  useEffect(() => {
    unclippedRenderIdsRef.current = unclippedRenderIds;
  }, [unclippedRenderIds]);
  const isSelectionLocked =
    selectedItems.length > 0 && selectedItems.every((item) => isEffectivelyLocked(item, itemsById));
  // Crop is offered in the selection pill / context menu for a single
  // unlocked image, or a frame that holds a photo (same rules as
  // enterCropMode itself).
  const canCropSelection =
    selectedItems.length === 1 &&
    !isEffectivelyLocked(selectedItems[0], itemsById) &&
    ((selectedItems[0].type === "image" && !!selectedItems[0].assetId) ||
      (selectedItems[0].type === "frame" && !!selectedItems[0].contentAssetId));
  const selectedBoundsContent = useMemo(() => {
    if (selectedItems.length === 0) return null;
    return unionBounds(selectedItems.map(getItemBounds));
  }, [selectedItems]);

  // Stable — safe to call from the useCallback([])-wrapped drag handlers
  // below without stale closures. Accepts either a concrete next-items
  // array OR an updater function `(prevItems) => nextItems` — the updater
  // form is what lets a caller (e.g. commitEditingText) commit "whatever
  // the current pending state is". Resolved against itemsRef.current
  // (NOT the render-scope `items` closure, and NOT via a nested setState
  // updater) so it's correct even when called synchronously right after a
  // non-committing update in the same tick (e.g. paste: live-update then
  // immediately flush, no render in between) — itemsRef.current is kept
  // synchronously current by every items-touching call below, not just by
  // the per-render mirror at the top of the component.
  //
  // History snapshots capture {items, pages} together (see historyState
  // init above) so page actions are undoable too; commit() only ever
  // *changes* items, but still snapshots the CURRENT pages (via pagesRef)
  // alongside it so an interleaved undo stream stays consistent.
  //
  // historyStateRef is likewise updated synchronously (not just per-render)
  // so a flush-then-undo happening in the same tick — Cmd+Z while still
  // inside an active text edit, see undo()/redo() and useKeyboardShortcuts
  // — sees the entry this commit just pushed rather than a stale index.
  //
  // `meta` describes the action for the history entry (type/label/affected
  // ids — see history.js's pushHistoryEntry) — every call site below passes
  // one; a same-shaped default is only a safety net, not meant to be relied
  // on. pushHistoryEntry itself no-ops (returns prevHistory unchanged) when
  // resolvedItems/resolvedPages are equivalent to the current top entry, so
  // callers don't need their own "did anything actually change" checks.
  // Last-line enforcement for the trial/payment-lock: commit/commitPages/
  // commitBoth/commitGuides and updateItem's non-committing branch are the
  // only places that ever persist an item/page/guide change (see their own
  // comments below) — guarding here catches everything the isEffectivelyLocked
  // shadow above can't, chiefly property-toolbar edits (color/font/etc via
  // updateItems), which never consult per-item lock state.
  function blockEditIfLocked() {
    setStatus("Your trial has ended — subscribe to keep editing.");
    window.setTimeout(() => setStatus(""), 3000);
  }

  const commit = useCallback((nextItemsOrUpdater, meta = { type: "edit", label: "Edit" }) => {
    if (!canEditRef.current) return blockEditIfLocked();
    const resolvedItems =
      typeof nextItemsOrUpdater === "function" ? nextItemsOrUpdater(itemsRef.current) : nextItemsOrUpdater;
    itemsRef.current = resolvedItems;
    setItems(resolvedItems);
    const nextHistory = pushHistoryEntry(historyStateRef.current, resolvedItems, pagesRef.current, meta, guidesRef.current);
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);
  }, []);

  // Sibling to commit() for actions that change `pages` (add/duplicate/
  // delete/reorder/resize/rename/background/precision settings) — same
  // shape, snapshots the current items alongside the new pages value.
  const commitPages = useCallback((nextPagesOrUpdater, meta = { type: "edit", label: "Edit" }) => {
    if (!canEditRef.current) return blockEditIfLocked();
    const resolvedPages =
      typeof nextPagesOrUpdater === "function" ? nextPagesOrUpdater(pagesRef.current) : nextPagesOrUpdater;
    pagesRef.current = resolvedPages;
    setPages(resolvedPages);
    const nextHistory = pushHistoryEntry(historyStateRef.current, itemsRef.current, resolvedPages, meta, guidesRef.current);
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);
  }, []);

  // For actions that change BOTH items and pages as one atomic undo step
  // (e.g. deleting a page also deletes its items). Callers that also need
  // to change guides in the SAME undo step (e.g. inserting a reusable page
  // that carries its own guides) set guidesRef.current/setGuides BEFORE
  // calling this — pushHistoryEntry below always snapshots whatever
  // guidesRef.current holds at call time.
  const commitBoth = useCallback((nextItems, nextPages, meta = { type: "edit", label: "Edit" }) => {
    if (!canEditRef.current) return blockEditIfLocked();
    const nextHistory = pushHistoryEntry(historyStateRef.current, nextItems, nextPages, meta, guidesRef.current);
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);
    itemsRef.current = nextItems;
    setItems(nextItems);
    pagesRef.current = nextPages;
    setPages(nextPages);
  }, []);

  // Phase 10 — the guide-equivalent of commit()/commitPages(): one
  // history transaction per committed guide change (add/move/delete/lock/
  // color/label — spec §76), items/pages carried forward unchanged.
  const commitGuides = useCallback((nextGuidesOrUpdater, meta = { type: "edit-guide", label: "Edit guide" }) => {
    if (!canEditRef.current) return blockEditIfLocked();
    const resolvedGuides =
      typeof nextGuidesOrUpdater === "function" ? nextGuidesOrUpdater(guidesRef.current) : nextGuidesOrUpdater;
    guidesRef.current = resolvedGuides;
    setGuides(resolvedGuides);
    const nextHistory = pushHistoryEntry(historyStateRef.current, itemsRef.current, pagesRef.current, meta, resolvedGuides);
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);
  }, []);

  function updateItem(id, changes, commitChange = true, meta = { type: "edit-property", label: "Edit object", itemIds: [id] }) {
    if (commitChange) {
      const next = itemsRef.current.map((item) => (item.id === id ? { ...item, ...changes, updatedAt: Date.now() } : item));
      commit(next, meta);
    } else {
      // This branch bypasses commit() entirely (see its own comment), so
      // it needs the same lock guard commit() applies to itself.
      if (!canEditRef.current) return blockEditIfLocked();
      // Resolved against itemsRef.current (see commit() above) — typing
      // fires several non-committing updates per second, and each must
      // see the previous one's result, including within the same tick
      // (paste/format/list-toggle all live-update then immediately flush
      // with no render in between).
      const next = itemsRef.current.map((item) => (item.id === id ? { ...item, ...changes, updatedAt: Date.now() } : item));
      itemsRef.current = next;
      setItems(next);
    }
  }

  // Batched sibling to updateItem — edits every id in one pass and commits
  // exactly one history entry, so a mixed-selection field edit (see
  // MultiSelectPropertiesBar) doesn't push N undo entries for one action.
  function updateItems(ids, changes, meta) {
    const idSet = new Set(ids);
    const now = Date.now();
    const next = items.map((item) => (idSet.has(item.id) ? { ...item, ...changes, updatedAt: now } : item));
    commit(next, meta || { type: "edit-property", label: ids.length > 1 ? `Edit ${ids.length} objects` : "Edit object", itemIds: ids });
  }

  // --- Phase 12: animation CRUD (spec §17/§18/§55 — one history
  // transaction per commit, never per preview/playback frame). All reuse
  // the existing updateItem()/commit() machinery rather than a parallel
  // history path — see animationService.js for the pure item-editing
  // helpers these just wrap. ---

  function applyAnimation(itemId, stage, presetId, overrides = {}) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    const updated = applyAnimationToItem(item, { stage, presetId, pageId: item.pageId, overrides });
    updateItem(itemId, { animations: updated.animations }, true, {
      type: "apply-animation",
      label: `Apply ${stage} animation`,
      itemIds: [itemId],
    });
  }

  // Applies the same preset to every id in `itemIds`, optionally staggering
  // each object's startTime (spec §20/§21) — one grouped history entry.
  function applyAnimationToSelection(itemIds, stage, presetId, { overrides = {}, staggerDelayMs = 0, reverseOrder = false } = {}) {
    if (itemIds.length === 0) return;
    const startTimes = staggerDelayMs > 0 ? computeStaggerStartTimes(itemIds, { baseStartTime: overrides.startTime || 0, staggerDelayMs, reverseOrder }) : null;
    const idSet = new Set(itemIds);
    const now = Date.now();
    const next = itemsRef.current.map((item) => {
      if (!idSet.has(item.id)) return item;
      const perItemOverrides = startTimes ? { ...overrides, startTime: startTimes.get(item.id) } : overrides;
      const updated = applyAnimationToItem(item, { stage, presetId, pageId: item.pageId, overrides: perItemOverrides });
      return { ...updated, updatedAt: now };
    });
    commit(next, { type: "apply-animation-sequence", label: `Apply animation to ${itemIds.length} objects`, itemIds });
  }

  function removeAnimation(itemId, animationId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, { animations: removeAnimationById(item, animationId).animations }, true, {
      type: "remove-animation",
      label: "Remove animation",
      itemIds: [itemId],
    });
  }

  function removeAnimationStage(itemId, stage) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, { animations: removeStageAnimations(item, stage).animations }, true, {
      type: "remove-animation",
      label: `Remove ${stage} animation`,
      itemIds: [itemId],
    });
  }

  function removeAllItemAnimations(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    const updated = removeAllAnimations(item);
    updateItem(itemId, { animations: updated.animations, motionPath: undefined }, true, {
      type: "remove-animation",
      label: "Remove all animations",
      itemIds: [itemId],
    });
  }

  // Bulk removal — spec §18: shows affected count in the UI (AnimationPanel),
  // is undoable, preserves the visual base state (removing an animation
  // never touches x/y/width/height/rotation/opacity themselves).
  function removeAllAnimationsFromSelection(itemIds) {
    const idSet = new Set(itemIds);
    const now = Date.now();
    const next = itemsRef.current.map((item) => (idSet.has(item.id) ? { ...removeAllAnimations(item), updatedAt: now } : item));
    commit(next, { type: "remove-animation", label: `Remove animations from ${itemIds.length} objects`, itemIds });
  }

  function removeAllAnimationsFromPage(pageId) {
    const affected = itemsRef.current.filter((it) => it.pageId === pageId && (it.animations?.length || it.motionPath));
    if (affected.length === 0) return;
    const now = Date.now();
    const next = itemsRef.current.map((item) => (item.pageId === pageId ? { ...removeAllAnimations(item), updatedAt: now } : item));
    commit(next, { type: "remove-animation", label: "Remove all animations on page", pageIds: [pageId], itemIds: affected.map((i) => i.id) });
  }

  function updateAnimationTiming(itemId, animationId, changes) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, { animations: updateAnimation(item, animationId, changes).animations }, true, {
      type: "edit-animation-timing",
      label: "Edit animation timing",
      itemIds: [itemId],
    });
  }

  function setItemMotionPath(itemId, motionPath) {
    updateItem(itemId, { motionPath }, true, { type: "edit-motion-path", label: "Edit motion path", itemIds: [itemId] });
  }

  function removeItemMotionPath(itemId) {
    updateItem(itemId, { motionPath: undefined }, true, { type: "edit-motion-path", label: "Remove motion path", itemIds: [itemId] });
  }

  function setPageDuration(pageId, durationMs) {
    commitPages(pagesRef.current.map((p) => (p.id === pageId ? { ...p, duration: clampPageDuration(durationMs) } : p)), {
      type: "page-duration",
      label: "Change page duration",
      pageIds: [pageId],
    });
  }

  // spec §31 — extends (never silently shortens) the page to fit its
  // latest animation end time.
  function fitPageDurationToContent(pageId) {
    const latest = latestAnimationEndTime(itemsRef.current, pageId);
    if (latest <= 0) return;
    setPageDuration(pageId, Math.max(latest, DEFAULT_PAGE_DURATION_MS));
  }

  function applyDurationToAllPages(durationMs) {
    const clamped = clampPageDuration(durationMs);
    commitPages(pagesRef.current.map((p) => ({ ...p, duration: clamped })), {
      type: "page-duration",
      label: "Apply duration to all pages",
      pageIds: pagesRef.current.map((p) => p.id),
    });
  }

  function setPageTransition(pageId, transitionChanges) {
    const page = pagesRef.current.find((p) => p.id === pageId);
    const next = clampTransition({ ...(page?.transition || defaultTransition()), ...transitionChanges });
    commitPages(pagesRef.current.map((p) => (p.id === pageId ? { ...p, transition: next } : p)), {
      type: "page-transition",
      label: "Change page transition",
      pageIds: [pageId],
    });
  }

  function applyTransitionToAllPages(transitionChanges) {
    const next = clampTransition({ ...defaultTransition(), ...transitionChanges });
    commitPages(pagesRef.current.map((p) => ({ ...p, transition: next })), {
      type: "page-transition",
      label: "Apply transition to all pages",
      pageIds: pagesRef.current.map((p) => p.id),
    });
  }

  function updatePresentationSettings(changes) {
    setPresentationSettings((prev) => clampPresentationSettings({ ...prev, ...changes }));
  }

  // --- Phase 12: editor preview playback (spec §46/§56 — runtime-only,
  // never committed/autosaved) ---

  function playPagePreview() {
    previewEngineRef.current.setDuration(activePage?.duration || DEFAULT_PAGE_DURATION_MS);
    previewEngineRef.current.play();
    setIsPreviewPlaying(true);
  }
  function pausePagePreview() {
    previewEngineRef.current.pause();
    setIsPreviewPlaying(false);
  }
  function stopPagePreview() {
    previewEngineRef.current.stop();
    setIsPreviewPlaying(false);
    setPreviewTimeMs(0);
  }
  function seekPagePreview(ms) {
    previewEngineRef.current.seek(ms);
    setPreviewTimeMs(ms);
  }

  // Bulk flip toggles each selected item's OWN current flip state (unlike
  // updateItems, which would set every item to the same shared value) —
  // one commit for the whole multi-selection (spec §51).
  function bulkFlipSelection(ids, axis) {
    const idSet = new Set(ids);
    const field = axis === "x" ? "flipX" : "flipY";
    const now = Date.now();
    const next = items.map((item) => (idSet.has(item.id) ? { ...item, [field]: !item[field], updatedAt: now } : item));
    commit(next, { type: "flip", label: ids.length > 1 ? `Flip ${ids.length} objects` : "Flip object", itemIds: ids });
  }

  function addItem(partial, label) {
    const now = Date.now();
    const newId = crypto.randomUUID();
    const next = [
      ...items,
      {
        id: newId,
        pageId: activePageId,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        createdAt: now,
        updatedAt: now,
        ...partial,
      },
    ];
    const typeLabel = partial.type ? partial.type[0].toUpperCase() + partial.type.slice(1) : "object";
    // Same crash-survivable write recordDragDiagnostic does for drags (see
    // its definition below) — reported iPhone Safari crashes on ADDING an
    // element, not just dragging one, and until now nothing recorded state
    // for that path, so a crash there left the diagnostic panel empty.
    // Written before addItem's own commit() (and the new node's decode/
    // mount work that follows it) so it captures state at the moment the
    // add was requested, same as "drag-start" does before its gesture.
    recordDragDiagnostic("add-item", { itemType: partial.type });
    commit(next, { type: "add-object", label: label || `Add ${typeLabel}`, itemIds: [newId], pageIds: [activePageId] });
    setSelectedIds([newId]);
  }

  // Default insert sizes are made for full-size pages; a label is about
  // 1in tall, so on a label page they're scaled down to fit within 80% of
  // it (the same rule addImageItem already applies to images). Ordinary
  // pages keep the normal sizes (k = 1).
  function labelInsertScale(width, height) {
    if (!labelSheet?.pageIds.has(activePageId)) return 1;
    return Math.min(1, (activePage.width * 0.8) / Math.max(1, width), (activePage.height * 0.8) / Math.max(1, height));
  }

  function addText(presetKey = "heading") {
    const preset = getPresetByKey(presetKey) || getPresetByKey("heading");
    const presetText = PANEL_STRINGS[language].text.presets[preset.key]?.text ?? preset.text;
    const k = labelInsertScale(preset.width, preset.height);
    addItem({
      type: "text",
      ...getDefaultProps("text"),
      ...centerPositionFor(preset.width * k, preset.height * k),
      text: presetText,
      width: preset.width * k,
      height: preset.height * k,
      fontSize: Math.max(4, Math.round(preset.fontSize * k)),
      fontWeight: preset.fontWeight,
      italic: !!preset.italic,
      align: preset.align,
      lineHeight: preset.lineHeight,
      letterSpacing: preset.letterSpacing * k,
      textTransform: preset.textTransform || "none",
      autoSize: preset.autoSize,
      fontFamily: "Arial",
      fill: "#111827",
      // Heading/Subheading only: dragging the selection handles stretches
      // the letters themselves (textScaleX/textScaleY — see
      // richText.js's textStretch and handleTransformEnd).
      ...(preset.key === "heading" || preset.key === "subheading" ? { stretchText: true, textScaleX: 1, textScaleY: 1 } : {}),
    }, "Add text");
  }

  // Center placement on the active page (not screen coordinates) — correct
  // regardless of current scroll/pan position, satisfying "if the active
  // page is outside the viewport, place the object in the page center."
  function centerPositionFor(width, height) {
    return { x: activePage.width / 2 - width / 2, y: activePage.height / 2 - height / 2 };
  }

  // `outline`: the Elements panel's "Outline shapes" row — same shape,
  // hollow (no fill) with a visible border instead.
  function addShape(shapeKind = "rectangle", { outline = false } = {}) {
    const k = labelInsertScale(200, 200);
    const width = 200 * k;
    const height = 200 * k;
    addItem(
      {
        type: "shape",
        ...centerPositionFor(width, height),
        width,
        height,
        ...getDefaultProps("shape", shapeKind),
        ...(outline ? { fill: "transparent", stroke: "#111827", strokeWidth: Math.max(1, Math.round(4 * k)) } : {}),
      },
      `Add ${shapeKind}`
    );
  }

  function addLine(lineKind = "straight") {
    const width = 260 * labelInsertScale(260, 1);
    addItem(
      {
        type: "line",
        ...centerPositionFor(width, 0),
        width,
        ...getDefaultProps("line", lineKind),
      },
      `Add ${lineKind} line`
    );
  }

  function addIcon(iconName) {
    const k = labelInsertScale(80, 80);
    const width = 80 * k;
    const height = 80 * k;
    addItem(
      {
        type: "icon",
        ...centerPositionFor(width, height),
        width,
        height,
        ...getDefaultProps("icon", iconName),
      },
      "Add icon"
    );
  }

  // Places a library design element (Elements panel → Design elements).
  // `entry` is the panel's catalog entry (or the same fields carried by a
  // drag payload); only its permanent key, source path, name and natural
  // size are stored on the item. Always inserted at the artwork's original
  // aspect ratio, sized to a comfortable fraction of the page and centered
  // on `centerPosition` (a drop point) or the page center.
  function addElementItem(entry, centerPosition) {
    if (!entry?.src || !entry?.key) return;
    const page = activePageRef.current || activePage;
    const naturalWidth = Math.max(1, Number(entry.width) || 100);
    const naturalHeight = Math.max(1, Number(entry.height) || 100);
    const longest = Math.max(naturalWidth, naturalHeight);
    const target = Math.min(Math.max(longest, 120), 480, page.width * 0.6, page.height * 0.6);
    const baseWidth = naturalWidth * (target / longest);
    const baseHeight = naturalHeight * (target / longest);
    const k = labelInsertScale(baseWidth, baseHeight);
    const width = baseWidth * k;
    const height = baseHeight * k;
    const center = centerPosition || { x: page.width / 2, y: page.height / 2 };
    addItem(
      {
        type: "element",
        parentId: null,
        ...getDefaultProps("element"),
        elementKey: entry.key,
        src: entry.src,
        name: entry.name || "Element",
        naturalWidth,
        naturalHeight,
        x: center.x - width / 2,
        y: center.y - height / 2,
        width,
        height,
      },
      `Add ${entry.name || "element"}`
    );
  }

  function addFrame(frameKind = "rectangle") {
    const k = labelInsertScale(240, 240);
    const width = 240 * k;
    const height = 240 * k;
    addItem(
      {
        type: "frame",
        ...centerPositionFor(width, height),
        width,
        height,
        ...getDefaultProps("frame", frameKind),
      },
      "Add frame"
    );
  }

  function addChart(chartKind = "bar") {
    const width = 400;
    const height = 300;
    addItem(
      {
        type: "chart",
        ...centerPositionFor(width, height),
        width,
        height,
        ...getDefaultProps("chart", chartKind),
      },
      `Add ${CHART_KINDS[chartKind]?.label || "chart"}`
    );
  }

  function addTable(rows = 3, columns = 3) {
    const defaultProps = getDefaultProps("table", { rows, columns });
    const { totalWidth, totalHeight } = computeTableLayout(defaultProps);
    addItem(
      {
        type: "table",
        ...centerPositionFor(totalWidth, totalHeight),
        width: totalWidth,
        height: totalHeight,
        ...defaultProps,
      },
      "Add table"
    );
  }

  // Adds an already-uploaded asset to the active page — used by clicking/
  // dragging an Uploads panel thumbnail, dropping a file, and pasting.
  // `centerPosition` (if given) is the point the image's CENTER should
  // land on (a drop/paste point); omitted, it defaults to the page center.
  // Aspect ratio is always preserved and the box is scaled down if the
  // asset is larger than a reasonable fraction of the page, per spec §8.
  async function addImageItem(assetId, centerPosition) {
    const meta = await getAssetMeta(assetId);
    const naturalWidth = meta?.width || 350;
    const naturalHeight = meta?.height || 260;
    const maxWidth = Math.min(activePageRef.current.width * 0.8, 480);
    const maxHeight = Math.min(activePageRef.current.height * 0.8, 480);
    const shrink = Math.min(1, maxWidth / naturalWidth, maxHeight / naturalHeight);
    const width = naturalWidth * shrink;
    const height = naturalHeight * shrink;
    const center = centerPosition || {
      x: activePageRef.current.width / 2,
      y: activePageRef.current.height / 2,
    };
    const now = Date.now();
    const newItem = {
      id: crypto.randomUUID(),
      type: "image",
      pageId: activePageId,
      parentId: null,
      ...getDefaultProps("image"),
      assetId,
      naturalWidth,
      naturalHeight,
      x: center.x - width / 2,
      y: center.y - height / 2,
      width,
      height,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      createdAt: now,
      updatedAt: now,
    };
    commit((prev) => [...prev, newItem], { type: "add-object", label: "Add image", itemIds: [newItem.id], pageIds: [activePageId] });
    setSelectedIds([newItem.id]);
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Unable to read image."));
      };
      img.src = url;
    });
  }

  // Generates a QR code PNG for the given text/URL, registers it as a
  // library asset (so it behaves exactly like any other uploaded image —
  // draggable, resizable, cacheable, syncs to the cloud), then places it
  // on the page via addImageItem. When a logoFile is given, it's composited
  // over the center on a white pad — error correction bumps up to "H" so
  // the code stays scannable despite the covered modules.
  async function addQrCode(text, logoFile) {
    const value = (text || "").trim();
    if (!value) return;
    const size = 512;
    const canvas = document.createElement("canvas");
    try {
      await QRCode.toCanvas(canvas, value, {
        width: size,
        margin: 1,
        errorCorrectionLevel: logoFile ? "H" : "M",
      });
    } catch {
      setStatus("Couldn't generate QR code.");
      return;
    }
    if (logoFile) {
      try {
        const logo = await loadImageFromFile(logoFile);
        const ctx = canvas.getContext("2d");
        const logoSize = size * 0.2;
        const pad = logoSize * 0.18;
        const boxSize = logoSize + pad * 2;
        const boxX = (size - boxSize) / 2;
        const boxY = (size - boxSize) / 2;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(boxX, boxY, boxSize, boxSize);
        ctx.drawImage(logo, (size - logoSize) / 2, (size - logoSize) / 2, logoSize, logoSize);
      } catch {
        // Keep the plain QR code rather than failing the whole action.
      }
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) {
      setStatus("Couldn't generate QR code.");
      return;
    }
    const file = new File([blob], "QR code.png", { type: "image/png" });
    const result = await uploadFileToLibrary(file, { name: `QR code: ${value}`, sourceType: "qrcode" });
    if (result.id) addImageItem(result.id);
  }

  // Generates a barcode PNG for the given text, registers it as a library
  // asset (same treatment as the QR code path above), then places it on
  // the page via addImageItem.
  async function addBarcode(text) {
    const value = (text || "").trim();
    if (!value) return;
    const canvas = document.createElement("canvas");
    try {
      JsBarcode(canvas, value, {
        format: "CODE128",
        width: 2,
        height: 100,
        margin: 10,
        displayValue: true,
      });
    } catch {
      setStatus("Couldn't generate barcode.");
      return;
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) {
      setStatus("Couldn't generate barcode.");
      return;
    }
    const file = new File([blob], "Barcode.png", { type: "image/png" });
    const result = await uploadFileToLibrary(file, { name: `Barcode: ${value}`, sourceType: "barcode" });
    if (result.id) addImageItem(result.id);
  }

  // Sets (or replaces) a frame's content in one call — used by dragging an
  // upload onto an empty/filled frame, clicking an image while an empty
  // frame is selected, or the frame's Add/Replace image button. Always
  // resets to a centered Fill crop (spec §21/§13's recommended behavior),
  // and preserves the frame's own position/size/rotation/group membership.
  function setFrameContent(frameId, assetId, meta) {
    updateItem(
      frameId,
      {
        contentAssetId: assetId,
        naturalWidth: meta?.width || null,
        naturalHeight: meta?.height || null,
        crop: { ...DEFAULT_FOCAL_CROP },
      },
      true,
      { type: "replace-frame-content", label: "Replace frame image", itemIds: [frameId] }
    );
    setSelectedIds([frameId]);
  }

  function removeFrameContent(frameId) {
    updateItem(
      frameId,
      { contentAssetId: null, crop: { ...DEFAULT_FOCAL_CROP } },
      true,
      { type: "remove-frame-content", label: "Remove frame image", itemIds: [frameId] }
    );
  }

  // Creates a standalone image object carrying the frame's current visible
  // crop/adjustments/flip forward, at the frame's own bounds, then empties
  // the frame back to a placeholder — the frame is preserved, not removed.
  function extractFrameContent(frameId) {
    const frame = itemsRef.current.find((it) => it.id === frameId);
    if (!frame?.contentAssetId) return;
    const now = Date.now();
    const newImage = {
      id: crypto.randomUUID(),
      type: "image",
      pageId: frame.pageId,
      parentId: frame.parentId,
      ...getDefaultProps("image"),
      assetId: frame.contentAssetId,
      naturalWidth: frame.naturalWidth,
      naturalHeight: frame.naturalHeight,
      // The frame keeps the focal-crop model; the new standalone image
      // uses the rect model, so its equivalent crop needs converting
      // (frame.width/height double as both the frame's own box and its
      // content box here since extractFrameContent carries the image
      // forward at the frame's own bounds, below).
      crop: legacyFocalCropToRect(frame.crop, frame.width, frame.height, frame.naturalWidth, frame.naturalHeight),
      adjustments: { ...normalizeAdjustments(frame.adjustments) },
      flipX: frame.flipX,
      flipY: frame.flipY,
      x: frame.x,
      y: frame.y,
      width: frame.width,
      height: frame.height,
      rotation: frame.rotation,
      opacity: frame.opacity,
      locked: false,
      hidden: false,
      createdAt: now,
      updatedAt: now,
    };
    commit(
      (prev) => [
        ...prev.map((it) => (it.id === frameId ? { ...it, contentAssetId: null, crop: { ...DEFAULT_FOCAL_CROP } } : it)),
        newImage,
      ],
      { type: "extract-frame-content", label: "Extract frame image", itemIds: [frameId, newImage.id] }
    );
    setSelectedIds([newImage.id]);
  }

  // Double-click model (Phase 5 decision 6): drills one level deeper into
  // a group hierarchy per click, choosing the immediate child on the path
  // to the clicked leaf; once there's no more group between the current
  // entry level and the leaf, falls back to type-specific behavior
  // (starting inline text edit — the only Phase 4 double-click meaning).
  // useCallback with an empty dep array (reading live state off itemsRef/
  // enteredGroupIdRef, matching handleSelect/handleItemContextMenu right
  // above) rather than a plain function declaration — this prop is handed
  // to every single DesignNode on the page (onItemDblClick), and a plain
  // function is a brand-new reference on every App render, which defeats
  // DesignNode's React.memo for every item, every render. That's cheap
  // desktop-side, but on iPhone it meant every rendered item was fully
  // re-reconciled on every one of the (throttled, but still frequent)
  // drag-overlay state commits — sustained over a multi-second drag, heavy
  // enough to crash Safari's tab process.
  const handleItemDblClick = useCallback((itemId, clientX, clientY) => {
    if (Date.now() - lastPhoneDragEndRef.current < 400) return; // see handleItemTapSelect
    const liveItems = itemsRef.current;
    const chain = getAncestorChain(liveItems, itemId); // [itemId, parent, ..., topmost]
    const enteredGroupIdNow = enteredGroupIdRef.current;
    const enteredIdx = enteredGroupIdNow ? chain.indexOf(enteredGroupIdNow) : -1;

    if (enteredIdx > 0) {
      const nextLevelId = chain[enteredIdx - 1];
      const nextItem = liveItems.find((it) => it.id === nextLevelId);
      if (nextItem?.type === "group") {
        setEnteredGroupId(nextLevelId);
        setSelectedIds([itemId]);
        return;
      }
    } else if (enteredIdx === -1 && chain.length > 1) {
      const topGroupId = chain[chain.length - 1];
      const topItem = liveItems.find((it) => it.id === topGroupId);
      if (topItem?.type === "group") {
        setEnteredGroupId(topGroupId);
        setSelectedIds([itemId]);
        return;
      }
    }

    const item = liveItems.find((it) => it.id === itemId);
    const liveItemsById = new Map(liveItems.map((it) => [it.id, it]));
    if (item?.type === "text" && !isEffectivelyLocked(item, liveItemsById)) enterTextEdit(itemId, clientX, clientY);
    else if (item?.type === "image" && !isEffectivelyLocked(item, liveItemsById)) enterCropMode(itemId);
    else if (item?.type === "frame" && item.contentAssetId && !isEffectivelyLocked(item, liveItemsById)) enterCropMode(itemId);
    else if (item?.type === "shape" && item.fillImage?.assetId && !isEffectivelyLocked(item, liveItemsById)) enterImageFillEditMode(itemId);
    else if (item?.type === "table" && !isEffectivelyLocked(item, liveItemsById)) enterTableEditMode(itemId);
    else if (item?.type === "chart" && !isEffectivelyLocked(item, liveItemsById)) enterChartStyleMode(itemId);
  }, []);

  function enterChartStyleMode(itemId) {
    setSelectedIds([itemId]);
    setChartStyleOpenRequest((n) => n + 1);
  }

  // --- Inline text editing (Phase 4) ---

  function enterTextEdit(itemId, clientX, clientY) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    // Built fresh from itemsRef rather than closing over the render-scoped
    // itemsById memo: this is also called from the Enter-key shortcut
    // effect below, whose handler is captured once at mount (empty deps)
    // and would otherwise walk a permanently stale ancestor map.
    if (!item || isEffectivelyLocked(item, new Map(itemsRef.current.map((it) => [it.id, it])))) return;
    if (grabItEditItemIdRef.current) exitGrabItMode();
    setSelectedIds([itemId]);
    pendingCaretPointRef.current = clientX != null ? { x: clientX, y: clientY } : null;
    setEditingTextId(itemId);
  }

  function exitTextEdit() {
    if (!editingTextId) return;
    overlayRef.current?.flush();
    setEditingTextId(null);
    setActiveListType(null);
  }

  // "Flexible" sizing (both the "auto-width" and "auto-height" choices —
  // spec: they behave identically now, see measureFlexibleTextBox's own
  // header comment) applies to any text box the user hasn't explicitly
  // pinned to a manual size. "fixed" boxes are a deliberate manual size
  // (spec: keep the existing clip/overflow-badge behavior); curved text
  // has no wrap/box model at all (CurvedTextNode bypasses layoutRichText
  // entirely).
  function textIsFlexibleBox(item) {
    return !!item && !item.curve && item.autoSize !== "fixed";
  }

  // Which point of a flexible text box stays put while it grows/shrinks to
  // fit its text — the side its alignment reads from, so the words
  // themselves never shift: left-aligned text keeps its left edge,
  // centered text its center, right-aligned text its right edge. As a
  // fraction of the box width (0 / 0.5 / 1).
  function textAnchorFraction(item) {
    return item?.align === "center" ? 0.5 : item?.align === "right" ? 1 : 0;
  }

  // How far a flexible text box is allowed to grow before it must wrap: up
  // to the page edge on whichever side(s) it grows toward from its anchor
  // (see textAnchorFraction), so a line that reaches the edge continues on
  // the next line instead of running off the canvas — while typing and on
  // format changes too.
  function availableTextWidth(item) {
    const pageWidth = activePageRef.current?.width || 0;
    const fraction = textAnchorFraction(item);
    const anchor = (item?.x || 0) + (item?.width || 0) * fraction;
    // A box whose anchor is already off the page (dragged there, or saved
    // before this cap existed) has no room toward the edge to measure —
    // let it wrap at a page's width rather than crushing it to nothing.
    if (anchor < 0 || anchor > pageWidth) return Math.max(20, pageWidth);
    const room = fraction === 0.5 ? 2 * Math.min(anchor, pageWidth - anchor) : fraction === 1 ? anchor : pageWidth - anchor;
    return Math.max(20, room);
  }

  // x/y for a flexible box re-fitted from item.width to `width`, keeping
  // its anchor point where it was (along the box's own rotated top edge).
  function anchoredTextPosition(item, width) {
    const shift = ((item.width || 0) - width) * textAnchorFraction(item);
    const radians = ((item.rotation || 0) * Math.PI) / 180;
    return { x: item.x + shift * Math.cos(radians), y: item.y + shift * Math.sin(radians) };
  }

  function updateEditingTextLive(richText) {
    const changes = { richText, text: plainTextOf(richText) };
    const item = itemsRef.current.find((it) => it.id === editingTextId);
    // Recomputed on every keystroke/paste but folded into the same
    // non-committing update those already are (see updateItem's
    // commitChange=false branch) — commitEditingText's debounced flush
    // still lands it as exactly one undo step, never one per measurement.
    // Only width/height are ever written here — font size never changes
    // as a side effect of typing or resizing (only the font-size toolbar
    // control changes it, see applyTextFormat).
    if (textIsFlexibleBox(item)) {
      const fit = measureFlexibleTextBox({ ...item, ...changes }, richText, availableTextWidth(item));
      Object.assign(changes, anchoredTextPosition(item, fit.width));
      changes.width = fit.width;
      changes.height = fit.height;
    }
    updateItem(editingTextId, changes, false);
  }

  function commitEditingText() {
    // Updater form (see commit() above) — guarantees this reads whatever
    // richText the immediately-preceding updateEditingTextLive() call just
    // queued, even called synchronously right after it in the same tick.
    // A Standard Document header/footer reads the same on every page, so
    // its text is copied onto the matching band of every other page.
    commit(
      (prevItems) => {
        const edited = prevItems.find((it) => it.id === editingTextIdRef.current);
        if (!edited?.documentBand) return prevItems;
        const now = Date.now();
        return prevItems.map((it) =>
          it.documentBand === edited.documentBand && it.id !== edited.id && (it.richText !== edited.richText || it.text !== edited.text)
            ? { ...it, richText: edited.richText, text: edited.text, updatedAt: now }
            : it
        );
      },
      { type: "text-edit", label: "Edit text", itemIds: editingTextIdRef.current ? [editingTextIdRef.current] : [] }
    );
  }

  // Lets TextEditOverlay's own drag-margin frame reposition the object
  // without leaving edit mode — same non-committing-live-update-then-one-
  // commit-on-release shape as updateEditingTextLive/commitEditingText
  // above (and liveCropChange/commitCropGesture for crop mode).
  function moveEditingTextLive(x, y) {
    updateItem(editingTextId, { x, y }, false);
  }

  function commitEditingTextMove() {
    commit((prevItems) => prevItems, { type: "move", label: "Move object", itemIds: editingTextIdRef.current ? [editingTextIdRef.current] : [] });
  }

  // --- Table cell-edit mode (spec §5/§43) — parallel in shape to crop
  // mode/image-fill mode above: entering doesn't touch history; each
  // discrete cell/row/column mutation below commits exactly once via
  // updateItem's default commitChange=true, so every one of them is its
  // own undo step for free. ---

  function enterTableEditMode(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    // Fresh from itemsRef, not the render-scoped itemsById memo — this is
    // called from handleItemDblClick, a useCallback captured once with an
    // empty dep array (see its comment), which would otherwise freeze this
    // lock-check against whatever itemsById was at mount.
    if (!item || isEffectivelyLocked(item, new Map(itemsRef.current.map((it) => [it.id, it])))) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    setSelectedIds([itemId]);
    setEditingTableId(itemId);
    setTableCellSelection({ startRow: 0, startCol: 0, endRow: 0, endCol: 0 });
    setActiveTableCell(null);
  }

  function exitCellTextEdit() {
    // No-op unless a cell is actively being typed into — matches
    // exitTextEdit's early-return shape.
    setActiveTableCell(null);
  }

  function exitTableEditMode() {
    if (!editingTableIdRef.current) return;
    exitCellTextEdit();
    setEditingTableId(null);
    setTableCellSelection(null);
  }

  function getTable(itemId = editingTableIdRef.current) {
    return itemsRef.current.find((it) => it.id === itemId && it.type === "table") || null;
  }

  function updateTable(itemId, updater, meta) {
    const table = getTable(itemId);
    if (!table) return;
    const next = updater(table);
    if (next === table) return;
    updateItem(itemId, next, true, meta || { type: "edit-table", label: "Edit table", itemIds: [itemId] });
  }

  function selectTableCell(row, col, { additive = false } = {}) {
    if (!editingTableIdRef.current) return;
    if (activeTableCell) exitCellTextEdit();
    setTableCellSelection((prev) =>
      additive && prev ? { ...prev, endRow: row, endCol: col } : { startRow: row, startCol: col, endRow: row, endCol: col }
    );
  }

  function beginEditingTableCell(row, col) {
    if (!editingTableIdRef.current) return;
    setTableCellSelection({ startRow: row, startCol: col, endRow: row, endCol: col });
    setActiveTableCell({ row, col });
  }

  function commitTableCellText(row, col, text) {
    updateTable(
      editingTableIdRef.current,
      (table) => setCellText(table, row, col, text),
      { type: "table-edit-text", label: "Edit cell text", itemIds: [editingTableIdRef.current] }
    );
  }

  function moveTableCellSelection(dRow, dCol, { additive = false } = {}) {
    const table = getTable();
    const sel = tableCellSelectionRef.current;
    if (!table || !sel) return;
    const nextRow = Math.max(0, Math.min(table.rows - 1, sel.endRow + dRow));
    const nextCol = Math.max(0, Math.min(table.columns - 1, sel.endCol + dCol));
    setTableCellSelection(additive ? { ...sel, endRow: nextRow, endCol: nextCol } : { startRow: nextRow, startCol: nextCol, endRow: nextRow, endCol: nextCol });
  }

  function insertTableRowAdjacent(offset) {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    const { startRow, endRow } = normalizeRange(sel);
    const index = offset === "above" ? startRow : endRow + 1;
    updateTable(editingTableIdRef.current, (table) => insertTableRow(table, index), { type: "table-insert-row", label: "Insert row" });
  }

  function deleteTableRowAtSelection() {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    const { startRow } = normalizeRange(sel);
    updateTable(editingTableIdRef.current, (table) => deleteTableRow(table, startRow), { type: "table-delete-row", label: "Delete row" });
    setTableCellSelection({ startRow: 0, startCol: 0, endRow: 0, endCol: 0 });
  }

  function insertTableColumnAdjacent(offset) {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    const { startCol, endCol } = normalizeRange(sel);
    const index = offset === "left" ? startCol : endCol + 1;
    updateTable(editingTableIdRef.current, (table) => insertTableColumn(table, index), { type: "table-insert-col", label: "Insert column" });
  }

  function deleteTableColumnAtSelection() {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    const { startCol } = normalizeRange(sel);
    updateTable(editingTableIdRef.current, (table) => deleteTableColumn(table, startCol), { type: "table-delete-col", label: "Delete column" });
    setTableCellSelection({ startRow: 0, startCol: 0, endRow: 0, endCol: 0 });
  }

  function mergeTableSelection() {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    updateTable(editingTableIdRef.current, (table) => mergeCellRange(table, sel), { type: "table-merge", label: "Merge cells" });
  }

  function unmergeTableSelection() {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    updateTable(editingTableIdRef.current, (table) => unmergeCell(table, sel.startRow, sel.startCol), {
      type: "table-unmerge",
      label: "Unmerge cells",
    });
  }

  function applyTableCellStyle(styleChanges) {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    updateTable(editingTableIdRef.current, (table) => setCellsStyle(table, sel, styleChanges), {
      type: "table-cell-style",
      label: "Edit cell style",
    });
  }

  function setTableCellFill(color) {
    applyTableCellStyle({ fill: color });
  }

  function clearTableSelectionCells() {
    const sel = tableCellSelectionRef.current;
    if (!sel) return;
    updateTable(editingTableIdRef.current, (table) => clearCellsRange(table, sel), {
      type: "table-clear-cells",
      label: "Clear cells",
    });
  }

  // Live (non-committing) drag update for row/column resize — commits once
  // on release via commitTableColumnWidth/commitTableRowHeight below,
  // matching the drag/transform continuous-gesture pattern used everywhere
  // else (spec §33: "capture starting state, update live, commit once").
  function liveTableColumnWidth(itemId, index, width) {
    const table = getTable(itemId);
    if (!table) return;
    updateItem(itemId, setTableColumnWidth(table, index, width), false);
  }
  function commitTableColumnWidth() {
    commit((prevItems) => prevItems, { type: "table-resize-col", label: "Resize column", itemIds: editingTableIdRef.current ? [editingTableIdRef.current] : [] });
  }
  function liveTableRowHeight(itemId, index, height) {
    const table = getTable(itemId);
    if (!table) return;
    updateItem(itemId, setTableRowHeight(table, index, height), false);
  }
  function commitTableRowHeight() {
    commit((prevItems) => prevItems, { type: "table-resize-row", label: "Resize row", itemIds: editingTableIdRef.current ? [editingTableIdRef.current] : [] });
  }

  function copyTableCellSelection() {
    const table = getTable();
    const sel = tableCellSelectionRef.current;
    if (!table || !sel) return;
    const { startRow, startCol, endRow, endCol } = normalizeRange(sel);
    const grid = [];
    for (let r = startRow; r <= endRow; r += 1) {
      const row = [];
      for (let c = startCol; c <= endCol; c += 1) row.push(table.cells[r]?.[c]?.text || "");
      grid.push(row);
    }
    tableCellClipboardRef.current = grid;
    const tsv = grid.map((row) => row.join("\t")).join("\n");
    navigator.clipboard?.writeText?.(tsv).catch(() => {});
  }

  function pasteIntoTableSelection(grid) {
    const sel = tableCellSelectionRef.current;
    if (!sel || !grid) return;
    const { startRow, startCol } = normalizeRange(sel);
    updateTable(
      editingTableIdRef.current,
      (table) => {
        const { table: next, truncated } = applyPastedGrid(table, startRow, startCol, grid);
        if (truncated) {
          setStatus(`Pasted data was larger than the ${MAX_TABLE_DIM}×${MAX_TABLE_DIM} table limit — extra rows/columns were trimmed.`);
          window.setTimeout(() => setStatus(""), 4000);
        }
        return next;
      },
      { type: "table-paste", label: "Paste into table" }
    );
  }

  // --- Crop mode (Phase 6, rect model rewrite) — parallel in shape to
  // inline text editing above: entry snapshots the pre-gesture crop (and,
  // for images, the current box + the fixed "full uncropped image"
  // reference frame — see imageCrop.js's deriveImageDisplayRect) so Cancel
  // can restore it without an undo step; live drag calls updateItem(...,
  // false) (the same non-committing pattern updateEditingTextLive
  // established) and a single commit() lands the whole gesture as one
  // history entry.
  //
  // Two different tools share this state machine (see imageCrop.js's file
  // header): standalone `image` items get the Apple-style rect crop —
  // CropOverlay's handles drag the crop rect's own edges directly, image
  // held visually stationary, and the object's box is kept in sync (via
  // cropToBox) so what's on screen while dragging is exactly the result.
  // `frame` content keeps the original pan-to-reposition/zoom interaction
  // (a frame's content window has a fixed, often non-rectangular shape
  // with no independent edges to drag) — liveCropChange/commitCropChange/
  // commitCropGesture below are shape-agnostic (just move whatever `crop`
  // object they're given) so they serve both without branching. ---

  function enterCropMode(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    // See enterTableEditMode's comment just above — fresh Map, not the
    // render-scoped itemsById memo, so this stays correct when called from
    // handleItemDblClick's empty-deps useCallback closure.
    if (!item || isEffectivelyLocked(item, new Map(itemsRef.current.map((it) => [it.id, it])))) return;
    const hasContent = item.type === "frame" ? !!item.contentAssetId : !!item.assetId;
    if (!hasContent) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    if (fadeEditItemIdRef.current) cancelFadeMode();
    if (grabItEditItemIdRef.current) exitGrabItMode();
    if (item.type === "frame") {
      cropEntrySnapshotRef.current = { itemId, crop: { ...normalizeFocalCrop(item.crop) } };
    } else {
      const crop = normalizeCrop(item.crop);
      const box = { x: item.x, y: item.y, width: item.width, height: item.height };
      cropEntrySnapshotRef.current = { itemId, crop, box, imageDisplayRect: deriveImageDisplayRect(box, crop) };
    }
    setSelectedIds([itemId]);
    setCroppingItemId(itemId);
  }

  // Live crop changes (drag in CropOverlay, or a toolbar action that
  // should feel live) — non-committing, mirrors updateEditingTextLive.
  // Shape-agnostic: works for both the image rect model and the frame
  // focal model, since it just forwards whatever `crop` it's given.
  function liveCropChange(itemId, crop) {
    updateItem(itemId, { crop }, false);
  }

  // Live box-resize while dragging one of CropOverlay's rect handles for a
  // standalone image (the crop rect IS the object's own box in that
  // model) — non-committing, same shape as liveCropChange.
  function liveCropBoxChange(itemId, patch) {
    updateItem(itemId, patch, false);
  }

  // Discrete, one-click crop actions (fit/fill toggle for frames, Reset)
  // commit immediately — each is its own single undo step, exactly like
  // any other toolbar field edit elsewhere in the app.
  function commitCropChange(itemId, crop) {
    updateItem(itemId, { crop }, true, { type: "crop", label: "Crop image", itemIds: [itemId] });
  }

  function commitCropGesture() {
    // Finalizes whatever the immediately-preceding liveCropChange/
    // liveCropBoxChange queued — same updater-form trick as
    // commitEditingText.
    commit((prevItems) => prevItems, {
      type: "crop",
      label: "Crop image",
      itemIds: croppingItemIdRef.current ? [croppingItemIdRef.current] : [],
    });
  }

  // Resizes the object's own box to a target aspect ratio, keeping it
  // centered on its current position — a general-purpose helper (does not
  // touch crop at all) used by the "Restore ratio" button outside crop
  // mode, and by the crop toolbar's own aspect presets for frame items
  // (see setCropModeAspect below), where the crop is computed live from
  // the box's current width/height regardless of box resize.
  function setCropAspectRatio(itemId, ratio) {
    if (!ratio || !Number.isFinite(ratio)) return; // "Free" preset — no-op
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    const centerX = item.x + item.width / 2;
    const centerY = item.y + item.height / 2;
    const area = item.width * item.height;
    const newHeight = Math.sqrt(area / ratio);
    const newWidth = newHeight * ratio;
    updateItem(
      itemId,
      {
        width: Math.max(20, newWidth),
        height: Math.max(20, newHeight),
        x: centerX - newWidth / 2,
        y: centerY - newHeight / 2,
      },
      true,
      { type: "crop-aspect", label: "Set crop aspect ratio", itemIds: [itemId] }
    );
  }

  // The crop toolbar's own aspect-preset buttons while actively cropping
  // (spec §16). For a frame, unchanged: reuses setCropAspectRatio to
  // resize the frame's own box (its content crop adapts automatically).
  // For a standalone image, resizes the CROP RECT itself to the largest
  // centered rect of that ratio, then maps it back to the object's box via
  // the fixed imageDisplayRect established at crop-mode entry — keeping
  // the image visually stationary, exactly like a handle drag would.
  function setCropModeAspect(itemId, ratio) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    if (item.type === "frame") {
      setCropAspectRatio(itemId, ratio);
      return;
    }
    if (!ratio || !Number.isFinite(ratio)) return; // "Free" preset — no-op
    const snapshot = cropEntrySnapshotRef.current;
    const imageDisplayRect =
      snapshot && snapshot.itemId === itemId
        ? snapshot.imageDisplayRect
        : deriveImageDisplayRect({ x: item.x, y: item.y, width: item.width, height: item.height }, normalizeCrop(item.crop));
    const nextCrop = largestCropRectForAspect(ratio);
    const box = cropToBox(nextCrop, imageDisplayRect);
    updateItem(
      itemId,
      { crop: nextCrop, x: box.x, y: box.y, width: Math.max(20, box.width), height: Math.max(20, box.height) },
      true,
      { type: "crop-aspect", label: "Set crop aspect ratio", itemIds: [itemId] }
    );
  }

  // Reads croppingItemIdRef rather than the raw croppingItemId state so
  // this stays correct even when called from a permanently-mounted effect
  // with an empty dependency array (the global Enter-to-apply handler
  // below) whose closures never refresh across renders — same reasoning
  // as every other ref mirror in this file (itemsRef, selectedIdsRef, …).
  function applyCropMode() {
    if (!croppingItemIdRef.current) return false;
    setCroppingItemId(null);
    cropEntrySnapshotRef.current = null;
    return true;
  }

  // Clicking outside the crop overlay APPLIES the crop (matching
  // TextEditOverlay's own outside-click-commits convention, and the
  // documented choice for "does clicking outside apply or cancel?" —
  // spec §14) — finalizes whatever the last live drag/zoom queued.
  function applyCropModeAndCommit() {
    if (!applyCropMode()) return;
    commitCropGesture();
  }

  function cancelCropMode() {
    if (!croppingItemIdRef.current) return false;
    const snapshot = cropEntrySnapshotRef.current;
    if (snapshot && snapshot.itemId === croppingItemIdRef.current) {
      // Restore the pre-entry crop (and, for images, the pre-entry box —
      // handle drags live-resize it too) via a plain (non-history)
      // setItems — there is nothing to undo since nothing was committed.
      setItems((prev) =>
        prev.map((it) =>
          it.id === snapshot.itemId
            ? { ...it, crop: snapshot.crop, ...(snapshot.box ? { x: snapshot.box.x, y: snapshot.box.y, width: snapshot.box.width, height: snapshot.box.height } : null) }
            : it
        )
      );
    }
    setCroppingItemId(null);
    cropEntrySnapshotRef.current = null;
    return true;
  }

  // --- Image Fill position/zoom drag mode — parallel in shape to crop
  // mode above (see its own header comment). Entered while the Image tab
  // of TextColorPanel is open for a selected text item with an active
  // fillImage (TextPropertiesBar.jsx's onImageTabActiveChange), so the
  // on-canvas drag (ImageFillOverlay.jsx) never fights with normal
  // object-move dragging. ---

  function enterImageFillEditMode(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    // See enterTableEditMode's comment above — fresh Map, not the render-
    // scoped itemsById memo, so this stays correct when called from
    // handleItemDblClick's empty-deps useCallback closure.
    if (!item || (item.type !== "text" && item.type !== "shape") || !item.fillImage?.assetId || isEffectivelyLocked(item, new Map(itemsRef.current.map((it) => [it.id, it])))) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    if (croppingItemIdRef.current) cancelCropMode();
    if (fadeEditItemIdRef.current) cancelFadeMode();
    if (grabItEditItemIdRef.current) exitGrabItMode();
    imageFillEntrySnapshotRef.current = { itemId, fillImage: { ...normalizeImageFill(item.fillImage) } };
    setImageFillEditItemId(itemId);
  }

  function liveImageFillChange(itemId, fillImage) {
    updateItem(itemId, { fillImage }, false);
  }

  function commitImageFillGesture() {
    const targetId = imageFillEditItemIdRef.current;
    const target = targetId ? itemsRef.current.find((it) => it.id === targetId) : null;
    commit((prevItems) => prevItems, {
      type: "image-fill",
      label: target?.type === "shape" ? "Edit shape image fill" : "Edit text image fill",
      itemIds: targetId ? [targetId] : [],
    });
  }

  function applyImageFillEditModeAndCommit() {
    if (!imageFillEditItemId) return;
    setImageFillEditItemId(null);
    imageFillEntrySnapshotRef.current = null;
    commitImageFillGesture();
  }

  function cancelImageFillEditMode() {
    if (!imageFillEditItemId) return false;
    const snapshot = imageFillEntrySnapshotRef.current;
    if (snapshot && snapshot.itemId === imageFillEditItemId) {
      setItems((prev) => prev.map((it) => (it.id === snapshot.itemId ? { ...it, fillImage: snapshot.fillImage } : it)));
    }
    setImageFillEditItemId(null);
    imageFillEntrySnapshotRef.current = null;
    return true;
  }

  // --- Fade (opacity mask) on-canvas edit mode — parallel in shape to crop
  // mode above: entry snapshots the pre-gesture opacityMask so Cancel can
  // restore it without an undo step, live handle drags (FadeOverlay.jsx,
  // or the FadePopover's own GroupedSliderFields) call updateItem(...,
  // false), and a single commit lands the whole gesture as one history
  // entry. Supported for image/frame/shape items only (see
  // objectRegistry.js's "fade" control gating). ---

  function enterFadeMode(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || !["image", "frame", "shape"].includes(item.type) || isEffectivelyLocked(item, itemsById)) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    if (croppingItemIdRef.current) cancelCropMode();
    if (imageFillEditItemIdRef.current) cancelImageFillEditMode();
    if (grabItEditItemIdRef.current) exitGrabItMode();
    fadeEntrySnapshotRef.current = { itemId, opacityMask: { ...normalizeOpacityMask(item.opacityMask) } };
    setSelectedIds([itemId]);
    setFadeEditItemId(itemId);
  }

  // Live fade changes (drag in FadeOverlay, or a GroupedSliderField drag in
  // FadePopover) — non-committing, mirrors liveCropChange.
  function liveFadeChange(itemId, opacityMask) {
    updateItem(itemId, { opacityMask }, false);
  }

  function commitFadeGesture() {
    commit((prevItems) => prevItems, {
      type: "fade",
      label: "Edit fade",
      itemIds: fadeEditItemIdRef.current ? [fadeEditItemIdRef.current] : [...selectedIdsRef.current],
    });
  }

  function applyFadeModeAndCommit() {
    if (!fadeEditItemIdRef.current) return;
    setFadeEditItemId(null);
    fadeEntrySnapshotRef.current = null;
    commitFadeGesture();
  }

  function cancelFadeMode() {
    if (!fadeEditItemIdRef.current) return false;
    const snapshot = fadeEntrySnapshotRef.current;
    if (snapshot && snapshot.itemId === fadeEditItemIdRef.current) {
      setItems((prev) => prev.map((it) => (it.id === snapshot.itemId ? { ...it, opacityMask: snapshot.opacityMask } : it)));
    }
    setFadeEditItemId(null);
    fadeEntrySnapshotRef.current = null;
    return true;
  }

  // --- Grab It (extract a sub-design from a multi-design image) ---
  // On-canvas mode, parallel in shape to crop/fade above, but nothing on
  // the source item is mutated live — hover/click only READ detected
  // regions (owned by the useGrabIt hook instantiated further down), so
  // there's no entry snapshot / cancel-restore to do. Extraction itself
  // follows removeImageBackground's shape just below: client-side pixel
  // processing -> a new asset -> a normal new image item, one commit.

  function enterGrabItMode(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || item.type !== "image" || !item.assetId || isEffectivelyLocked(item, itemsById)) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    if (croppingItemIdRef.current) cancelCropMode();
    if (imageFillEditItemIdRef.current) cancelImageFillEditMode();
    if (fadeEditItemIdRef.current) cancelFadeMode();
    setSelectedIds([itemId]);
    setGrabItEditItemId(itemId);
  }

  function exitGrabItMode() {
    if (!grabItEditItemIdRef.current) return false;
    setGrabItEditItemId(null);
    return true;
  }

  function toggleGrabItMode(itemId) {
    if (grabItEditItemIdRef.current === itemId) exitGrabItMode();
    else enterGrabItMode(itemId);
  }

  // One grab = one commit = one undo step (spec: don't put temporary
  // hover/detection state into history). Deliberately does NOT call
  // setSelectedIds — the source item stays selected/in Grab It mode so the
  // user can grab again immediately from the same image (spec: "remain in
  // Grab It mode unless the user exits it").
  async function extractGrabItRegion(itemId, region, detectionMeta) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || item.type !== "image" || !item.assetId || !region) return;
    if (grabItExtractingRef.current) return; // one job at a time
    setGrabItExtracting(true);
    setStatus("Adding to canvas…");
    try {
      const sourceBlob = await getAssetBlob(item.assetId);
      if (!sourceBlob) throw new Error("Original image could not be found.");
      const blob = await extractGrabItRegionBlob(sourceBlob, item, region, detectionMeta || {});
      const sourceMeta = await getAssetMeta(item.assetId);
      const file = new File([blob], `${sourceMeta?.name || "image"}-grab.png`, { type: "image/png" });
      const result = await uploadFileToLibrary(file);
      if (!result.id) throw new Error(result.errorMessage || "Could not save the extracted image.");
      const stillPresent = itemsRef.current.find((it) => it.id === itemId);
      if (!stillPresent) return; // source item was deleted while processing

      const naturalWidth = result.width || 200;
      const naturalHeight = result.height || 200;
      const maxWidth = Math.min(activePageRef.current.width * 0.6, 320);
      const maxHeight = Math.min(activePageRef.current.height * 0.6, 320);
      const shrink = Math.min(1, maxWidth / naturalWidth, maxHeight / naturalHeight);
      const width = naturalWidth * shrink;
      const height = naturalHeight * shrink;
      const grabCount = itemsRef.current.filter((it) => it.source === "grab-it" && it.sourceItemId === itemId).length;
      const cascade = 20 + (grabCount % 8) * 14;

      const now = Date.now();
      const newItem = {
        id: crypto.randomUUID(),
        type: "image",
        pageId: item.pageId,
        parentId: item.parentId ?? null,
        ...getDefaultProps("image"),
        assetId: result.id,
        naturalWidth,
        naturalHeight,
        x: stillPresent.x + cascade,
        y: stillPresent.y + cascade,
        width,
        height,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        createdAt: now,
        updatedAt: now,
        source: "grab-it",
        sourceItemId: itemId,
      };
      commit((prev) => [...prev, newItem], {
        type: "add-object",
        label: "Grab it",
        itemIds: [newItem.id],
        pageIds: [item.pageId],
      });
      setStatus("Added to canvas.");
    } catch (err) {
      setStatus(err?.message || "Couldn't add that design to the canvas.");
    } finally {
      setGrabItExtracting(false);
      window.setTimeout(() => setStatus(""), 2500);
    }
  }

  // --- Remove background (right-click context menu action) ---
  // Runs entirely client-side (@imgly/background-removal, WASM/onnxruntime
  // -web) — no server component, consistent with this app's local-only
  // asset model (spec: no backend/auth). Follows the same "produce a new
  // asset, swap item.assetId" shape as replaceImageSrc (App.jsx ~3190),
  // but — unlike Replace — deliberately keeps the existing crop/adjustments
  // instead of resetting them, since it's still logically the same image,
  // just with its background matted out to transparency (same pixel
  // dimensions in, same dimensions out).
  async function removeImageBackground(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || item.type !== "image" || !item.assetId) return;
    if (removingBackgroundId) return; // one job at a time
    setRemovingBackgroundId(itemId);
    setStatus("Removing background…");
    try {
      const sourceBlob = await getAssetBlob(item.assetId);
      if (!sourceBlob) throw new Error("Original image could not be found.");
      const { removeBackground } = await import("@imgly/background-removal");
      const cutoutBlob = await removeBackground(sourceBlob);
      const sourceMeta = await getAssetMeta(item.assetId);
      const file = new File([cutoutBlob], `${sourceMeta?.name || "image"}-no-bg.png`, { type: "image/png" });
      const result = await uploadFileToLibrary(file);
      if (!result.id) throw new Error(result.errorMessage || "Could not save the processed image.");
      const stillPresent = itemsRef.current.find((it) => it.id === itemId);
      if (!stillPresent) return; // item was deleted while processing
      updateItem(
        itemId,
        { assetId: result.id, naturalWidth: result.width, naturalHeight: result.height },
        true,
        { type: "remove-background", label: "Remove background", itemIds: [itemId] }
      );
      setStatus("Background removed.");
    } catch (err) {
      setStatus(err?.message || "Could not remove the background.");
    } finally {
      setRemovingBackgroundId(null);
      window.setTimeout(() => setStatus(""), 3000);
    }
  }

  // --- Image/frame adjustments (Phase 6) ---

  // Slider drag: non-committing per tick, one commit on release — see
  // GroupedSliderField (toolbarUi.jsx), built specifically so these don't
  // push one history entry per native `input` event.
  function liveAdjustmentsChange(itemId, adjustments) {
    updateItem(itemId, { adjustments }, false);
  }

  function commitAdjustmentsGesture() {
    commit((prevItems) => prevItems, { type: "image-adjustments", label: "Adjust image", itemIds: [...selectedIdsRef.current] });
  }

  // Restores the object's box to the asset's real natural aspect ratio,
  // keeping it centered — does not touch the source asset itself.
  function restoreOriginalAspectRatio(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item?.naturalWidth || !item?.naturalHeight) return;
    setCropAspectRatio(itemId, item.naturalWidth / item.naturalHeight);
  }

  // Resets crop/focal-point/fit/flip/adjustments/filters/border/corner-
  // radius/shadow to their defaults while preserving object position,
  // dimensions, and rotation (spec §35's recommended behavior) — a single
  // commit, so Undo restores every prior edit in one step.
  // Crop-only reset (the floating crop toolbar's "Reset" button) — just
  // the crop/fit/focal/zoom, unlike resetImageEdits below which also clears
  // filters/flip/corner-radius/shadow for the broader "reset everything"
  // action available outside crop mode.
  function resetCropOnly(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    if (item.type === "frame") {
      updateItem(itemId, { crop: { ...DEFAULT_FOCAL_CROP } }, true, { type: "crop", label: "Reset crop", itemIds: [itemId] });
      return;
    }
    // Standalone image: also resize the box back to the full, uncropped
    // image (mapped through the fixed imageDisplayRect established at
    // crop-mode entry) so Reset visibly shows the whole original photo,
    // not just a crop field flipping under an unchanged, still-cropped box.
    const snapshot = cropEntrySnapshotRef.current;
    const imageDisplayRect =
      snapshot && snapshot.itemId === itemId
        ? snapshot.imageDisplayRect
        : deriveImageDisplayRect({ x: item.x, y: item.y, width: item.width, height: item.height }, normalizeCrop(item.crop));
    const box = cropToBox(DEFAULT_CROP, imageDisplayRect);
    updateItem(
      itemId,
      { crop: { ...DEFAULT_CROP }, x: box.x, y: box.y, width: Math.max(20, box.width), height: Math.max(20, box.height) },
      true,
      { type: "crop", label: "Reset crop", itemIds: [itemId] }
    );
  }

  function resetImageEdits(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(
      itemId,
      {
        // Frame content keeps the focal-crop model; standalone images use
        // the rect crop model — see imageCrop.js's file header.
        crop: item.type === "frame" ? { ...DEFAULT_FOCAL_CROP } : { ...DEFAULT_CROP },
        adjustments: { ...DEFAULT_ADJUSTMENTS },
        flipX: false,
        flipY: false,
        cornerRadius: 0,
        shadow: false,
      },
      true,
      { type: "reset-image-edits", label: "Reset image edits", itemIds: [itemId] }
    );
  }

  const LEGACY_FIELD_BY_STYLE_KEY = {
    bold: "fontWeight",
    italic: "italic",
    underline: "underline",
    strikethrough: "strikethrough",
    color: "fill",
    fontFamily: "fontFamily",
    fontSize: "fontSize",
  };

  // Routes a formatting command to range-based editing (while inline-
  // editing that exact object) or to the whole-object legacy fields
  // (everything else) — the same command works from the toolbar in both
  // modes without the toolbar needing to know which one is active.
  function applyTextFormat(itemId, styleKey, value) {
    if (editingTextId === itemId) {
      overlayRef.current?.applyFormat(styleKey, value);
      return;
    }
    // outline{Color,Width} have no flat legacy field (they live under the
    // nested item.effects.outline, same place TextEffectsMenu.jsx already
    // writes to for the whole-object case) — handled separately from the
    // flat-field map below.
    if (styleKey === "outlineColor" || styleKey === "outlineWidth") {
      const item = itemsRef.current.find((it) => it.id === itemId);
      if (!item) return;
      const outline = { ...item.effects?.outline, [styleKey === "outlineColor" ? "color" : "width"]: value };
      updateItem(itemId, { effects: { ...item.effects, outline } }, true, { type: "text-format", label: "Format text", itemIds: [itemId] });
      return;
    }
    const field = LEGACY_FIELD_BY_STYLE_KEY[styleKey];
    if (!field) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    let nextValue = value;
    if (styleKey === "bold" && value === undefined) nextValue = item.fontWeight === "bold" ? "normal" : "bold";
    else if (["italic", "underline", "strikethrough"].includes(styleKey) && value === undefined) nextValue = !item[field];
    else if (styleKey === "bold") nextValue = value ? "bold" : "normal";

    const updates = { [field]: nextValue };
    // A whole-object formatting command from the toolbar (not actively
    // editing) needs to apply uniformly even on a box that already has
    // divergent per-run richText (e.g. one word was bolded earlier while
    // editing) — otherwise RichTextNode keeps rendering the old per-run
    // mix while the flat field (and the toolbar's own toggle state) says
    // something else, i.e. the click has no visible effect at all.
    if (Array.isArray(item.richText) && item.richText.length) {
      const runValue = styleKey === "bold" ? nextValue === "bold" : nextValue;
      updates.richText = item.richText.map((p) => ({
        ...p,
        runs: p.runs.map((r) => (r.break ? r : { ...r, [styleKey]: runValue })),
      }));
    }
    // fontSize/fontFamily/bold/italic can change how the text wraps
    // (glyph metrics feed layoutRichText's measurement) — a flexible box
    // needs to grow/shrink to match, same as it already does for a
    // live-typing edit or a width-drag resize (see textIsFlexibleBox's
    // other call sites). underline/strikethrough/color never affect
    // layout, so they're deliberately excluded. This is the ONE place
    // fontSize itself is allowed to change (the toolbar's own control) —
    // the resulting re-fit below only ever touches width/height in
    // response to that deliberate choice, never the other way around.
    if (["fontSize", "fontFamily", "bold", "italic"].includes(styleKey) && textIsFlexibleBox(item)) {
      const nextItem = { ...item, ...updates };
      // Measuring before the font has loaded would size the box with the
      // browser's fallback font — then the real font draws wider/narrower
      // and words wrap onto a different line. Wait for it (fonts are
      // bundled locally, so this is near-instant), then apply as normal.
      const family = nextItem.fontFamily || "Arial";
      if (!isFontResolved(family)) {
        loadFont(family).then(() => applyTextFormat(itemId, styleKey, value));
        return;
      }
      const fit = measureFlexibleTextBox(nextItem, ensureRichText(nextItem), availableTextWidth(nextItem));
      Object.assign(updates, anchoredTextPosition(nextItem, fit.width));
      updates.width = fit.width;
      updates.height = fit.height;
    }
    updateItem(itemId, updates, true, { type: "text-format", label: "Format text", itemIds: [itemId] });
  }

  function applyTextListFormat(itemId, listType) {
    if (editingTextId !== itemId) return;
    // Lists are inherently a rich-text (per-paragraph) concept, so there
    // is nothing meaningful to toggle on a whole, non-edited object —
    // these commands only do something while actively inline-editing.
    if (listType === "indent") overlayRef.current?.indent(1);
    else if (listType === "outdent") overlayRef.current?.indent(-1);
    else overlayRef.current?.toggleList(listType);
  }

  function copyTextStyle(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || item.type !== "text") return;
    setCopiedTextStyle({
      fontFamily: item.fontFamily,
      fontSize: item.fontSize,
      fontWeight: item.fontWeight,
      italic: item.italic,
      underline: item.underline,
      strikethrough: item.strikethrough,
      fill: item.fill,
      align: item.align,
      verticalAlign: item.verticalAlign,
      lineHeight: item.lineHeight,
      letterSpacing: item.letterSpacing,
      paragraphSpacing: item.paragraphSpacing,
      textTransform: item.textTransform,
      background: item.background,
      border: item.border,
      effects: item.effects,
    });
  }

  function pasteTextStyle(itemId) {
    if (!copiedTextStyle) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || item.type !== "text") return;
    // Copies values onto the object (content/position/size/id untouched);
    // clears any existing richText override so the pasted whole-object
    // style is what actually renders.
    updateItem(itemId, { ...copiedTextStyle, richText: undefined }, true, { type: "text-format", label: "Paste text style", itemIds: [itemId] });
  }

  function clearTextFormatting(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || item.type !== "text") return;
    if (editingTextId === itemId) {
      // Reset to the object's base style but keep typed content — rebuild
      // richText as one plain run per paragraph using current base fields.
      const plain = plainTextOf(ensureRichText(item));
      updateItem(
        itemId,
        { text: plain, richText: undefined, fontWeight: "normal", italic: false, underline: false, strikethrough: false },
        true,
        { type: "text-format", label: "Clear text formatting", itemIds: [itemId] }
      );
      exitTextEdit();
      return;
    }
    updateItem(
      itemId,
      { richText: undefined, fontWeight: "normal", italic: false, underline: false, strikethrough: false },
      true,
      { type: "text-format", label: "Clear text formatting", itemIds: [itemId] }
    );
  }

  function applyProjectTextStyle(itemId, style) {
    updateItem(itemId, { ...style, richText: undefined }, true, { type: "text-format", label: "Apply text style", itemIds: [itemId] });
  }

  // Registers a file as a library asset only — does not add anything to
  // the page. Returns the putAsset result so the Uploads panel can show
  // progress/error/retry state per attempt (spec §1/§3).
  async function uploadFileToLibrary(file, options) {
    const result = await putAsset(file, options);
    if (result.status === "error") {
      setStatus(result.errorMessage);
    } else if (result.cloudStatus === "error") {
      setStatus("Saved on this device, but couldn't back it up to the cloud. Will retry automatically.");
      window.setTimeout(() => setStatus(""), 4000);
    }
    return result;
  }

  // --- Phase 11: applying/detaching brand-kit resources onto canvas
  // objects/pages. Every one of these goes through updateItem/commit/
  // commitPages/commitBoth — the SAME history + autosave path every other
  // property edit already uses (spec §81/§82) — brandApply.js/themeApply.js
  // only compute the next item/page value, never touch history themselves.

  function applyBrandColorField(itemId, fieldPath, token) {
    if (!activeBrandKitId) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, applyColorToken(item, fieldPath, activeBrandKitId, token), true, {
      type: "apply-brand-color", label: "Apply brand color", itemIds: [itemId],
    });
    recordBrandKitUsed(activeBrandKitId);
  }

  function detachBrandColorField(itemId, fieldPath) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, detachColor(item, fieldPath), true, {
      type: "detach-brand-color", label: "Detach brand color", itemIds: [itemId],
    });
  }

  function applyTypographyStyleToSelection(itemId, styleId) {
    if (!activeBrandKit) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, resolveApplyTypographyStyle(item, activeBrandKit, styleId), true, {
      type: "apply-typography-style", label: "Apply text style", itemIds: [itemId],
    });
    recordBrandKitUsed(activeBrandKit.id);
  }

  function detachTypographyStyleFromSelection(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, detachTypographyStyle(item), true, {
      type: "detach-typography-style", label: "Detach text style", itemIds: [itemId],
    });
  }

  async function createTypographyStyleFromSelection(itemId) {
    if (!activeBrandKit) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item || item.type !== "text") return;
    const name = window.prompt("Name this text style", "New text style");
    if (!name) return;
    const kit = await addResource(activeBrandKit.id, "typography", createTypographyToken({ name, ...typographyTokenFromItem(item, activeBrandKit) }));
    await refreshBrandKits();
    const newest = kit.typography[kit.typography.length - 1];
    if (newest) applyTypographyStyleToSelection(itemId, newest.id);
  }

  // Redefines the linked style FROM the current selection's values, then
  // updates every OTHER item in the current project still linked to it
  // (spec §56) — detached text and text linked to a DIFFERENT brand kit
  // are untouched.
  async function updateTypographyStyleFromSelection(itemId) {
    if (!activeBrandKit) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    const ref = item?.typographyStyleRef;
    if (!item || !ref || ref.brandKitId !== activeBrandKit.id) return;
    await updateResource(activeBrandKit.id, "typography", ref.styleId, typographyTokenFromItem(item, activeBrandKit));
    const updatedKit = await getBrandKitById(activeBrandKit.id);
    const affectedIds = [];
    const next = itemsRef.current.map((it) => {
      if (it.typographyStyleRef?.brandKitId !== activeBrandKit.id || it.typographyStyleRef?.styleId !== ref.styleId) return it;
      affectedIds.push(it.id);
      return resolveApplyTypographyStyle(it, updatedKit, ref.styleId);
    });
    commit(next, { type: "update-typography-style", label: "Update text style", itemIds: affectedIds });
    await refreshBrandKits();
  }

  function applyObjectStyleToSelection(itemId, styleId) {
    if (!activeBrandKit) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, resolveApplyObjectStyle(item, activeBrandKit, styleId), true, {
      type: "apply-object-style", label: "Apply object style", itemIds: [itemId],
    });
    recordBrandKitUsed(activeBrandKit.id);
  }

  function detachObjectStyleFromSelection(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, detachObjectStyle(item), true, { type: "detach-object-style", label: "Detach object style", itemIds: [itemId] });
  }

  async function createObjectStyleFromSelection(itemId) {
    if (!activeBrandKit) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    const name = window.prompt("Name this object style", "New object style");
    if (!name) return;
    const kit = await addResource(activeBrandKit.id, "objectStyles", createObjectStyle({
      name, category: item.type, appliesTo: [item.type], props: objectStylePropsFromItem(item),
    }));
    await refreshBrandKits();
    const newest = kit.objectStyles[kit.objectStyles.length - 1];
    if (newest) applyObjectStyleToSelection(itemId, newest.id);
  }

  function applyImageStyleToSelection(itemId, styleId) {
    if (!activeBrandKit) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, resolveApplyImageStyle(item, activeBrandKit, styleId), true, {
      type: "apply-image-style", label: "Apply image style", itemIds: [itemId],
    });
    recordBrandKitUsed(activeBrandKit.id);
  }

  function detachImageStyleFromSelection(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    updateItem(itemId, detachImageStyle(item), true, { type: "detach-image-style", label: "Detach image style", itemIds: [itemId] });
  }

  async function createImageStyleFromSelection(itemId) {
    if (!activeBrandKit) return;
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    const name = window.prompt("Name this image style", "New image style");
    if (!name) return;
    const kit = await addResource(activeBrandKit.id, "imageStyles", createImageStyle({ name, ...imageStylePropsFromItem(item) }));
    await refreshBrandKits();
    const newest = kit.imageStyles[kit.imageStyles.length - 1];
    if (newest) applyImageStyleToSelection(itemId, newest.id);
  }

  function applyBrandBackgroundStyle(pageId, styleId) {
    if (!activeBrandKit) return;
    commitPages((prev) => prev.map((p) => (p.id === pageId ? resolveApplyBackgroundStyle(p, activeBrandKit, styleId) : p)), {
      type: "apply-brand-background", label: "Apply brand background", pageIds: [pageId],
    });
    recordBrandKitUsed(activeBrandKit.id);
  }

  // Theme application (spec §48-50/§83): flushes autosave and takes a
  // protected recovery snapshot + auto version milestone before any BROAD
  // application (project scope, or a large affected count), then applies
  // through one grouped commitBoth() transaction. See themeApply.js for
  // why only already-brand-linked objects/pages are touched.
  async function applyBrandTheme(themeId, scope, scopeParams) {
    if (!activeBrandKit) return;
    const theme = activeBrandKit.themes.find((t) => t.id === themeId);
    if (!theme) return;
    const data = { items: itemsRef.current, pages: pagesRef.current };
    const plan = planThemeApplication(activeBrandKit, theme, data, scope, scopeParams);
    if (plan.affectedCount === 0) return;
    if (scope === "project" || plan.affectedCount > 20) {
      autosaveRef.current.flush();
      await createRecoverySnapshotNow("before-theme-apply", true);
      await createAutoMilestone("before-theme-apply");
    }
    const { nextItems, nextPages } = applyThemeToProject(activeBrandKit, theme, data, scope, scopeParams);
    commitBoth(nextItems, nextPages, {
      type: "apply-theme", label: `Apply theme: ${theme.name}`, itemIds: plan.affectedItemIds, pageIds: plan.affectedPageIds,
    });
    recordBrandKitUsed(activeBrandKit.id);
  }

  function applyBrandColorReplacement(plan) {
    const next = applyColorReplacement(itemsRef.current, plan);
    commit(next, { type: "replace-colors", label: "Replace colors", itemIds: plan.affectedItemIds, pageIds: plan.affectedPageIds });
  }

  function applyBrandFontReplacement(params) {
    const plan = planFontReplacement({ items: itemsRef.current }, params);
    const next = applyFontReplacement(itemsRef.current, params);
    commit(next, { type: "replace-fonts", label: "Replace fonts", itemIds: plan.affectedItemIds });
  }

  async function uploadLogoToBrandKit(file) {
    if (!activeBrandKit) return;
    if (file.type === "image/svg+xml") {
      const text = await file.text();
      const sanitized = sanitizeSvg(text);
      if (!sanitized) {
        setStatus("Could not read this SVG logo.");
        return;
      }
      const { safe, reasons } = validateSvgSafety(text);
      if (!safe) setStatus(`Logo was sanitized before saving (${reasons[0] || "unsafe content removed"}).`);
      const { width, height } = extractSvgDimensions(sanitized);
      await addResource(activeBrandKit.id, "logos", createLogoResource({
        isSvg: true, svgContent: sanitized, name: file.name.replace(/\.svg$/i, ""), fileType: "image/svg+xml",
        width: width || 200, height: height || 200, transparency: true,
      }));
    } else {
      const result = await putAsset(file, { name: file.name, sourceType: "brand-logo" });
      if (result.status === "error") {
        setStatus(result.errorMessage);
        return;
      }
      await addResource(activeBrandKit.id, "logos", createLogoResource({
        assetId: result.id, name: file.name, fileType: result.mimeType, width: result.width, height: result.height,
      }));
    }
    await refreshBrandKits();
  }

  // Inserting a logo (spec §32) always produces a normal, fully editable
  // `image` object — a vector (SVG) logo is rasterized once at insert time
  // (see svgSafety.rasterizeSvgToPngBlob) so it goes through this app's
  // existing raster image pipeline (crop/filters/export) unchanged; the
  // sanitized SVG source itself stays on the brand-kit resource untouched.
  async function insertBrandLogo(logoId) {
    if (!activeBrandKit) return;
    const logo = activeBrandKit.logos.find((l) => l.id === logoId);
    if (!logo) return;
    let assetId = logo.assetId;
    let naturalWidth = logo.width || 200;
    let naturalHeight = logo.height || 200;
    if (!assetId && logo.isSvg && logo.svgContent) {
      try {
        const blob = await rasterizeSvgToPngBlob(logo.svgContent, logo.width || 400, logo.height || 400);
        const file = new File([blob], `${logo.name || "logo"}.png`, { type: "image/png" });
        const result = await putAsset(file, { name: logo.name, sourceType: "brand-logo-raster" });
        if (!result.id) {
          setStatus(result.errorMessage || "Could not insert logo.");
          return;
        }
        assetId = result.id;
        naturalWidth = result.width;
        naturalHeight = result.height;
      } catch {
        setStatus("Could not insert logo.");
        return;
      }
    }
    if (!assetId) return;

    const maxWidth = Math.min(activePageRef.current.width * 0.5, 300);
    const maxHeight = Math.min(activePageRef.current.height * 0.5, 300);
    const shrink = Math.min(1, maxWidth / naturalWidth, maxHeight / naturalHeight);
    const width = naturalWidth * shrink;
    const height = naturalHeight * shrink;
    const center = { x: activePageRef.current.width / 2, y: activePageRef.current.height / 2 };
    const now = Date.now();
    const newItem = {
      id: crypto.randomUUID(),
      type: "image",
      pageId: activePageId,
      parentId: null,
      ...getDefaultProps("image"),
      assetId,
      naturalWidth,
      naturalHeight,
      x: center.x - width / 2,
      y: center.y - height / 2,
      width,
      height,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      brandAssetRef: { brandKitId: activeBrandKit.id, resourceId: logo.id, fallbackAssetId: assetId },
      createdAt: now,
      updatedAt: now,
    };
    commit((prev) => [...prev, newItem], { type: "add-object", label: "Insert logo", itemIds: [newItem.id], pageIds: [activePageId] });
    setSelectedIds([newItem.id]);
    recordBrandKitUsed(activeBrandKit.id);
  }

  function selectBrandAuditUsage(pageId, itemIds) {
    if (pageId && pageId !== activePageId) activatePage(pageId);
    setSelectedIds(itemIds);
    setIsBrandAuditOpen(false);
  }

  // Replaces a standalone image's OR a filled frame's content with a newly
  // uploaded file. Preserves position/size/rotation/layer order/group
  // membership/opacity/lock/visibility (only assetId/crop/adjustments/flip
  // change) and resets crop to a centered Fill state, per spec §13's
  // recommended behavior — Undo restores the previous asset and crop in
  // one step since this is a single commit.
  async function replaceImageSrc(id, file) {
    const result = await uploadFileToLibrary(file);
    if (!result.id) return;
    const item = itemsRef.current.find((it) => it.id === id);
    if (!item) return;
    if (item.type === "frame") {
      setFrameContent(id, result.id, result);
    } else {
      updateItem(
        id,
        {
          assetId: result.id,
          naturalWidth: result.width,
          naturalHeight: result.height,
          crop: { ...DEFAULT_CROP },
          adjustments: { ...DEFAULT_ADJUSTMENTS },
        },
        true,
        { type: "replace-image", label: "Replace image", itemIds: [id] }
      );
    }
  }

  // Removing an asset from the Uploads library never touches objects that
  // already reference it (spec §5: "do not automatically delete the binary
  // asset merely because one image object is deleted" — and the reverse
  // holds too here) — those objects simply become "missing asset" the next
  // time useAsset resolves them (ImageNode/FrameNode already render a
  // placeholder for that state). The panel itself asks for confirmation
  // first when usedAssetIds shows the asset is currently referenced.
  async function removeAssetFromLibrary(assetId) {
    await deleteAsset(assetId);
    // The local/cache removal above always happens (unchanged UX — removing
    // an asset from the library never cascades into objects that already
    // reference it). The PERMANENT cloud copy is only removed once nothing
    // this browser knows about — the live workspace, recovery snapshots,
    // version history, or any other saved project — still references it.
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const referenced = await buildReferencedAssetIdSet();
    if (!referenced.has(assetId)) await deleteUserAssetCloud(uid, assetId);
  }

  // Shared by align/distribute below: applies a per-item position delta
  // computed against the LOGICAL selection (which may include groups,
  // each represented by its own derived bounding box — decision 3) by
  // shifting every descendant LEAF of a group instead of the group's own
  // stored fields, then re-deriving that group's (and any ancestors')
  // bounds — keeps a group's visual position in sync with its children
  // rather than detaching the group's bounding marker from its members.
  function applyPositionDeltas(itemsList, deltaById) {
    const now = Date.now();
    let next = itemsList;
    const affectedParentIds = new Set();
    deltaById.forEach(({ dx, dy }, id) => {
      if (!dx && !dy) return;
      const item = next.find((it) => it.id === id);
      if (!item) return;
      if (item.type === "group") {
        const leafIds = new Set(expandToLeafIds(next, [id]));
        next = next.map((it) => (leafIds.has(it.id) ? { ...it, x: it.x + dx, y: it.y + dy, updatedAt: now } : it));
        affectedParentIds.add(id);
      } else {
        next = next.map((it) => (it.id === id ? { ...it, x: it.x + dx, y: it.y + dy, updatedAt: now } : it));
        if (item.parentId) affectedParentIds.add(item.parentId);
      }
    });
    return recomputeAffectedGroupBounds(next, [...affectedParentIds]);
  }

  // Expands the logical selection (leaves and/or groups) to every item
  // that must move/delete/copy together with it — a group's full subtree.
  function getExpandedSelectionItems(selected) {
    const ids = new Set();
    selected.forEach((it) => {
      ids.add(it.id);
      if (it.type === "group") getDescendantIds(items, it.id).forEach((id) => ids.add(id));
    });
    return items.filter((it) => ids.has(it.id));
  }

  function removeSelection() {
    // Inside table cell-edit mode, Delete clears the selected cells' text
    // rather than deleting the whole table object (spec §42) — the table
    // element itself is still "selected" (selectedIds holds its id) the
    // entire time cells are being edited, so this must be checked first.
    if (editingTableIdRef.current) {
      clearTableSelectionCells();
      return;
    }
    if (selectedIds.length === 0) return;
    const deletableTopLevel = selectedItems.filter((item) => !isEffectivelyLocked(item, itemsById));
    if (deletableTopLevel.length === 0) return;
    const idsToDelete = new Set(deletableTopLevel.flatMap((it) => [it.id, ...getDescendantIds(items, it.id)]));
    const affectedParentIds = deletableTopLevel.map((it) => it.parentId).filter(Boolean);
    commit(
      (prev) => recomputeAffectedGroupBounds(prev.filter((item) => !idsToDelete.has(item.id)), affectedParentIds),
      {
        type: "delete-object",
        label: deletableTopLevel.length > 1 ? `Delete ${deletableTopLevel.length} objects` : "Delete object",
        itemIds: [...idsToDelete],
      }
    );
    setSelectedIds((prev) => prev.filter((id) => !idsToDelete.has(id)));
  }

  // forward/backward/front/back all reduce to one reorder primitive
  // (hierarchy.js's reorderLayerItems), scoped to the selection's actual
  // siblings (same parentId + page) so moving a nested item never jumps
  // out of its group and moving a top-level item never jumps into one.
  function reorderSelection(direction) {
    if (selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const anchor = items.find((it) => selectedSet.has(it.id));
    if (!anchor) return;
    const parentId = anchor.parentId ?? null;
    const siblings = items.filter((it) => (it.parentId ?? null) === parentId && it.pageId === anchor.pageId);
    const selectedSiblingIds = siblings.filter((it) => selectedSet.has(it.id)).map((it) => it.id);
    if (selectedSiblingIds.length === 0) return;

    const reorderMeta = { type: "reorder-layer", label: "Reorder layer", itemIds: selectedSiblingIds };
    if (direction === "front") {
      const last = siblings[siblings.length - 1];
      if (!last || selectedSet.has(last.id)) return;
      commit((prev) => reorderLayerItems(prev, selectedSiblingIds, last.id, "after"), reorderMeta);
    } else if (direction === "back") {
      const first = siblings[0];
      if (!first || selectedSet.has(first.id)) return;
      commit((prev) => reorderLayerItems(prev, selectedSiblingIds, first.id, "before"), reorderMeta);
    } else if (direction === "forward") {
      const idx = siblings.findIndex((it) => it.id === selectedSiblingIds[selectedSiblingIds.length - 1]);
      const next = siblings[idx + 1];
      if (!next || selectedSet.has(next.id)) return;
      commit((prev) => reorderLayerItems(prev, selectedSiblingIds, next.id, "after"), reorderMeta);
    } else if (direction === "backward") {
      const idx = siblings.findIndex((it) => it.id === selectedSiblingIds[0]);
      const prevSibling = siblings[idx - 1];
      if (!prevSibling || selectedSet.has(prevSibling.id)) return;
      commit((prev) => reorderLayerItems(prev, selectedSiblingIds, prevSibling.id, "before"), reorderMeta);
    }
  }

  // Returns { cloned, idMap } — idMap lets callers translate an original
  // (pre-clone) id to its new clone id, needed to reselect exactly the
  // logical roots of what was duplicated/pasted (not every descendant).
  function cloneWithNewIds(sourceItems, offset = 20) {
    const now = Date.now();
    const idMap = new Map();
    sourceItems.forEach((item) => idMap.set(item.id, crypto.randomUUID()));
    const cloned = sourceItems.map((item) => ({
      ...item,
      id: idMap.get(item.id),
      // A duplicated child whose parent group ISN'T part of this clone
      // batch stays attached to that same existing group (matches how
      // duplicating one member of a group is expected to behave); a
      // duplicated parent group's own children get remapped to the new
      // group id together.
      parentId: idMap.has(item.parentId) ? idMap.get(item.parentId) : item.parentId ?? null,
      x: item.x + offset,
      y: item.y + offset,
      createdAt: now,
      updatedAt: now,
      // The spread above only copies top-level field references — a
      // chart's data/series/sliceColors/settings are nested
      // arrays/objects that must not be shared between original and
      // clone (editing the duplicate's data would otherwise silently
      // mutate the original's, since both would point at the same
      // array). Every field here is plain JSON-safe data (required by
      // history/autosave anyway), so JSON round-tripping is a safe deep
      // clone.
      ...(item.type === "chart"
        ? {
            data: JSON.parse(JSON.stringify(item.data)),
            series: JSON.parse(JSON.stringify(item.series)),
            sliceColors: JSON.parse(JSON.stringify(item.sliceColors || [])),
            settings: JSON.parse(JSON.stringify(item.settings)),
          }
        : {}),
      // Same reasoning as chart above — cells/columnWidths/rowHeights/
      // mergedCells/styles are nested arrays/objects that must not be
      // shared between a table and its duplicate (spec §29).
      ...(item.type === "table" ? cloneTableData(item) : {}),
    }));
    return { cloned, idMap };
  }

  function copySelection() {
    // Disambiguates "copying the table element" from "copying selected
    // cells inside it" (spec §20) — while editing cells, Cmd+C/X never
    // touch the whole-object clipboard at all.
    if (editingTableIdRef.current) {
      copyTableCellSelection();
      return;
    }
    if (selectedIds.length === 0) return;
    clipboardRef.current = getExpandedSelectionItems(selectedItems).map((item) => ({ ...item }));
    // Also stamps the system clipboard (via handleWindowCopy below) with a
    // marker for this copy, so a later paste can tell whether the system
    // clipboard still holds this in-app copy or something newer copied
    // from another app/site — whichever was copied last wins.
    clipboardTokenRef.current = crypto.randomUUID();
    internalCopyPendingRef.current = true;
    try {
      document.execCommand("copy");
    } catch {
      // best-effort — the in-app clipboard above still works on its own
    }
    window.setTimeout(() => {
      internalCopyPendingRef.current = false;
    }, 0);
  }

  function cutSelection() {
    copySelection();
    removeSelection();
  }

  function pasteClipboard() {
    // While editing table cells, Cmd+V is handled exclusively by
    // handleWindowPaste below (which has access to the real system
    // clipboard text — needed for both internal cell-to-cell paste, since
    // copyTableCellSelection writes TSV to the system clipboard too, and
    // for genuine Excel/Sheets paste) — this keydown-level path stays a
    // no-op so it can't also paste a stray whole-object duplicate.
    if (editingTableIdRef.current) return;
    if (clipboardRef.current.length === 0) return;
    // Pasting always assigns every pasted object (and any nested children)
    // to the currently active page, even if copied from a different one —
    // a group can't span pages, so its whole subtree moves together.
    const { cloned, idMap } = cloneWithNewIds(clipboardRef.current);
    const repaged = cloned.map((item) => ({ ...item, pageId: activePageId }));
    commit([...items, ...repaged], {
      type: "paste",
      label: repaged.length > 1 ? `Paste ${repaged.length} objects` : "Paste object",
      itemIds: repaged.map((it) => it.id),
      pageIds: [activePageId],
    });
    const rootOriginalIds = clipboardRef.current
      .filter((it) => !it.parentId || !clipboardRef.current.some((other) => other.id === it.parentId))
      .map((it) => it.id);
    setSelectedIds(rootOriginalIds.map((id) => idMap.get(id)).filter(Boolean));
  }

  // Text copied from another app/site becomes a new body-style text box,
  // sized to fit and wrapping at the page's right edge (like every
  // flexible text box, see availableTextWidth). Short text is centered on
  // the page; text that has to wrap starts at a small left margin and runs
  // to the right edge.
  function addPastedText(text) {
    const preset = getPresetByKey("body");
    const base = {
      type: "text",
      ...getDefaultProps("text"),
      text,
      fontSize: preset.fontSize,
      fontWeight: preset.fontWeight,
      align: preset.align,
      lineHeight: preset.lineHeight,
      letterSpacing: preset.letterSpacing,
      autoSize: preset.autoSize,
      fontFamily: "Arial",
      fill: "#111827",
    };
    const margin = Math.round(activePage.width * 0.1);
    const { width, height } = measureFlexibleTextBox(base, ensureRichText(base), activePage.width - margin);
    const position = width < activePage.width - margin * 2
      ? centerPositionFor(width, height)
      : { x: margin, y: activePage.height / 2 - height / 2 };
    addItem({ ...base, width, height, ...position }, "Paste text");
  }

  async function addPastedImageFiles(files) {
    for (const file of files) {
      const named = file.name && file.name !== "image.png" ? file : new File([file], `Pasted image ${new Date().toLocaleString()}.png`, { type: file.type });
      const result = await uploadFileToLibrary(named);
      if (!result.id) continue;
      if (activeSidebarSection !== "uploads") {
        await addImageItem(result.id);
      }
    }
  }

  function isInternalClipboardHtml(html) {
    return !!html && !!clipboardTokenRef.current && html.includes(`data-vaycona-clipboard="${clipboardTokenRef.current}"`);
  }

  // Paste from the menus/toolbars (no keyboard paste event to read from):
  // reads the system clipboard directly, so content copied in another app
  // pastes here too. Falls back to the in-app clipboard when the browser
  // blocks or doesn't support clipboard reads.
  async function pasteFromSystemClipboard() {
    if (editingTableIdRef.current) return;
    try {
      if (navigator.clipboard?.read) {
        const clipboardItems = await navigator.clipboard.read();
        for (const clipboardItem of clipboardItems) {
          if (clipboardItem.types.includes("text/html")) {
            const html = await (await clipboardItem.getType("text/html")).text();
            if (isInternalClipboardHtml(html)) {
              pasteClipboard();
              return;
            }
          }
          const imageType = clipboardItem.types.find((type) => type.startsWith("image/"));
          if (imageType) {
            const blob = await clipboardItem.getType(imageType);
            await addPastedImageFiles([new File([blob], "image.png", { type: imageType })]);
            return;
          }
          if (clipboardItem.types.includes("text/plain")) {
            const text = (await (await clipboardItem.getType("text/plain")).text()).trim();
            if (text) {
              addPastedText(text);
              return;
            }
          }
        }
      } else if (navigator.clipboard?.readText) {
        const text = (await navigator.clipboard.readText()).trim();
        if (text) {
          addPastedText(text);
          return;
        }
      }
    } catch {
      // permission denied / unsupported — fall through to the in-app clipboard
    }
    pasteClipboard();
  }

  // Cmd/Ctrl+V: the real `paste` event (handleWindowPaste) carries the
  // system clipboard and decides what to paste. This only covers browsers
  // that don't fire a paste event when nothing editable is focused — if
  // none arrives shortly, paste the in-app clipboard as before.
  function schedulePasteFallback() {
    window.clearTimeout(pasteFallbackTimerRef.current);
    pasteFallbackTimerRef.current = window.setTimeout(() => {
      pasteFallbackTimerRef.current = null;
      pasteClipboardRef.current();
    }, 150);
  }

  function duplicateSelection() {
    if (selectedIds.length === 0) return;
    const sourceItems = getExpandedSelectionItems(selectedItems);
    const { cloned, idMap } = cloneWithNewIds(sourceItems);
    commit([...items, ...cloned], {
      type: "duplicate",
      label: cloned.length > 1 ? `Duplicate ${cloned.length} objects` : "Duplicate object",
      itemIds: cloned.map((it) => it.id),
    });
    setSelectedIds(selectedIds.map((id) => idMap.get(id)).filter(Boolean));
  }

  // Real group objects (Phase 5) — see hierarchy.js for the full model.
  // Requires the selection to share one page AND one parent (grouping
  // across pages, or a selection that already spans different nesting
  // levels, is disabled rather than guessed at).
  function groupSelection() {
    if (selectedIds.length < 2) return;
    const selectedSet = new Set(selectedIds);
    const toGroup = items.filter((it) => selectedSet.has(it.id));
    if (toGroup.length < 2) return;
    const pageId = toGroup[0].pageId;
    const parentId = toGroup[0].parentId ?? null;
    if (toGroup.some((it) => it.pageId !== pageId || (it.parentId ?? null) !== parentId)) return;

    const now = Date.now();
    const box = unionBounds(toGroup.map(getItemBounds));
    const groupId = crypto.randomUUID();
    const groupItem = {
      id: groupId,
      type: "group",
      pageId,
      parentId,
      name: "Group",
      x: box.left,
      y: box.top,
      width: box.width,
      height: box.height,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      createdAt: now,
      updatedAt: now,
    };

    // Contiguity invariant (hierarchy.js): members are reinserted as one
    // contiguous block, group item immediately after its children, at the
    // array position of the first-encountered (lowest-stacked) member.
    const next = [];
    let inserted = false;
    items.forEach((it) => {
      if (selectedSet.has(it.id)) {
        if (!inserted) {
          toGroup.forEach((member) => next.push({ ...member, parentId: groupId, updatedAt: now }));
          next.push(groupItem);
          inserted = true;
        }
      } else {
        next.push(it);
      }
    });
    commit(next, { type: "group", label: "Group objects", itemIds: [groupId, ...toGroup.map((it) => it.id)] });
    setSelectedIds([groupId]);
  }

  function ungroupSelection() {
    const groupsToUngroup = selectedItems.filter((it) => it.type === "group");
    if (groupsToUngroup.length === 0) return;
    const now = Date.now();
    const groupIds = new Set(groupsToUngroup.map((g) => g.id));
    const childIdsToSelect = items.filter((it) => groupIds.has(it.parentId)).map((it) => it.id);
    const next = items
      .filter((it) => !groupIds.has(it.id))
      .map((it) => {
        if (groupIds.has(it.parentId)) {
          const parentGroup = groupsToUngroup.find((g) => g.id === it.parentId);
          return { ...it, parentId: parentGroup.parentId ?? null, updatedAt: now };
        }
        return it;
      });
    commit(next, { type: "ungroup", label: "Ungroup objects", itemIds: [...groupIds, ...childIdsToSelect] });
    setSelectedIds(childIdsToSelect);
  }

  // GroupPropertiesBar's X/Y fields — moves every descendant leaf by the
  // same delta (see applyPositionDeltas) rather than writing the group's
  // own derived x/y directly, keeping the group's bounding box in sync.
  function moveGroupBy(groupId, dx, dy) {
    if (!dx && !dy) return;
    commit(applyPositionDeltas(items, new Map([[groupId, { dx, dy }]])), {
      type: "move",
      label: "Move group",
      itemIds: [groupId],
    });
  }

  // Group opacity has no real composited Konva node to apply to (decision
  // in the Phase 5 plan) — implemented as a direct bulk-set onto every
  // descendant leaf. Documented tradeoff: not a reversible per-child
  // override like lock/hidden, just a plain overwrite.
  function setGroupOpacity(groupId, value) {
    const leafIds = new Set(expandToLeafIds(items, [groupId]));
    const now = Date.now();
    commit(
      items.map((item) =>
        leafIds.has(item.id) || item.id === groupId ? { ...item, opacity: value, updatedAt: now } : item
      ),
      { type: "edit-property", label: "Change group opacity", itemIds: [groupId] }
    );
  }

  // Smart Spacing's Gap field for a selected group's direct children
  // (GroupPropertiesBar) — same exact-gap math as the multi-select Gap
  // field (distributeSelection), just scoped to one group's own children
  // instead of the raw selection, and re-synced into lockSpacing.gap if
  // spacing is currently locked so the two controls never disagree.
  function distributeGroupChildren(groupId, axis, gapPx) {
    const group = items.find((it) => it.id === groupId && it.type === "group");
    if (!group) return;
    const children = items.filter((it) => it.parentId === groupId);
    if (children.length < 2) return;
    const distributed = distributeItemsWithGap(children, axis, gapPx);
    const deltaById = new Map(
      distributed.map((a) => {
        const orig = children.find((o) => o.id === a.id);
        return [a.id, { dx: a.x - orig.x, dy: a.y - orig.y }];
      })
    );
    let next = applyPositionDeltas(items, deltaById);
    if (group.lockSpacing) {
      next = next.map((it) =>
        it.id === groupId ? { ...it, lockSpacing: { axis, gap: Math.max(0, gapPx) }, updatedAt: Date.now() } : it
      );
    }
    commit(next, { type: "distribute", label: "Set group spacing", itemIds: [groupId, ...children.map((c) => c.id)] });
  }

  // Lock Spacing (spec §6): captures the group's current per-axis gap onto
  // the group item itself (`lockSpacing: {axis, gap}`) rather than making
  // every group implicitly flex-like — only opted-in groups get their
  // children re-snapped to a fixed gap on resize (see handleTransformEnd).
  // Toggling off just clears the flag; children keep whatever position
  // they're already at.
  function toggleLockSpacing(groupId) {
    const group = items.find((it) => it.id === groupId && it.type === "group");
    if (!group) return;
    if (group.lockSpacing) {
      commit(items.map((it) => (it.id === groupId ? { ...it, lockSpacing: null, updatedAt: Date.now() } : it)), {
        type: "edit-property",
        label: "Unlock spacing",
        itemIds: [groupId],
      });
      return;
    }
    const children = items.filter((it) => it.parentId === groupId);
    if (children.length < 2) return;
    const axis = inferDistributeAxis(children);
    const gap = Math.max(0, computeCurrentGap(children, axis) ?? 0);
    commit(
      items.map((it) => (it.id === groupId ? { ...it, lockSpacing: { axis, gap }, updatedAt: Date.now() } : it)),
      { type: "edit-property", label: "Lock spacing", itemIds: [groupId] }
    );
  }

  // Collage fill (spec follow-up): one image split across every
  // shape/text descendant of a group, so together they read as one
  // continuous photo. Reuses the EXISTING per-item `fillImage` descriptor
  // and renderer unchanged (ShapeNode/SimpleTextNode already resolve it) —
  // this just computes, per child, the {zoom, offsetX, offsetY} that make
  // that per-shape cover-fit crop line up with the slice of the source
  // image that would appear behind it if the whole image were laid out
  // once across the group's bounding box, then writes it directly onto
  // each child. A one-shot computation (like distribute/align elsewhere in
  // this file), not a live constraint: moving/resizing the GROUP as a
  // whole keeps the pieces aligned (fillImage's zoom/offset are normalized
  // fractions of each child's own box, invariant under a uniform group
  // resize), but repositioning one child independently afterward will
  // break its piece out of alignment with the others, same as any other
  // one-shot arrange action.
  async function fillGroupWithImage(groupId, assetId) {
    const meta = await getAssetMeta(assetId);
    const naturalWidth = meta?.width;
    const naturalHeight = meta?.height;
    if (!naturalWidth || !naturalHeight) return;

    const latestItems = itemsRef.current;
    const group = latestItems.find((it) => it.id === groupId && it.type === "group");
    if (!group) return;
    const targets = getDescendantIds(latestItems, groupId)
      .map((id) => latestItems.find((it) => it.id === id))
      .filter(
        (it) => it && (it.type === "shape" || it.type === "text") && it.width > 0 && it.height > 0 && !isEffectivelyLocked(it, itemsById)
      );
    if (targets.length === 0) return;

    const groupBox = getItemBounds(group);
    // Cover-scale a single copy of the source image over the whole
    // group, centered — this is the "virtual background" every child's
    // own crop window is sliced out of.
    const scale = Math.max(groupBox.width / naturalWidth, groupBox.height / naturalHeight);
    const drawWidth = naturalWidth * scale;
    const drawHeight = naturalHeight * scale;
    const imageOriginX = groupBox.left - (drawWidth - groupBox.width) / 2;
    const imageOriginY = groupBox.top - (drawHeight - groupBox.height) / 2;

    const now = Date.now();
    const updatesById = new Map();
    targets.forEach((child) => {
      // This child's slice of the source image, in natural pixel coords.
      const targetX = (child.x - imageOriginX) / scale;
      const targetY = (child.y - imageOriginY) / scale;
      const targetW = Math.max(1, child.width / scale);
      const targetH = Math.max(1, child.height / scale);
      // Solve computeCropLayout's own "fill" (cover) formula backwards for
      // the {zoom, offsetX, offsetY} that reproduce exactly that slice —
      // valid because targetW/targetH always share child's own box aspect
      // ratio by construction (both were divided by the same `scale`).
      const boxAspect = child.width / child.height;
      const naturalAspect = naturalWidth / naturalHeight;
      const baseCropWidth = naturalAspect > boxAspect ? naturalHeight * boxAspect : naturalWidth;
      const zoom = Math.max(1, baseCropWidth / targetW);
      const offsetX = Math.max(0, Math.min(1, (targetX + targetW / 2) / naturalWidth));
      const offsetY = Math.max(0, Math.min(1, (targetY + targetH / 2) / naturalHeight));
      updatesById.set(child.id, {
        fillImage: { assetId, fit: "fill", zoom, offsetX, offsetY, rotation: 0, opacity: 1, flipX: false, flipY: false },
        fillGradient: undefined,
        updatedAt: now,
      });
    });

    commit(latestItems.map((it) => (updatesById.has(it.id) ? { ...it, ...updatesById.get(it.id) } : it)), {
      type: "edit-property",
      label: "Fill group with image",
      itemIds: [...updatesById.keys()],
    });
  }

  function toggleLockSelection() {
    if (selectedIds.length === 0) return;
    const allLocked = selectedItems.every((item) => item.locked);
    commit(
      items.map((item) =>
        selectedIds.includes(item.id) ? { ...item, locked: !allLocked, updatedAt: Date.now() } : item
      ),
      { type: "toggle-lock", label: allLocked ? "Unlock objects" : "Lock objects", itemIds: [...selectedIds] }
    );
  }

  function toggleHiddenSelection() {
    if (selectedIds.length === 0) return;
    const allHidden = selectedItems.every((item) => item.hidden);
    commit(
      items.map((item) =>
        selectedIds.includes(item.id) ? { ...item, hidden: !allHidden, updatedAt: Date.now() } : item
      ),
      { type: "toggle-hidden", label: allHidden ? "Show objects" : "Hide objects", itemIds: [...selectedIds] }
    );
  }

  function toggleItemLocked(id) {
    const target = items.find((item) => item.id === id);
    updateItem(id, { locked: !target?.locked }, true, {
      type: "toggle-lock",
      label: target?.locked ? "Unlock object" : "Lock object",
      itemIds: [id],
    });
  }

  function toggleItemHidden(id) {
    const target = items.find((item) => item.id === id);
    updateItem(id, { hidden: !target?.hidden }, true, {
      type: "toggle-hidden",
      label: target?.hidden ? "Show object" : "Hide object",
      itemIds: [id],
    });
  }

  function renameItem(id, name) {
    updateItem(id, { name }, true, { type: "rename-object", label: "Rename object", itemIds: [id] });
  }

  const NUDGE_COALESCE_MS = 500;

  // dirX/dirY: -1/0/1 direction from the arrow key. size: "standard" |
  // "large" | "fine" (spec §55) — the actual px increment is read from
  // precisionPrefs, never hardcoded, so Precision Settings' nudge fields
  // (spec §56) take effect immediately.
  function nudgeSelection(dirX, dirY, size = "standard") {
    if (selectedIds.length === 0) return;
    // documentBody (Standard Document's auto-created body text) stays
    // selected after exiting edit mode (e.g. clicking File/Edit/View/Help),
    // and focus then sits on a plain <button> — not a form field or
    // contentEditable, so useKeyboardShortcuts' isTypingTarget guard
    // doesn't block arrow keys. Without this, using arrow keys for
    // anything at all (even just navigating an open menu) would nudge the
    // still-selected text by a pixel each press — exactly the "shifting"
    // this item must never do.
    const movable = selectedItems.filter((item) => !isEffectivelyLocked(item, itemsById) && !item.documentBody);
    if (movable.length === 0) return;
    const prefs = precisionPrefsRef.current;
    const increment = size === "large" ? prefs.nudgeLarge : size === "fine" ? prefs.nudgeFine : prefs.nudgeStandard;
    const dx = dirX * increment;
    const dy = dirY * increment;
    // Same "once in a group, always moves as the whole group" rule as
    // dragging (onItemDragStart) — a selected child inside a group (picked
    // via double-click-into-group) expands to its top-level group's full
    // leaf set instead of nudging alone.
    const itemsNow = itemsRef.current;
    const idSet = new Set();
    movable.forEach((item) => {
      const chain = getAncestorChain(itemsNow, item.id);
      const topGroupId = chain.length > 1 ? chain[chain.length - 1] : null;
      if (topGroupId) expandToLeafIds(itemsNow, [topGroupId]).forEach((leafId) => idSet.add(leafId));
      else idSet.add(item.id);
    });
    const ids = [...idSet];

    if (!nudgeSessionRef.current) {
      nudgeSessionRef.current = { ids, timer: null };
    }
    const session = nudgeSessionRef.current;
    const deltaById = new Map(ids.map((id) => [id, { dx, dy }]));
    const next = applyPositionDeltas(itemsRef.current, deltaById);
    itemsRef.current = next;
    setItems(next);

    clearTimeout(session.timer);
    session.timer = setTimeout(() => {
      nudgeSessionRef.current = null;
      commit(itemsRef.current, {
        type: "nudge",
        label: session.ids.length > 1 ? `Move ${session.ids.length} objects` : "Move object",
        itemIds: session.ids,
      });
    }, NUDGE_COALESCE_MS);
  }

  // Phase 10 §51/§52 — numeric X/Y/Width/Height for a multi-selection,
  // applied to the COMBINED bounding box: X/Y translate every selected
  // item by the same delta (relative positions preserved exactly);
  // Width/Height scale every item's position+size proportionally around
  // the group's top-left corner (documented as the one supported anchor
  // for multi-selection resize this phase — per-item anchor selection
  // for a multi-selection is a further-scope enhancement, not built here).
  function applyMultiSelectionTransform(changes) {
    if (selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const toTransform = items.filter((item) => selectedSet.has(item.id));
    if (toTransform.length === 0) return;
    const bounds = unionBounds(toTransform.map(getItemBounds));

    let scaleX = 1;
    let scaleY = 1;
    const originX = bounds.left;
    const originY = bounds.top;
    if (changes.width !== undefined && bounds.width > 0) scaleX = changes.width / bounds.width;
    if (changes.height !== undefined && bounds.height > 0) scaleY = changes.height / bounds.height;
    const dx = changes.x !== undefined ? changes.x - bounds.left : 0;
    const dy = changes.y !== undefined ? changes.y - bounds.top : 0;

    const next = items.map((item) => {
      if (!selectedSet.has(item.id)) return item;
      const relX = item.x - originX;
      const relY = item.y - originY;
      return {
        ...item,
        x: originX + relX * scaleX + dx,
        y: originY + relY * scaleY + dy,
        width: item.width * scaleX,
        height: item.height * scaleY,
        updatedAt: Date.now(),
      };
    });
    commit(next, { type: "resize", label: `Transform ${toTransform.length} objects`, itemIds: [...selectedIds] });
  }

  function alignSelection(edge) {
    if (selectedIds.length < 2) return;
    const selectedSet = new Set(selectedIds);
    const toAlign = items.filter((item) => selectedSet.has(item.id));
    const aligned = alignItems(toAlign, edge);
    const deltaById = new Map(
      aligned.map((a) => {
        const orig = toAlign.find((o) => o.id === a.id);
        return [a.id, { dx: a.x - orig.x, dy: a.y - orig.y }];
      })
    );
    commit(applyPositionDeltas(items, deltaById), {
      type: "align",
      label: toAlign.length > 1 ? `Align ${toAlign.length} objects` : "Align object",
      itemIds: toAlign.map((it) => it.id),
    });
  }

  // mode: "center-h" | "center-v" | "center-both" — relative to the active
  // page, for one or more selected items (each recentered independently).
  function alignSelectionToPage(mode) {
    if (selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    // documentBody (Standard Document's body text) is never repositionable
    // by anything — same rule already applied to dragging/nudging.
    const toAlign = items.filter((item) => selectedSet.has(item.id) && !isEffectivelyLocked(item, itemsById) && !item.documentBody);
    if (toAlign.length === 0) return;
    const aligned = alignToPage(toAlign, activePage, mode);
    const deltaById = new Map(
      aligned.map((a) => {
        const orig = toAlign.find((o) => o.id === a.id);
        return [a.id, { dx: a.x - orig.x, dy: a.y - orig.y }];
      })
    );
    commit(applyPositionDeltas(items, deltaById), {
      type: "align",
      label: toAlign.length > 1 ? `Align ${toAlign.length} objects to page` : "Align object to page",
      itemIds: toAlign.map((it) => it.id),
    });
  }

  // gapPx omitted -> classic "distribute evenly" (equal gap derived from
  // the selection's own span). gapPx provided -> Smart Spacing's exact-gap
  // mode (distributeItemsWithGap), which only needs 2+ items since there's
  // no "even spacing" ambiguity to resolve.
  function distributeSelection(axis, gapPx) {
    if (gapPx == null && selectedIds.length < 3) return;
    if (gapPx != null && selectedIds.length < 2) return;
    const selectedSet = new Set(selectedIds);
    const toDistribute = items.filter((item) => selectedSet.has(item.id));
    const distributed =
      gapPx != null ? distributeItemsWithGap(toDistribute, axis, gapPx) : distributeItems(toDistribute, axis);
    const deltaById = new Map(
      distributed.map((a) => {
        const orig = toDistribute.find((o) => o.id === a.id);
        return [a.id, { dx: a.x - orig.x, dy: a.y - orig.y }];
      })
    );
    commit(applyPositionDeltas(items, deltaById), {
      type: "distribute",
      label: `Distribute ${toDistribute.length} objects`,
      itemIds: toDistribute.map((it) => it.id),
    });
  }

  // --- Group transform helpers (Phase 5 decision 8) ---

  // Lines/arrows opt out of the shared multi-node Transformer (endpoint
  // handles instead), so they can't ride along on Konva's native
  // multi-node rigid-group transform like every other leaf type when
  // they're a member of a transformed group. This recomputes each line's
  // x/y/width/rotation from a computed old-box -> new-box affine delta
  // (translate + uniform scale) via the registry's `applyMatrix` hook —
  // see objectRegistry.js's `line` entry. Documented limitation: this is
  // computed from axis-aligned bounds, so large-angle group ROTATION
  // isn't perfectly angle-preserving for line members (translate/resize
  // are exact) — flagged for future refinement, not blocking this phase.
  function applyGroupDeltaToLines(itemsList, lineIds, oldBox, newBox) {
    if (lineIds.length === 0) return itemsList;
    const sx = oldBox.width > 0 ? newBox.width / oldBox.width : 1;
    const sy = oldBox.height > 0 ? newBox.height / oldBox.height : 1;
    const transformPoint = (point) => ({
      x: newBox.x + (point.x - oldBox.x) * sx,
      y: newBox.y + (point.y - oldBox.y) * sy,
    });
    const lineIdSet = new Set(lineIds);
    return itemsList.map((item) => {
      if (!lineIdSet.has(item.id)) return item;
      const applyMatrix = getApplyMatrix(item.type);
      if (!applyMatrix) return item;
      return { ...item, ...applyMatrix(item, transformPoint), updatedAt: Date.now() };
    });
  }

  // Restores a page id that's still valid after a snapshot swap — undoing
  // "add page" or redoing "delete page" can leave the currently-active
  // page id absent from the restored `pages` array.
  function pickValidActivePageId(candidatePages, preferredId) {
    return candidatePages.some((p) => p.id === preferredId) ? preferredId : candidatePages[0]?.id;
  }

  // Undo/redo never create a new "normal" history entry — they only move
  // `historyState.index` across the existing stack (see history.js). Both
  // read/write historyStateRef synchronously (not just the historyState
  // variable) so a flush-then-undo happening in the same tick — Cmd+Z while
  // still inside an active text edit, see useKeyboardShortcuts wiring below
  // — sees the entry that flush just pushed rather than a stale index.
  function undo() {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode(); // flushes pending typing into its own entry first
    if (croppingItemIdRef.current) cancelCropMode(); // uncommitted crop gesture — revert, don't fold into undo
    if (imageFillEditItemIdRef.current) cancelImageFillEditMode(); // uncommitted image-fill gesture — same reasoning
    if (fadeEditItemIdRef.current) cancelFadeMode(); // uncommitted fade gesture — same reasoning
    const current = historyStateRef.current;
    if (!historyCanUndo(current)) return;
    const undoneEntry = current.history[current.index];
    const nextIndex = current.index - 1;
    const snapshot = current.history[nextIndex];
    const nextHistory = { ...current, index: nextIndex };
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);
    setItems(snapshot.items);
    setPages(snapshot.pages);
    setGuides(snapshot.guides || []);
    // Restores a sensible selection (spec §10) — whatever the undone action
    // touched, if it still exists post-undo (e.g. undoing a delete restores
    // the deleted object AND reselects it; undoing an add leaves nothing to
    // select since the object is now gone).
    setSelectedIds(undoneEntry.meta.itemIds.filter((id) => snapshot.items.some((it) => it.id === id)));
    setEnteredGroupId(null);
    setActivePageId((prev) => pickValidActivePageId(snapshot.pages, prev));
  }

  function redo() {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    if (croppingItemIdRef.current) cancelCropMode();
    if (imageFillEditItemIdRef.current) cancelImageFillEditMode();
    if (fadeEditItemIdRef.current) cancelFadeMode();
    const current = historyStateRef.current;
    if (!historyCanRedo(current)) return;
    const nextIndex = current.index + 1;
    const snapshot = current.history[nextIndex];
    const nextHistory = { ...current, index: nextIndex };
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);
    setItems(snapshot.items);
    setPages(snapshot.pages);
    setGuides(snapshot.guides || []);
    setSelectedIds(snapshot.meta.itemIds.filter((id) => snapshot.items.some((it) => it.id === id)));
    setEnteredGroupId(null);
    setActivePageId((prev) => pickValidActivePageId(snapshot.pages, prev));
  }

  // The live stage's canvas now extends PASTEBOARD_MARGIN_PX beyond the
  // page on every edge (see renderActivePage) so off-page objects stay
  // visible while editing — crop back to just the page rect here so
  // template thumbnails never include pasteboard margin or stray content
  // parked outside the page.
  function captureStagePng() {
    const stage = stageRef.current;
    const page = activePageRef.current;
    const marginPx = PASTEBOARD_MARGIN_PX * RENDER_SCALE_CAP;
    return stage.toDataURL({
      x: marginPx,
      y: marginPx,
      width: page.width * RENDER_SCALE_CAP,
      height: page.height * RENDER_SCALE_CAP,
      pixelRatio: 2 / RENDER_SCALE_CAP,
      mimeType: "image/png",
    });
  }

  // Phase 9 — the real PNG/JPEG/PDF/SVG export/download pipeline lives in
  // src/export/*; this function just opens the dialog that drives it (see
  // ExportDialog.jsx / exportService.js). `format` is only an initial
  // preset (from a specific File-menu item) — the dialog lets the user
  // change it before exporting.
  // Called right before a save/print renders: claims this project against
  // the free allowance if needed and says whether to watermark. Fails closed
  // (watermarked) when the allowance can't be checked, e.g. offline.
  async function resolveWatermark() {
    if (subscriptionTier !== "free") return false;
    try {
      return (await claimFreeProject(projectKeyRef.current)).watermark;
    } catch (err) {
      console.warn("Free project check failed:", err?.code || err);
      return true;
    }
  }

  function openExportDialog(format = null) {
    if (requireAccount()) return;
    setExportDialogFormat(format);
    setIsExportDialogOpen(true);
  }

  // Share button — this app has no backend, so there's no persistent
  // shareable link to generate. Instead this renders the current page to a
  // PNG (same pipeline as export) and hands it to the OS share sheet via
  // the Web Share API, so the user can send it to Messages/Mail/AirDrop/
  // whatever's registered. Falls back to a normal download if the browser
  // doesn't support sharing files (e.g. desktop Firefox).
  async function shareDesign() {
    if (requireAccount()) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    const context = { pages, activePageId, items: resolveStaticExportItems(items, pages), projectName };
    const { request, errors } = buildExportRequest(
      { format: "png", pageSelection: "current", filenameBase: projectName },
      context
    );
    if (errors.length) {
      setStatus(errors[0]);
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    setStatus("Preparing to share…");
    try {
      const result = await runExport({ ...request, watermark: await resolveWatermark() }, context);
      const file = new File([result.blob], result.filename, { type: result.blob.type });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: projectName });
        setStatus("");
        return;
      }
      downloadExportResult(result.blob, result.filename);
      setStatus("Sharing isn't supported in this browser — downloaded instead");
      window.setTimeout(() => setStatus(""), 3000);
    } catch (error) {
      if (error?.name === "AbortError") {
        setStatus("");
        return;
      }
      setStatus(error?.message || "Couldn't share this design.");
      window.setTimeout(() => setStatus(""), 3000);
    }
  }

  // File > Print — reuses the same PDF pipeline as "Export as PDF" (spec
  // rule 7: one render pipeline) rather than a separate print-specific
  // renderer or a CSS @media print stylesheet, which would either
  // duplicate rendering logic or bake in whatever's currently selected/
  // zoomed on screen. Opens the print-ready PDF in a new (real, top-level)
  // tab rather than a hidden iframe — the hidden-iframe auto-print trick is
  // known-flaky (the PDF plugin isn't reliably ready when print() fires);
  // a genuine tab navigated to the PDF is what actually supports
  // window.print() reliably in Chromium/Firefox. Still best-effort: some
  // browsers restrict or ignore print() on a plugin-rendered document, in
  // which case the tab is left open with its own print button as a
  // fallback the user can click themselves.
  async function handlePrint() {
    if (requireAccount()) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    // A card has to be imposed onto the sheet (and printed double-sided),
    // which is what the Print Settings dialog does.
    if (cardProject) {
      setIsCardPrintOpen(true);
      return;
    }
    // Same for label sheets: every label has to land on its position.
    if (labelSheet) {
      setIsLabelPrintOpen(true);
      return;
    }

    // iOS Safari: the desktop path below (open a blank tab, navigate it to
    // a blob: PDF URL, call print() on that tab) is unreliable there —
    // iOS's blob-URL-in-a-new-tab navigation regularly leaves the tab
    // blank, and there's no desktop-style PDF-plugin toolbar for
    // window.print() to drive on a *different* window even when the tab
    // does load. iOS doesn't have a script-triggered print dialog at all;
    // printing goes through the Share Sheet (AirPrint lives inside it),
    // reached here via the Web Share API with the PDF as a real File — no
    // new tab, no window.print(). Desktop/Android are untouched below.
    if (isIOSWebKit() || isMobileApp) {
      const context = { pages, activePageId, items: resolveStaticExportItems(items, pages), projectName };
      const { request, errors } = buildExportRequest(
        { format: "pdf", pageSelection: "all", pdfMode: "standard", filenameBase: projectName },
        context
      );
      if (errors.length) {
        setStatus(errors[0]);
        window.setTimeout(() => setStatus(""), 3000);
        return;
      }
      setStatus("Preparing to print…");
      try {
        const result = await runExport({ ...request, watermark: await resolveWatermark() }, context);
        const file = new File([result.blob], result.filename, { type: "application/pdf" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: result.filename });
        } else {
          // Older iOS without file-sharing support: at least get the PDF
          // onto the device (Files app / Downloads), openable and
          // printable from there.
          downloadExportResult(result.blob, result.filename);
        }
        setStatus("");
      } catch (err) {
        // The user backing out of the Share Sheet also rejects as
        // AbortError — that's a cancel, not a failure, so stays silent.
        if (err?.name !== "AbortError") {
          setStatus(err.message || "Print failed.");
          window.setTimeout(() => setStatus(""), 3000);
        } else {
          setStatus("");
        }
      }
      return;
    }

    // Opened synchronously, before any `await`, so it stays tied to this
    // click's user-gesture — otherwise the browser treats the later
    // `.location` assignment as a script-initiated popup and silently
    // blocks it (confirmed: an async window.open() after the PDF render
    // produced a blank, un-navigated tab).
    const printWindow = window.open("", "_blank");
    const context = { pages, activePageId, items: resolveStaticExportItems(items, pages), projectName };
    const { request, errors } = buildExportRequest(
      { format: "pdf", pageSelection: "all", pdfMode: "standard", filenameBase: projectName },
      context
    );
    if (errors.length) {
      printWindow?.close();
      setStatus(errors[0]);
      window.setTimeout(() => setStatus(""), 3000);
      return;
    }
    setStatus("Preparing to print…");
    try {
      const result = await runExport({ ...request, watermark: await resolveWatermark() }, context);
      const url = URL.createObjectURL(result.blob);
      if (printWindow) {
        printWindow.location.href = url;
        // Best-effort auto-print: whichever fires first — the tab's own
        // `load` event, or the fallback timer for browsers that don't
        // fire `load` for a plugin-rendered PDF — triggers print(), with
        // a short settle delay so the PDF viewer has actually painted
        // before the OS print dialog opens. The `printed` guard stops
        // both paths from opening the dialog twice.
        let printed = false;
        const tryPrint = () => {
          if (printed) return;
          printed = true;
          window.setTimeout(() => {
            try {
              printWindow.focus();
              printWindow.print();
            } catch {
              // Left silent — the tab itself is still open and usable,
              // with its own print button, so this isn't a dead end.
            }
          }, 300);
        };
        printWindow.addEventListener("load", tryPrint, { once: true });
        window.setTimeout(tryPrint, 1500);
      } else {
        // Popup blocked outright (no window handle at all) — fall back to
        // downloading the PDF instead of losing the render entirely.
        downloadExportResult(result.blob, result.filename);
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setStatus("");
    } catch (err) {
      printWindow?.close();
      setStatus(err.message || "Print failed.");
      window.setTimeout(() => setStatus(""), 3000);
    }
  }

  // Distance from point p to segment a-b, in content-space units — used to
  // hit-test the eraser against a brush stroke's polyline.
  function distanceToSegment(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  function eraserHitsBrushItem(item, point, radius) {
    const pts = item.points || [];
    const hitRadius = radius + (item.strokeWidth || 8) / 2;
    if (pts.length < 4) {
      if (pts.length < 2) return false;
      return Math.hypot(point.x - (item.x + pts[0]), point.y - (item.y + pts[1])) <= hitRadius;
    }
    for (let i = 0; i < pts.length - 2; i += 2) {
      const a = { x: item.x + pts[i], y: item.y + pts[i + 1] };
      const b = { x: item.x + pts[i + 2], y: item.y + pts[i + 3] };
      if (distanceToSegment(point, a, b) <= hitRadius) return true;
    }
    return false;
  }

  // Called on every pointer move while erasing — marks touched strokes as
  // "pending erase" immediately (erasePreviewIds hides them from render
  // right away) but doesn't delete anything until the gesture ends
  // (finalizeErase), matching the single-commit-per-gesture pattern used
  // elsewhere (commitCropGesture etc.) so a whole erase drag is one undo step.
  function handleEraseMove(pointer) {
    const radius = brushSize / 2 + 6;
    let changed = false;
    for (const item of itemsRef.current) {
      if (item.type !== "brush" || item.pageId !== activePageId) continue;
      if (pendingEraseIdsRef.current.has(item.id)) continue;
      if (eraserHitsBrushItem(item, pointer, radius)) {
        pendingEraseIdsRef.current.add(item.id);
        changed = true;
      }
    }
    if (changed) setErasePreviewIds(new Set(pendingEraseIdsRef.current));
  }

  function finalizeErase() {
    const ids = Array.from(pendingEraseIdsRef.current);
    pendingEraseIdsRef.current = new Set();
    setErasePreviewIds(new Set());
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    commit(itemsRef.current.filter((item) => !idSet.has(item.id)), {
      type: "delete-object",
      label: ids.length > 1 ? `Erase ${ids.length} drawings` : "Erase drawing",
      itemIds: ids,
    });
    setSelectedIds((prev) => prev.filter((id) => !idSet.has(id)));
  }

  function finalizeBrushStroke() {
    const rawPoints = brushPointsRef.current;
    brushPointsRef.current = [];
    setLiveStroke(null);
    if (!rawPoints || rawPoints.length < 2) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < rawPoints.length; i += 2) {
      const x = rawPoints[i];
      const y = rawPoints[i + 1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const relativePoints = [];
    for (let i = 0; i < rawPoints.length; i += 2) {
      relativePoints.push(rawPoints[i] - minX, rawPoints[i + 1] - minY);
    }

    addItem(
      {
        type: "brush",
        x: minX,
        y: minY,
        width: Math.max(1, maxX - minX),
        height: Math.max(1, maxY - minY),
        ...getDefaultProps("brush"),
        points: relativePoints,
        stroke: brushColor,
        strokeWidth: brushSize,
      },
      "Add drawing"
    );
  }

  // Native EyeDropper (Chromium) samples the whole screen with the OS's own
  // picker UI — simplest and most accurate path where it exists. Elsewhere,
  // fall back to a click-to-sample mode: the next canvas click reads a
  // single pixel back off the rendered Stage (handleEyedropperPick below),
  // which works for any object type (image/gradient/text/shape) since it
  // samples the actual composited output, not per-object color fields.
  async function activateEyedropper() {
    if (typeof window !== "undefined" && window.EyeDropper) {
      try {
        const eyeDropper = new window.EyeDropper();
        const result = await eyeDropper.open();
        if (result?.sRGBHex) setBrushColor(result.sRGBHex);
      } catch {
        // User cancelled (Escape/click-away) — no-op.
      }
      return;
    }
    setIsEyedropperActive(true);
  }

  function handleEyedropperPick(event) {
    event?.evt?.preventDefault?.();
    setIsEyedropperActive(false);
    const stage = stageRef.current;
    if (!stage) return;
    try {
      const pos = stage.getPointerPosition();
      if (!pos) return;
      const canvas = stage.toCanvas({ pixelRatio: 1 });
      const ctx = canvas.getContext("2d");
      const { data } = ctx.getImageData(Math.round(pos.x), Math.round(pos.y), 1, 1);
      if (data[3] === 0) return; // transparent — nothing to pick there
      const hex = "#" + [data[0], data[1], data[2]].map((c) => c.toString(16).padStart(2, "0")).join("");
      setBrushColor(hex);
    } catch {
      setStatus("Couldn't pick that color.");
      window.setTimeout(() => setStatus(""), 3000);
    }
  }

  function isEmptyClickTarget(event) {
    const clickedEmpty = event.target === event.target.getStage();
    const clickedBackground = event.target.name() === "canvas-background";
    return clickedEmpty || clickedBackground;
  }

  // Phone: whether a stage-space point falls inside the current selection's
  // box (plus a small margin). A finger there grabs the selection for a
  // preview drag even over transparent pixels, so it must not read as an
  // empty-canvas tap (deselect + marquee) either.
  function isInsidePhoneSelectionBox(pos) {
    const transformer = transformerRef.current;
    if (!pos || !transformer || transformer.nodes().length === 0 || !transformer.isVisible()) return false;
    const box = transformer.getClientRect();
    const pad = 12;
    return pos.x >= box.x - pad && pos.x <= box.x + box.width + pad && pos.y >= box.y - pad && pos.y <= box.y + box.height + pad;
  }

  // Touch long press on an object (or, on a phone, inside the current
  // selection's box): after 500ms without moving more than 10px, selects it
  // and opens the SelectionToolbar.
  function startObjectLongPress(event) {
    cancelObjectLongPress();
    let itemId = null;
    for (let node = event.target; node && !itemId; node = node.getParent?.()) {
      for (const [id, registered] of nodesMapRef.current) {
        if (registered === node) {
          itemId = id;
          break;
        }
      }
    }
    if (!itemId && isPhone && isInsidePhoneSelectionBox(stageRef.current?.getPointerPosition())) itemId = selectedIdsRef.current[0] || null;
    if (!itemId) return;
    objectLongPressStartRef.current = { clientX: event.evt.clientX, clientY: event.evt.clientY };
    objectLongPressTimerRef.current = setTimeout(() => {
      objectLongPressTimerRef.current = null;
      objectLongPressStartRef.current = null;
      if (!selectedIdsRef.current.includes(itemId)) handleSelect(itemId);
      objectLongPressFiredRef.current = true;
      touchToolbarIdsRef.current = null;
      setTouchToolbarOpen(true);
    }, 500);
  }

  function cancelObjectLongPress() {
    if (objectLongPressTimerRef.current) clearTimeout(objectLongPressTimerRef.current);
    objectLongPressTimerRef.current = null;
    objectLongPressStartRef.current = null;
  }

  function handleStageMouseDown(event) {
    if (workspaceRef.current?.isGestureActive?.()) return;
    setContextMenu(null);
    if (isSpaceDown || event.evt.button === 1) return;

    if (isEyedropperActive) {
      handleEyedropperPick(event);
      return;
    }

    if (activeSidebarSection === "brush") {
      const pointer = stageRef.current.getRelativePointerPosition();
      if (!pointer) return;
      if (brushMode === "erase") {
        eraseDrawingRef.current = true;
        handleEraseMove(pointer);
      } else {
        brushDrawingRef.current = true;
        brushPointsRef.current = [pointer.x, pointer.y];
        setLiveStroke({ points: brushPointsRef.current });
      }
      return;
    }

    objectLongPressFiredRef.current = false;
    if (hasCoarsePointer && event.evt.pointerType !== "mouse") startObjectLongPress(event);

    if (!isEmptyClickTarget(event)) return;
    if (isPhone && event.evt.pointerType !== "mouse" && isInsidePhoneSelectionBox(stageRef.current?.getPointerPosition())) return;
    if (editingTableIdRef.current) exitTableEditMode();

    const additive = event.evt.shiftKey || event.evt.metaKey || event.evt.ctrlKey;
    if (!additive) setSelectedIds([]);

    const pointer = stageRef.current.getRelativePointerPosition();
    marqueeStartRef.current = { start: pointer, additive };
    setMarquee({ x: pointer.x, y: pointer.y, width: 0, height: 0 });
    setInteractionMode("marquee");

    // Long-press-to-open-context-menu on empty canvas, touch/pen only — a
    // native `contextmenu` event doesn't reliably fire from a long-press on
    // a Konva canvas, so this is the only path to the background menu on
    // touch. Cancelled by any real movement (handleStageMouseMove) or by
    // lifting before the delay (handleStageMouseUp), same as a normal tap.
    if (hasCoarsePointer && event.evt.pointerType !== "mouse") {
      const clientX = event.evt.clientX;
      const clientY = event.evt.clientY;
      emptyLongPressStartRef.current = { clientX, clientY };
      emptyLongPressTimerRef.current = setTimeout(() => {
        emptyLongPressTimerRef.current = null;
        marqueeStartRef.current = null;
        setMarquee(null);
        setInteractionMode("idle");
        setContextMenu({ x: clientX, y: clientY });
      }, 500);
    }
  }

  function handleStageMouseMove(event) {
    const stage = stageRef.current;
    const pointer = stage.getRelativePointerPosition();
    // cursorPos only feeds the desktop status bar's X/Y readout and the
    // ruler cursor marker (hover concepts a finger doesn't have). On phone,
    // storing it re-rendered the whole editor — and redrew the canvas — on
    // every touchmove, including throughout every drag.
    if (pointer && !isPhone) setCursorPos(pointer);

    // Phone: a pinch's first finger lands a moment before the second, so
    // it has usually already started a marquee (or the empty-canvas
    // long-press timer) by the time the two-finger gesture takes over. Left
    // running, the marquee re-rendered the editor on every move of the
    // pinch and then applied a nonsense selection when it ended — drop it
    // the moment the gesture is detected.
    if (isPhone && workspaceRef.current?.isGestureActive?.()) {
      cancelObjectLongPress();
      if (emptyLongPressTimerRef.current) {
        clearTimeout(emptyLongPressTimerRef.current);
        emptyLongPressTimerRef.current = null;
      }
      if (marqueeStartRef.current) {
        marqueeStartRef.current = null;
        setMarquee(null);
        setInteractionMode("idle");
      }
      return;
    }

    if (pointer && brushDrawingRef.current) {
      brushPointsRef.current = [...brushPointsRef.current, pointer.x, pointer.y];
      setLiveStroke({ points: brushPointsRef.current });
    }
    if (pointer && eraseDrawingRef.current) {
      handleEraseMove(pointer);
    }

    if (objectLongPressTimerRef.current && objectLongPressStartRef.current) {
      const dx = event.evt.clientX - objectLongPressStartRef.current.clientX;
      const dy = event.evt.clientY - objectLongPressStartRef.current.clientY;
      if (Math.hypot(dx, dy) > 10) cancelObjectLongPress();
    }

    if (emptyLongPressTimerRef.current && emptyLongPressStartRef.current) {
      const dx = event.evt.clientX - emptyLongPressStartRef.current.clientX;
      const dy = event.evt.clientY - emptyLongPressStartRef.current.clientY;
      if (Math.hypot(dx, dy) > 10) {
        clearTimeout(emptyLongPressTimerRef.current);
        emptyLongPressTimerRef.current = null;
      }
    }

    if (marqueeStartRef.current && pointer) {
      const { start } = marqueeStartRef.current;
      setMarquee({
        x: Math.min(start.x, pointer.x),
        y: Math.min(start.y, pointer.y),
        width: Math.abs(pointer.x - start.x),
        height: Math.abs(pointer.y - start.y),
      });
    }
  }

  function handleStageMouseUp() {
    if (brushDrawingRef.current) {
      brushDrawingRef.current = false;
      finalizeBrushStroke();
    }
    if (eraseDrawingRef.current) {
      eraseDrawingRef.current = false;
      finalizeErase();
    }

    cancelObjectLongPress();
    if (emptyLongPressTimerRef.current) {
      clearTimeout(emptyLongPressTimerRef.current);
      emptyLongPressTimerRef.current = null;
    }
    // This Stage-level pointerup fires on the release of ANY gesture that
    // bubbles to the Stage — not just its own marquee-select, which is the
    // only thing it's actually responsible for. An item's own Konva
    // dragend is a SEPARATE event (fired by Konva's internal drag state
    // machine, not by this handler) for the SAME physical release, and the
    // two aren't guaranteed to arrive in a fixed order — on touch this
    // pointerup can bubble to the Stage before Konva has finished its own
    // dragend processing for the item. Unconditionally resetting
    // interactionMode to "idle" here was exactly that: it could flip
    // interactionMode away from "dragging" a moment before the item's own
    // onItemDragEnd runs, which lapses unclippedRenderIds' mid-drag freeze
    // (see its own comment) and lets the actively-dragged node get
    // reparented — and destroyed — out from under Konva's own in-flight
    // dragend, crashing on a missing start position. Only touch what this
    // handler actually owns: its own marquee gesture, tracked by
    // marqueeStartRef having actually been set in handleStageMouseDown for
    // an empty-canvas click. If it wasn't, this pointerup belongs to some
    // other gesture (an item drag, a resize, a rotate) that owns its own
    // interactionMode transition.
    if (!marqueeStartRef.current) return;
    if (marquee) {
      const { additive } = marqueeStartRef.current;
      const hasArea = marquee.width > 2 || marquee.height > 2;
      if (hasArea) {
        const marqueeBounds = {
          left: marquee.x,
          top: marquee.y,
          right: marquee.x + marquee.width,
          bottom: marquee.y + marquee.height,
        };
        // Intersect (not fully-contained) — chosen behavior: an object is
        // selected if the marquee touches any part of it.
        const intersecting = items
          .filter(
            (item) =>
              item.pageId === activePageId &&
              item.type !== "group" &&
              !isEffectivelyHidden(item, itemsById) &&
              rectsIntersect(getItemBounds(item), marqueeBounds)
          )
          .map((item) => item.id);
        const resolvedSet = new Set(
          intersecting.map((id) => resolveClickSelection(items, id, { enteredGroupId }))
        );
        const resolved = Array.from(resolvedSet);
        setSelectedIds((prev) => (additive ? Array.from(new Set([...prev, ...resolved])) : resolved));
      }
    }
    marqueeStartRef.current = null;
    setMarquee(null);
    setInteractionMode("idle");
  }

  function handleStageMouseLeave() {
    setCursorPos(null);
  }

  function clientToScreen(clientX, clientY) {
    const rect = canvasFrameRef.current.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  // Inverse of clientToScreen+screenToContent (same rect/scale convention)
  // — used to anchor the right-click context menu just outside a content-
  // space bounding box's right edge instead of at the raw click point, so
  // it always opens beside the selection regardless of where inside it the
  // user actually right-clicked.
  const CONTEXT_MENU_GAP_PX = 12;
  function contentBoundsToMenuAnchor(bounds) {
    const rect = canvasFrameRef.current.getBoundingClientRect();
    const scaleNow = scaleRef.current;
    return {
      x: rect.left + bounds.right * scaleNow + CONTEXT_MENU_GAP_PX,
      y: rect.top + bounds.top * scaleNow,
    };
  }

  // Restricted candidate set for guide-drag snapping (spec §17): page
  // edges/center, this page's margins, and every OTHER guide — reuses the
  // one snapping engine (spec rule 3) rather than a guide-specific snap
  // calculation.
  function guideSnapCandidates(orientation, excludeId) {
    const page = activePageRef.current;
    const others = guidesRef.current.filter((g) => g.id !== excludeId && (g.pageId === page.id || g.pageId === null));
    const { vertical, horizontal } = collectSnapCandidates({
      page,
      items: [],
      excludeIds: new Set(),
      guides: others,
      toggles: { snapToObjects: false, snapToEqualSpacing: false, snapToGrid: false, ...precisionPrefsRef.current },
    });
    return orientation === "vertical" ? vertical : horizontal;
  }

  function updateGuidePosFromClient(clientX, clientY, orientation, id) {
    const screenPoint = clientToScreen(clientX, clientY);
    const contentPoint = screenToContent(screenPoint, { scale, x: 0, y: 0 });
    let pos = orientation === "vertical" ? contentPoint.x : contentPoint.y;
    if (!isAltDownRef.current && snapToGuidesRef.current) {
      const candidates = guideSnapCandidates(orientation, id);
      const threshold = thresholdForScale(precisionPrefsRef.current.snapSensitivityPx, scaleRef.current);
      const snappedPos = snapResizeEdge(pos, candidates, threshold);
      pos = snappedPos;
    }
    pos = Math.round(pos * 100) / 100;
    setGuides((prev) => prev.map((g) => (g.id === id ? { ...g, pos } : g)));
    return pos;
  }

  function handleGuideDragMove(event) {
    const drag = draggingGuideRef.current;
    if (!drag) return;
    updateGuidePosFromClient(event.clientX, event.clientY, drag.orientation, drag.id);
  }

  function endGuideDragListeners() {
    window.removeEventListener("pointermove", handleGuideDragMove);
    window.removeEventListener("pointerup", handleGuideDragUp);
    window.removeEventListener("pointercancel", handleGuideDragUp);
    window.removeEventListener("keydown", handleGuideDragKeyDown);
  }

  function handleGuideDragUp(event) {
    const drag = draggingGuideRef.current;
    endGuideDragListeners();
    draggingGuideRef.current = null;
    if (!drag) return;

    const pos = updateGuidePosFromClient(event.clientX, event.clientY, drag.orientation, drag.id);
    const limit = drag.orientation === "vertical" ? activePage.width : activePage.height;
    const droppedOutside = pos < 0 || pos > limit;
    if (droppedOutside) {
      // New guides dropped outside the page are discarded silently
      // (spec §16); an EXISTING guide dragged back onto the ruler is a
      // deliberate delete gesture (spec §18) — either way, no history
      // entry for a guide that ends up not existing.
      commitGuides((prev) => prev.filter((g) => g.id !== drag.id), {
        type: drag.isNew ? "discard-guide" : "delete-guide",
        label: drag.isNew ? "Discard guide" : "Delete guide",
      });
      return;
    }
    commitGuides(guidesRef.current.map((g) => (g.id === drag.id ? { ...g, pos } : g)), {
      type: drag.isNew ? "add-guide" : "move-guide",
      label: drag.isNew ? "Add guide" : "Move guide",
    });
  }

  // Escape cancels an in-progress guide drag (spec §16): a brand-new guide
  // is removed entirely; an existing guide being moved snaps back to its
  // pre-drag position. Neither path commits a history entry.
  function handleGuideDragKeyDown(event) {
    if (event.key !== "Escape") return;
    const drag = draggingGuideRef.current;
    if (!drag) return;
    endGuideDragListeners();
    draggingGuideRef.current = null;
    if (drag.isNew) {
      setGuides((prev) => prev.filter((g) => g.id !== drag.id));
    } else {
      setGuides((prev) => prev.map((g) => (g.id === drag.id ? { ...g, pos: drag.originalPos } : g)));
    }
  }

  function beginGuideDrag(orientation, existingId = null) {
    if (existingId) {
      const existing = guidesRef.current.find((g) => g.id === existingId);
      if (existing?.locked) return; // spec §19 — locked guides never move
      setSelectedGuideId(existingId);
      draggingGuideRef.current = { id: existingId, orientation, isNew: false, originalPos: existing?.pos ?? 0 };
    } else {
      const guide = createGuide({ pageId: null, orientation, pos: -99999 });
      setGuides((prev) => [...prev, guide]);
      draggingGuideRef.current = { id: guide.id, orientation, isNew: true, originalPos: null };
      setSelectedGuideId(guide.id);
    }
    window.addEventListener("pointermove", handleGuideDragMove);
    window.addEventListener("pointerup", handleGuideDragUp);
    window.addEventListener("pointercancel", handleGuideDragUp);
    window.addEventListener("keydown", handleGuideDragKeyDown);
  }

  // --- Line/arrow endpoint dragging (LineEndpointHandles.jsx) ---
  // Mirrors the guide-drag pattern above: window-level mousemove/mouseup,
  // one commit() on release. The endpoint NOT being dragged is captured
  // once at drag start and kept fixed for the whole gesture.
  function handleLineEndpointDragMove(event) {
    const drag = lineDragRef.current;
    if (!drag) return;
    const screenPoint = clientToScreen(event.clientX, event.clientY);
    const contentPoint = screenToContent(screenPoint, { scale, x: 0, y: 0 });
    const changes = computeLineChangesForEndpoint(drag, contentPoint);
    updateItem(drag.id, changes, false);
  }

  function handleLineEndpointDragUp(event) {
    const drag = lineDragRef.current;
    window.removeEventListener("pointermove", handleLineEndpointDragMove);
    window.removeEventListener("pointerup", handleLineEndpointDragUp);
    window.removeEventListener("pointercancel", handleLineEndpointDragUp);
    lineDragRef.current = null;
    if (!drag) return;
    const screenPoint = clientToScreen(event.clientX, event.clientY);
    const contentPoint = screenToContent(screenPoint, { scale, x: 0, y: 0 });
    const changes = computeLineChangesForEndpoint(drag, contentPoint);
    updateItem(drag.id, changes, true, { type: "resize", label: "Resize line", itemIds: [drag.id] });
  }

  function computeLineChangesForEndpoint(drag, point) {
    if (drag.endpoint === "end") {
      const dx = point.x - drag.fixed.x;
      const dy = point.y - drag.fixed.y;
      return { width: Math.max(1, Math.hypot(dx, dy)), rotation: (Math.atan2(dy, dx) * 180) / Math.PI };
    }
    const dx = drag.fixed.x - point.x;
    const dy = drag.fixed.y - point.y;
    return {
      x: point.x,
      y: point.y,
      width: Math.max(1, Math.hypot(dx, dy)),
      rotation: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  }

  function beginLineEndpointDrag(item, endpoint) {
    const { start, end } = getLineEndpointsContent(item);
    lineDragRef.current = { id: item.id, endpoint, fixed: endpoint === "end" ? start : end };
    window.addEventListener("pointermove", handleLineEndpointDragMove);
    window.addEventListener("pointerup", handleLineEndpointDragUp);
    window.addEventListener("pointercancel", handleLineEndpointDragUp);
  }

  function deleteGuide(id) {
    if (selectedGuideId === id) setSelectedGuideId(null);
    commitGuides((prev) => prev.filter((g) => g.id !== id), { type: "delete-guide", label: "Delete guide" });
  }

  // Delete-key handler wired into useKeyboardShortcuts (spec §22/§88) —
  // returns whether it handled the key, so the hook's generic "delete
  // selected objects" fallback only runs when no guide is selected.
  function deleteSelectedGuide() {
    if (!selectedGuideId) return false;
    const guide = guidesRef.current.find((g) => g.id === selectedGuideId);
    if (!guide || guide.locked) return false;
    deleteGuide(selectedGuideId);
    return true;
  }

  function selectGuide(id) {
    setSelectedGuideId((prev) => (prev === id ? null : id));
  }

  function updateGuide(id, changes) {
    commitGuides((prev) => prev.map((g) => (g.id === id ? { ...g, ...changes } : g)), { type: "edit-guide", label: "Edit guide" });
  }

  function toggleAllGuidesLockedOnPage() {
    const scoped = guidesRef.current.filter((g) => g.pageId === activePageId || g.pageId === null);
    const allLocked = scoped.length > 0 && scoped.every((g) => g.locked);
    commitGuides(
      (prev) => prev.map((g) => (g.pageId === activePageId || g.pageId === null ? { ...g, locked: !allLocked } : g)),
      { type: "edit-guide", label: allLocked ? "Unlock guides" : "Lock guides" }
    );
  }

  function addGuideNumeric({ orientation, pos, pageId, color, locked }) {
    const scopedCount = guidesRef.current.filter((g) => g.pageId === pageId || g.pageId === null).length;
    if (scopedCount >= MAX_GUIDES_PER_PAGE) {
      setStatus(`This page already has the maximum of ${MAX_GUIDES_PER_PAGE} guides — try a layout grid instead.`);
      window.setTimeout(() => setStatus(""), 3500);
      return;
    }
    const guide = createGuide({ orientation, pos, pageId, color, locked });
    commitGuides((prev) => [...prev, guide], { type: "add-guide", label: "Add guide" });
  }

  function clearPageGuides(pageId) {
    commitGuides((prev) => prev.filter((g) => g.pageId !== pageId), { type: "delete-guide", label: "Clear page guides" });
  }

  function clearGuides() {
    commitGuides([], { type: "delete-guide", label: "Clear all guides" });
  }

  function handleCanvasDragOver(event) {
    event.preventDefault();
  }

  // Finds the topmost unlocked, visible, EMPTY-or-filled frame on the
  // active page whose (rotation-ignored, matching bounds.js's existing
  // simplification everywhere else) bounding box contains a content-space
  // point — used so dropping/pasting an image directly over a frame
  // assigns it as that frame's content instead of adding a new standalone
  // image behind it (spec §21/§49).
  function findFrameAtContentPoint(point) {
    const candidates = itemsRef.current.filter(
      (it) => it.pageId === activePageId && it.type === "frame" && !isEffectivelyLocked(it, itemsById) && !isEffectivelyHidden(it, itemsById)
    );
    for (let i = candidates.length - 1; i >= 0; i -= 1) {
      const it = candidates[i];
      if (point.x >= it.x && point.x <= it.x + it.width && point.y >= it.y && point.y <= it.y + it.height) return it;
    }
    return null;
  }

  async function dropAssetAtContentPoint(assetId, contentPoint) {
    const targetFrame = findFrameAtContentPoint(contentPoint);
    if (targetFrame) {
      const meta = await getAssetMeta(assetId);
      setFrameContent(targetFrame.id, assetId, meta);
      return;
    }
    addImageItem(assetId, contentPoint);
  }

  function handleCanvasDrop(event) {
    event.preventDefault();
    const screenPoint = clientToScreen(event.clientX, event.clientY);
    const contentPoint = screenToContent(screenPoint, { scale, x: 0, y: 0 });

    const assetId = event.dataTransfer.getData("application/x-upload-asset-id");
    if (assetId) {
      dropAssetAtContentPoint(assetId, contentPoint);
      return;
    }

    // A library design element dragged from the Elements panel — dropped
    // exactly where it was released (as its own object, never into a
    // frame: elements are vector artwork, not photo content).
    const elementPayload = event.dataTransfer.getData("application/x-vaycona-element");
    if (elementPayload) {
      try {
        addElementItem(JSON.parse(elementPayload), contentPoint);
      } catch {
        // Malformed payload from some other page — ignore.
      }
      return;
    }

    // Raw OS file(s) dragged straight from the desktop/Finder — upload
    // each, then place the first on the page (or into a frame if dropped
    // over one).
    const files = Array.from(event.dataTransfer.files || []).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;
    (async () => {
      for (const [index, file] of files.entries()) {
        const result = await uploadFileToLibrary(file);
        if (!result.id) continue;
        if (index === 0) await dropAssetAtContentPoint(result.id, contentPoint);
      }
    })();
  }

  // Clipboard image paste (spec §48). Ignored while the user is typing/
  // inline-editing text so normal text paste keeps working unaffected.
  // Adds to the active page when the canvas is focused; if the Uploads
  // panel is the active sidebar section, registers the asset without
  // placing it on the page.
  function handleWindowPaste(event) {
    window.clearTimeout(pasteFallbackTimerRef.current);
    const hadPendingKeyboardPaste = pasteFallbackTimerRef.current != null;
    pasteFallbackTimerRef.current = null;
    if (isTypingTarget(document.activeElement) || editingTextIdRef.current) return;
    // Table cell-edit mode with a cell range selected (not actively typing
    // into one cell — that case already returned above via isTypingTarget,
    // since the cell overlay is itself a contentEditable): reads the real
    // system clipboard text so both genuine Excel/Sheets/Numbers paste
    // (spec §21) and Vaycona's own cell-to-cell copy (which also writes
    // TSV to the system clipboard, see copyTableCellSelection) go through
    // this single path. Falls back to the in-app cell clipboard ref if the
    // system clipboard has no usable text (e.g. permissions blocked).
    if (editingTableIdRef.current) {
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain") || "";
      const grid = parseDelimitedText(text) || tableCellClipboardRef.current;
      if (grid) pasteIntoTableSelection(grid);
      return;
    }
    // The system clipboard still holds Vaycona's own last copy → paste
    // those objects (the in-app clipboard is the full-fidelity version).
    if (isInternalClipboardHtml(event.clipboardData?.getData("text/html"))) {
      event.preventDefault();
      pasteClipboard();
      return;
    }
    const files = Array.from(event.clipboardData?.files || []).filter((f) => f.type.startsWith("image/"));
    if (files.length > 0) {
      event.preventDefault();
      addPastedImageFiles(files);
      return;
    }
    // Plain text copied from another app/site → new text box.
    const text = (event.clipboardData?.getData("text/plain") || "").trim();
    if (text) {
      event.preventDefault();
      addPastedText(text);
      return;
    }
    if (hadPendingKeyboardPaste) pasteClipboard();
  }
  windowPasteHandlerRef.current = handleWindowPaste;
  pasteClipboardRef.current = pasteClipboard;

  // In-app copy (copySelection): puts a marker plus the selection's plain
  // text on the system clipboard. Only acts on copies copySelection itself
  // triggered, so normal copying of text in inputs/elsewhere is untouched.
  function handleWindowCopy(event) {
    if (!internalCopyPendingRef.current || !clipboardTokenRef.current || !event.clipboardData) return;
    if (isTypingTarget(document.activeElement) || editingTextIdRef.current || editingTableIdRef.current) return;
    const plain = clipboardRef.current
      .filter((item) => item.type === "text")
      .map((item) => plainTextOf(ensureRichText(item)))
      .join("\n");
    event.clipboardData.setData("text/plain", plain);
    event.clipboardData.setData("text/html", `<span data-vaycona-clipboard="${clipboardTokenRef.current}">${plain.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</span>`);
    event.preventDefault();
  }

  useEffect(() => {
    const onPaste = (event) => windowPasteHandlerRef.current?.(event);
    window.addEventListener("paste", onPaste);
    window.addEventListener("copy", handleWindowCopy);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("copy", handleWindowCopy);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stable handlers below are passed to the memoized DesignNode and must
  // never change identity across renders — they read live state via the
  // ref mirrors above instead of closing over items/etc directly.

  // Stable — resolves the current selection to live Konva nodes and binds
  // them to the shared Transformer. Called both from the effect below (on
  // selection/items changes) and directly from registerNode (see there for
  // why: a brand-new node's registration can otherwise fire *after* this
  // effect for the same commit, an ordering React doesn't guarantee across
  // ref-callback-driven registration vs a parent's own effect).
  const syncTransformerNodes = useCallback(() => {
    const transformer = transformerRef.current;
    if (!transformer) return;
    const currentItems = itemsRef.current;
    const itemsByIdNow = new Map(currentItems.map((it) => [it.id, it]));
    // A group has no Konva node of its own (hierarchy.js decision 4) — its
    // selection is expanded to every descendant LEAF, which Konva's native
    // multi-node Transformer already treats as one rigid unit (proven by
    // ordinary multi-select resize/rotate). Lines among those leaves still
    // opt out (see the `usesTransformer` filter below) and are handled
    // separately in handleTransformEnd via the registry's applyMatrix hook.
    const leafIds = expandToLeafIds(currentItems, selectedIdsRef.current);
    const nodes = leafIds
      .filter((id) => {
        const it = itemsByIdNow.get(id);
        if (!it || isEffectivelyLocked(it, itemsByIdNow)) return false;
        // A text object currently being inline-edited hides its handles too
        // (TextEditOverlay is the only interaction surface while editing).
        if (id === editingTextIdRef.current) return false;
        // Same for an item in crop mode — CropOverlay's own resize handles
        // are the only interaction surface while cropping; leaving the
        // Transformer attached too would double up on resize handles and
        // (now that the rotate handle is actually visible — see App.jsx's
        // Transformer anchorStyleFunc) let it peek out above CropOverlay's
        // bounding box and rotate the whole object out from under a crop
        // gesture.
        if (id === croppingItemIdRef.current) return false;
        // Same reasoning for an item in Fade edit mode — FadeOverlay.jsx's
        // own drag handles are the only interaction surface while editing.
        if (id === fadeEditItemIdRef.current) return false;
        // Same for an item in Grab It mode — GrabItOverlay's own hover/
        // click surface is the only interaction while picking a design; the
        // Transformer would otherwise let the whole source image be resized
        // or rotated out from under an in-progress grab.
        if (id === grabItEditItemIdRef.current) return false;
        // A table in cell-edit mode hides the whole-element resize handles
        // too — TableEditChrome's own row/column resize handles are the
        // only interaction surface while editing cells (spec §10B).
        if (id === editingTableIdRef.current) return false;
        return getTransforms(it).usesTransformer !== false;
      })
      .map((id) => nodesMapRef.current.get(id))
      .filter(Boolean);
    transformer.nodes(nodes);
    transformer.getLayer()?.batchDraw();
  }, []);

  const registerNode = useCallback(
    (id, node) => {
      if (node) {
        nodesMapRef.current.set(id, node);
        // A just-added, just-auto-selected object registers itself after
        // the selection-driven effect already ran for this commit — sync
        // immediately rather than leaving the Transformer's handles bound
        // to nothing until some later, unrelated selection change.
        if (selectedIdsRef.current.includes(id)) syncTransformerNodes();
      } else {
        nodesMapRef.current.delete(id);
      }
    },
    [syncTransformerNodes]
  );

  // Click-resolution model (hierarchy.js decision 6): Ctrl/Cmd+click always
  // selects the clicked item directly; otherwise a click resolves up to
  // the outermost ancestor, or to the entered group's immediate child if
  // currently drilled into that group. `additive` (Shift or Ctrl/Cmd,
  // matching the existing multi-select convention) toggles the resolved
  // target in/out of the selection instead of replacing it.
  const handleSelect = useCallback((id, { additive, ctrlKey } = {}) => {
    const resolved = resolveClickSelection(itemsRef.current, id, {
      ctrlKey,
      enteredGroupId: enteredGroupIdRef.current,
    });
    // Selecting a different object while a table is in cell-edit mode
    // exits that mode first (clicking cells within the same table never
    // reaches this handler at all — TableEditChrome's DOM overlay
    // intercepts those clicks before they reach the underlying Konva
    // Stage — so any call here with a different id is a genuine "clicked
    // away" gesture).
    if (editingTableIdRef.current && resolved !== editingTableIdRef.current) {
      exitTableEditMode();
    }
    setSelectedIds((prev) => {
      if (additive) {
        if (prev.includes(resolved)) return prev.filter((pid) => pid !== resolved);
        return [...prev, resolved];
      }
      return [resolved];
    });
  }, []);

  // Konva still fires tap/dbltap on the finger-up that ends a phone preview
  // drag (the item never Konva-dragged, so nothing marks it as a drag). A
  // tap there would collapse a multi-selection to one item, and two quick
  // drags would read as a double-tap (entering text edit) — so drop both
  // right after a preview drag.
  const handleItemTapSelect = useCallback(
    (id, options) => {
      if (Date.now() - lastPhoneDragEndRef.current < 400) return;
      handleSelect(id, options);
    },
    [handleSelect]
  );

  // The release of a long press that opened the SelectionToolbar isn't a
  // separate tap (it could otherwise drill into a group and close it again).
  const handleObjectSelect = useCallback(
    (id, options) => {
      if (objectLongPressFiredRef.current) {
        objectLongPressFiredRef.current = false;
        return;
      }
      (isPhone ? handleItemTapSelect : handleSelect)(id, options);
    },
    [isPhone, handleItemTapSelect, handleSelect]
  );

  const handleItemContextMenu = useCallback((id, nativeEvent) => {
    // A touch long press on an object opens the SelectionToolbar instead
    // (Android also fires a contextmenu for it); its "..." still opens this.
    if (nativeEvent?.type === "contextmenu" && (objectLongPressTimerRef.current || objectLongPressFiredRef.current)) return;
    const resolved = resolveClickSelection(itemsRef.current, id, {
      ctrlKey: nativeEvent.metaKey || nativeEvent.ctrlKey,
      enteredGroupId: enteredGroupIdRef.current,
    });
    // Right-clicking inside an existing multi-selection keeps that whole
    // selection (matches setSelectedIds below); anywhere else it becomes
    // the sole new selection — the menu then anchors to whichever of
    // those ends up selected, not the raw click point.
    const nextSelectedIds = selectedIdsRef.current.includes(resolved) ? selectedIdsRef.current : [resolved];
    if (nextSelectedIds !== selectedIdsRef.current) {
      setSelectedIds(nextSelectedIds);
    }
    const expandedIds = expandToLeafIds(itemsRef.current, nextSelectedIds);
    const targetItems = itemsRef.current.filter((it) => expandedIds.includes(it.id));
    const bounds = targetItems.length ? unionBounds(targetItems.map(getItemBounds)) : null;
    const result = bounds ? contentBoundsToMenuAnchor(bounds) : { x: nativeEvent.clientX, y: nativeEvent.clientY };
    setContextMenu(result);
  }, []);

  const cancelIosOverlayThrottle = useCallback(() => {
    const state = iosOverlayThrottleRef.current;
    if (state.timer) clearTimeout(state.timer);
    state.timer = null;
    state.pending = null;
  }, []);

  const flushIosOverlay = useCallback(() => {
    const state = iosOverlayThrottleRef.current;
    if (state.timer) clearTimeout(state.timer);
    state.timer = null;
    const next = state.pending;
    state.pending = null;
    state.lastCommit = performance.now();
    if (!next) return;
    setAlignmentLines(next.lines);
    setEqualSpacing(next.equalSpacing);
    setDistanceLabels(next.distanceLabels);
  }, []);

  // Applies the overlay state immediately on desktop (unchanged behavior);
  // on phones, coalesces rapid calls down to IOS_OVERLAY_THROTTLE_MS, always
  // flushing the latest values so the guides settle correctly once the
  // finger stops moving or the drag ends.
  const commitDragOverlay = useCallback(
    (next) => {
      if (!isMobileDevice()) {
        setAlignmentLines(next.lines);
        setEqualSpacing(next.equalSpacing);
        setDistanceLabels(next.distanceLabels);
        return;
      }
      const state = iosOverlayThrottleRef.current;
      state.pending = next;
      const elapsed = performance.now() - state.lastCommit;
      if (elapsed >= IOS_OVERLAY_THROTTLE_MS) {
        flushIosOverlay();
      } else if (!state.timer) {
        state.timer = setTimeout(flushIosOverlay, IOS_OVERLAY_THROTTLE_MS - elapsed);
      }
    },
    [flushIosOverlay]
  );

  // Phone drag-crash investigation — writes a small, crash-survivable
  // snapshot (see recoveryService.js's recordSessionDiagnostic) of exactly
  // what the canvas looked like right before/during/after a drag, so that
  // if Safari's watchdog kills the tab mid-drag, the NEXT load can show the
  // user what was happening the instant it died (there's no devtools on a
  // phone to catch it live). "drag-move" is throttled — see
  // DRAG_DIAGNOSTIC_THROTTLE_MS — "drag-start"/"drag-end" always write.
  const recordDragDiagnostic = useCallback((action, extra) => {
    if (!isMobileDevice()) return;
    const sessionId = sessionIdRef.current;
    if (!sessionId) return;
    if (action === "drag-move") {
      const now = performance.now();
      if (now - dragDiagnosticLastWriteRef.current < DRAG_DIAGNOSTIC_THROTTLE_MS) return;
      dragDiagnosticLastWriteRef.current = now;
    }
    const stage = stageRef.current;
    const layer = stage?.getLayers?.()?.[0];
    const sceneCanvas = layer?.getCanvas?.();
    const canvasEl = sceneCanvas?._canvas;
    const page = activePageRef.current;
    const items = itemsRef.current;
    recordSessionDiagnostic(sessionId, {
      action,
      ...extra,
      itemCountOnPage: page ? items.filter((it) => it.pageId === page.id).length : null,
      hasDocumentBody: page ? items.some((it) => it.pageId === page.id && it.documentBody) : null,
      stageBackingPx: canvasEl ? `${canvasEl.width}x${canvasEl.height}` : null,
      scenePixelRatio: sceneCanvas?.getPixelRatio?.() ?? null,
      dpr: window.devicePixelRatio,
      innerSize: `${window.innerWidth}x${window.innerHeight}`,
      ua: (navigator.userAgent || "").slice(0, 140),
    });
  }, []);

  // Commits one move gesture (Konva drag or phone preview drag) as a single
  // undo step: every id in startPositions shifts by the same content-space
  // delta, and any group whose children moved gets its bounds recomputed.
  const commitItemMove = useCallback(
    (startPositions, deltaX, deltaY) => {
      const now = Date.now();
      const movedItems = itemsRef.current.filter((item) => startPositions.has(item.id));
      const affectedParentIds = [...new Set(movedItems.map((item) => item.parentId).filter(Boolean))];
      const next = itemsRef.current.map((item) => {
        if (!startPositions.has(item.id)) return item;
        const s = startPositions.get(item.id);
        return { ...item, x: s.x + deltaX, y: s.y + deltaY, updatedAt: now };
      });
      const movedIds = [...startPositions.keys()];
      commit(recomputeAffectedGroupBounds(next, affectedParentIds), {
        type: "move",
        label: movedIds.length > 1 ? `Move ${movedIds.length} objects` : "Move object",
        itemIds: movedIds,
      });
      return movedIds;
    },
    [commit]
  );

  const onItemDragStart = useCallback((id, node) => {
    // A drag isn't a long press, even if the finger then rests (Konva's own
    // item drag doesn't reach the Stage's pointermove that would cancel it).
    if (objectLongPressTimerRef.current) clearTimeout(objectLongPressTimerRef.current);
    objectLongPressTimerRef.current = null;
    objectLongPressStartRef.current = null;
    const items = itemsRef.current;
    // Once an object belongs to a group, it can never be dragged
    // independently of it — even a child that's individually selected via
    // double-click-into-group (selectedIds could be just that child's id)
    // still rigidly drags the WHOLE top-level group along with it. Only
    // Ungroup frees it. getAncestorChain's last entry is the topmost
    // ancestor, guaranteed to be a group if the chain has more than one
    // link (parentId only ever points at a group).
    // Otherwise: if the physically-dragged leaf is part of the current
    // logical selection (expanded through any selected group), the whole
    // expanded set moves together; otherwise just the one leaf does
    // (matches the pre-Phase-5 shape of this check exactly, just against
    // the expanded leaf set instead of the raw selectedIds).
    const idsToMove = getDragMoveIds(items, id, selectedIdsRef.current);
    const startPositions = new Map();
    idsToMove.forEach((itemId) => {
      const item = items.find((candidate) => candidate.id === itemId);
      if (item) startPositions.set(itemId, { x: item.x, y: item.y });
    });
    // Snapshot which of these ids are currently rendering unclipped (see
    // unclippedRenderIds' own comment) — the clip-membership memo freezes
    // every dragged id at whichever side of the clip boundary it's on
    // right now, for the rest of this gesture, so a mid-drag selection
    // change can never destroy/recreate the Konva node this drag is
    // actually holding onto.
    const frozenUnclippedIds = new Set(idsToMove.filter((itemId) => unclippedRenderIdsRef.current.has(itemId)));
    const pointerStartContent = node.getStage().getRelativePointerPosition();
    dragOriginsRef.current = { leaderId: id, startPositions, pointerStartContent, frozenUnclippedIds };
    setInteractionMode("dragging");
    const draggedItem = items.find((candidate) => candidate.id === id);
    recordDragDiagnostic("drag-start", { itemId: id, itemType: draggedItem?.type, movedCount: idsToMove.length });
  }, [recordDragDiagnostic]);

  const onItemDragMove = useCallback((id, node) => {
    const origin = dragOriginsRef.current;
    if (!origin || origin.leaderId !== id) return;
    const start = origin.startPositions.get(id);
    if (!start) return;
    // `node` is read from shapeRef.current by DesignNode's wrapper closure
    // AT FIRE TIME, not bound when the listener was attached — a dragend/
    // dragmove that arrives while this exact node is mid-destroy (see
    // onItemDragEnd's zombie-node comment below) can find the ref already
    // cleared. Without this guard, node.x() threw straight through every
    // line of cleanup after it (dragOriginsRef never reset, interaction
    // mode stuck on "dragging", the pending move never committed) — a real
    // state-corrupting crash, not just a missed frame.
    if (!node) return;
    const deltaX = node.x() - start.x;
    const deltaY = node.y() - start.y;

    origin.startPositions.forEach((pos, otherId) => {
      if (otherId === id) return;
      const otherNode = nodesMapRef.current.get(otherId);
      if (otherNode) otherNode.position({ x: pos.x + deltaX, y: pos.y + deltaY });
    });
    node.getLayer()?.batchDraw();
    recordDragDiagnostic("drag-move", { itemId: id });
  }, [recordDragDiagnostic]);

  const onItemDragEnd = useCallback(
    (id, node) => {
      const origin = dragOriginsRef.current;
      // Matches the identical guard already on onItemDragMove/dragBoundFunc
      // — without it, a stray dragend from a destroyed/zombie Konva node
      // (see unclippedRenderIds' comment on why a node can be destroyed
      // mid-drag) can arrive after dragOriginsRef has already moved on to
      // a different drag, finding no startPositions entry for its own id
      // and crashing on `start.x`.
      if (!origin || origin.leaderId !== id) return;
      const start = origin.startPositions.get(id);
      // `!start` OR `!node` both mean this dragend can't be trusted to
      // reflect a real end position (node.x()/node.y() below would throw
      // on a null node — this is what a real Web Inspector session on the
      // actual crash caught: a Konva node firing "dragend" while it was
      // mid-destroy/remove, with shapeRef.current already cleared by the
      // time this handler re-read it). Reset interaction state without
      // committing rather than let the throw skip every line after it —
      // an uncaught exception here left dragOriginsRef permanently set,
      // interactionMode stuck on "dragging", and the move never
      // committed, which is a far worse, harder-to-recover state than
      // just dropping this one gesture's final position.
      if (!start || !node) {
        dragOriginsRef.current = null;
        cancelIosOverlayThrottle();
        setAlignmentLines({ vertical: [], horizontal: [] });
        setEqualSpacing({ horizontal: null, vertical: null });
        setDistanceLabels([]);
        setInteractionMode("idle");
        return;
      }
      const deltaX = node.x() - start.x;
      const deltaY = node.y() - start.y;
      const movedIds = commitItemMove(origin.startPositions, deltaX, deltaY);
      dragOriginsRef.current = null;
      cancelIosOverlayThrottle();
      setAlignmentLines({ vertical: [], horizontal: [] });
      setEqualSpacing({ horizontal: null, vertical: null });
      setDistanceLabels([]);
      setInteractionMode("idle");
      recordDragDiagnostic("drag-end", { itemId: id, movedCount: movedIds.length });
    },
    [commit, cancelIosOverlayThrottle, recordDragDiagnostic, commitItemMove]
  );

  const dragBoundFunc = useCallback(function dragBoundFunc(pos) {
    const origin = dragOriginsRef.current;
    const id = this.id();
    if (!origin || origin.leaderId !== id) return pos;

    const stage = this.getStage();
    const pointerNow = stage.getRelativePointerPosition();
    if (!pointerNow) return pos;

    const items = itemsRef.current;
    const guides = guidesRef.current;
    const snapToGuides = snapToGuidesRef.current;
    const page = activePageRef.current;
    const scaleNow = scaleRef.current;

    const start = origin.startPositions.get(id);
    const deltaX = pointerNow.x - origin.pointerStartContent.x;
    const deltaY = pointerNow.y - origin.pointerStartContent.y;

    const idsToMove = [...origin.startPositions.keys()];
    const movingBoundsList = idsToMove.map((itemId) => {
      const it = items.find((candidate) => candidate.id === itemId);
      const s = origin.startPositions.get(itemId);
      return getItemBounds({ ...it, x: s.x + deltaX, y: s.y + deltaY });
    });
    const groupBounds = unionBounds(movingBoundsList);
    const leaderContentPos = { x: start.x + deltaX, y: start.y + deltaY };

    // Alt/Option temporarily disables snapping for this drag (spec §43).
    if (isAltDownRef.current) {
      cancelIosOverlayThrottle();
      setAlignmentLines({ vertical: [], horizontal: [] });
      setEqualSpacing({ horizontal: null, vertical: null });
      setDistanceLabels([]);
      return contentToScreen(leaderContentPos, STAGE_ABSOLUTE_VIEWPORT);
    }

    const excludeIds = new Set(idsToMove);
    const itemsByIdNow = new Map(items.map((it) => [it.id, it]));
    const pageItemsForSnap = items.filter((item) => item.pageId === page.id && !isEffectivelyHidden(item, itemsByIdNow));
    const relevantGuides = guides.filter((g) => g.pageId === page.id || g.pageId === null);
    const prefs = precisionPrefsRef.current;
    const candidates = collectSnapCandidates({
      page,
      items: pageItemsForSnap,
      excludeIds,
      guides: relevantGuides,
      toggles: { ...prefs, snapToGuides },
    });
    const thresholdContentPx = thresholdForScale(prefs.snapSensitivityPx, scaleNow);
    const siblingBounds = prefs.snapToEqualSpacing
      ? pageItemsForSnap.filter((it) => !excludeIds.has(it.id)).map((it) => ({ ...getItemBounds(it), id: it.id }))
      : [];
    const { dx, dy, lines, equalSpacing: equalSpacingResult } = computeSnap(groupBounds, candidates, thresholdContentPx, siblingBounds);

    if (prefs.showMeasurementLabels && !equalSpacingResult.horizontal && !equalSpacingResult.vertical) {
      const snappedBounds = { left: groupBounds.left + dx, right: groupBounds.right + dx, top: groupBounds.top + dy, bottom: groupBounds.bottom + dy };
      const labels = [];
      // Measure from whichever edge is nearer on each axis, not always from
      // the page's top-left — otherwise an object dragged toward the right
      // or bottom of the page (its left/top distance easily exceeding a
      // fixed cutoff) never gets a label at all.
      const distLeft = Math.round(snappedBounds.left);
      const distRight = Math.round(page.width - snappedBounds.right);
      const distTop = Math.round(snappedBounds.top);
      const distBottom = Math.round(page.height - snappedBounds.bottom);
      const nearestX = Math.abs(distRight) < Math.abs(distLeft) ? "right" : "left";
      const nearestY = Math.abs(distBottom) < Math.abs(distTop) ? "bottom" : "top";
      const distX = nearestX === "right" ? distRight : distLeft;
      const distY = nearestY === "bottom" ? distBottom : distTop;
      if (distX >= 0) {
        const x = nearestX === "right" ? (snappedBounds.right + page.width) / 2 : snappedBounds.left / 2;
        labels.push({ x, y: (snappedBounds.top + snappedBounds.bottom) / 2, text: String(distX) });
      }
      if (distY >= 0) {
        const y = nearestY === "bottom" ? (snappedBounds.bottom + page.height) / 2 : snappedBounds.top / 2;
        labels.push({ x: (snappedBounds.left + snappedBounds.right) / 2, y, text: String(distY) });
      }
      commitDragOverlay({ lines, equalSpacing: equalSpacingResult, distanceLabels: labels });
    } else {
      commitDragOverlay({ lines, equalSpacing: equalSpacingResult, distanceLabels: [] });
    }

    return contentToScreen({ x: leaderContentPos.x + dx, y: leaderContentPos.y + dy }, STAGE_ABSOLUTE_VIEWPORT);
  }, [commitDragOverlay, cancelIosOverlayThrottle]);

  function handleCanvasContextMenu(event) {
    event.evt.preventDefault();
    setContextMenu({ x: event.evt.clientX, y: event.evt.clientY });
  }

  function handleContextMenuAction(action) {
    switch (action) {
      case "copy":
        copySelection();
        break;
      case "paste":
        pasteFromSystemClipboard();
        break;
      case "duplicate":
        duplicateSelection();
        break;
      case "delete":
        removeSelection();
        break;
      case "bring-to-front":
        reorderSelection("front");
        break;
      case "bring-forward":
        reorderSelection("forward");
        break;
      case "send-backward":
        reorderSelection("backward");
        break;
      case "send-to-back":
        reorderSelection("back");
        break;
      case "toggle-lock":
        toggleLockSelection();
        break;
      case "remove-background":
        if (selectedItems.length === 1) removeImageBackground(selectedItems[0].id);
        break;
      case "crop":
        if (selectedItems.length === 1) enterCropMode(selectedItems[0].id);
        break;
      default:
        break;
    }
  }

  function selectAll() {
    setSelectedIds(pageItems.map((item) => item.id));
  }

  // Arrow keys during crop mode nudge the crop (the visible image) instead
  // of the object's own position (spec §53); Delete/Backspace never
  // deletes the object while cropping (spec §53 note). For a frame, this
  // is still the focal point (pan); for a standalone image (rect model),
  // this pans the crop rect's position — same size, shifted within the
  // source image's bounds — keeping the box in sync via cropToBox so it
  // moves in lockstep, exactly like a handle drag would.
  function nudgeCropFocalPoint(dirX, dirY, size = "standard") {
    const item = itemsRef.current.find((it) => it.id === croppingItemIdRef.current);
    if (!item) return;
    const step = (size === "large" ? 10 : size === "fine" ? 0.1 : 1) * 0.01;
    if (item.type === "frame") {
      const crop = normalizeFocalCrop(item.crop);
      updateItem(
        item.id,
        {
          crop: {
            ...crop,
            focalX: Math.max(0, Math.min(1, crop.focalX - dirX * step)),
            focalY: Math.max(0, Math.min(1, crop.focalY - dirY * step)),
          },
        },
        true,
        { type: "crop", label: "Adjust focal point", itemIds: [item.id] }
      );
      return;
    }
    const crop = normalizeCrop(item.crop);
    const nextCrop = {
      ...crop,
      x: Math.max(0, Math.min(1 - crop.width, crop.x + dirX * step)),
      y: Math.max(0, Math.min(1 - crop.height, crop.y + dirY * step)),
    };
    const snapshot = cropEntrySnapshotRef.current;
    const imageDisplayRect =
      snapshot && snapshot.itemId === item.id
        ? snapshot.imageDisplayRect
        : deriveImageDisplayRect({ x: item.x, y: item.y, width: item.width, height: item.height }, crop);
    const box = cropToBox(nextCrop, imageDisplayRect);
    updateItem(item.id, { crop: nextCrop, x: box.x, y: box.y }, true, { type: "crop", label: "Adjust crop position", itemIds: [item.id] });
  }

  // Arrow keys during image-fill edit mode nudge the fill's focal point
  // instead of the object's own position — same reasoning/shape as
  // nudgeCropFocalPoint above.
  function nudgeImageFillPosition(dirX, dirY, size = "standard") {
    const item = itemsRef.current.find((it) => it.id === imageFillEditItemIdRef.current);
    if (!item) return;
    const fillImage = normalizeImageFill(item.fillImage);
    const step = (size === "large" ? 10 : size === "fine" ? 0.1 : 1) * 0.01;
    updateItem(
      item.id,
      {
        fillImage: {
          ...fillImage,
          offsetX: Math.max(0, Math.min(1, fillImage.offsetX - dirX * step)),
          offsetY: Math.max(0, Math.min(1, fillImage.offsetY - dirY * step)),
        },
      },
      true,
      { type: "image-fill", label: "Adjust image fill position", itemIds: [item.id] }
    );
  }

  useKeyboardShortcuts({
    onUndo: undo,
    onRedo: redo,
    onSaveNow: saveNow,
    onCopy: copySelection,
    onPaste: schedulePasteFallback,
    onCut: cutSelection,
    onDuplicate: duplicateSelection,
    onDelete: () => {
      if (croppingItemId || imageFillEditItemId || fadeEditItemId || grabItEditItemId) return;
      removeSelection();
    },
    onSelectAll: selectAll,
    onDeselect: () => {
      setSelectedIds([]);
      setContextMenu(null);
    },
    onGroup: groupSelection,
    onUngroup: ungroupSelection,
    onNudge: croppingItemId
      ? nudgeCropFocalPoint
      : imageFillEditItemId
        ? nudgeImageFillPosition
        : fadeEditItemId || grabItEditItemId
          ? () => {} // arrow keys don't nudge the object while positioning fade handles / picking a Grab It region
          : editingTableId
            ? (dirX, dirY, size) => moveTableCellSelection(dirY, dirX, { additive: size === "large" })
            : nudgeSelection,
    onExitTextEdit: exitTextEdit,
    onBringForward: () => reorderSelection("forward"),
    onSendBackward: () => reorderSelection("backward"),
    onBringToFront: () => reorderSelection("front"),
    onSendToBack: () => reorderSelection("back"),
    onExitGroupEntry: () => {
      if (!enteredGroupId) return false;
      const currentGroup = items.find((it) => it.id === enteredGroupId);
      setEnteredGroupId(currentGroup?.parentId ?? null);
      return true;
    },
    onExitTableEditMode: () => {
      if (!editingTableIdRef.current) return false;
      exitTableEditMode();
      return true;
    },
    onCancelCrop: () => cancelFadeMode() || cancelImageFillEditMode() || cancelCropMode() || exitGrabItMode(),
    onToggleRulers: () => setPrecisionPrefs((prev) => ({ ...prev, showRulers: !prev.showRulers })),
    onToggleGuidesVisible: () => setPrecisionPrefs((prev) => ({ ...prev, showGuides: !prev.showGuides })),
    onDeleteSelectedGuide: deleteSelectedGuide,
    onPrint: handlePrint,
  });

  // Enter begins inline editing when exactly one (unlocked) text object is
  // selected and nothing is being edited yet — kept as its own effect
  // (mirrors the existing zoom-shortcut effect below) since it's a
  // one-off key, not part of the generic shortcut set.
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key !== "Enter" || isTypingTarget(document.activeElement)) return;
      // Crop mode: Enter applies (same as clicking Done/clicking outside),
      // checked first since croppingItemIdRef takes priority over any
      // simultaneous selection state.
      if (croppingItemIdRef.current) {
        event.preventDefault();
        applyCropModeAndCommit();
        return;
      }
      // Fade edit mode: same "Enter applies" convention as crop mode.
      if (fadeEditItemIdRef.current) {
        event.preventDefault();
        applyFadeModeAndCommit();
        return;
      }
      if (editingTextIdRef.current) return;
      // Table cell-edit mode: Enter starts editing whichever cell the
      // selection currently ends on (spec §41 "Enter → edit").
      if (editingTableIdRef.current) {
        const sel = tableCellSelectionRef.current;
        if (sel) {
          event.preventDefault();
          beginEditingTableCell(sel.endRow, sel.endCol);
        }
        return;
      }
      const onlySelected = selectedIdsRef.current;
      if (onlySelected.length !== 1) return;
      const item = itemsRef.current.find((it) => it.id === onlySelected[0]);
      if (item?.type === "text" && !item.locked) {
        event.preventDefault();
        enterTextEdit(item.id);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.code === "Space" && !isTypingTarget(document.activeElement)) {
        event.preventDefault();
        setIsSpaceDown(true);
      }
      if (event.key === "Shift") setIsShiftDown(true);
      if (event.key === "Alt") setIsAltDown(true);
    }
    function handleKeyUp(event) {
      if (event.code === "Space") setIsSpaceDown(false);
      if (event.key === "Shift") setIsShiftDown(false);
      if (event.key === "Alt") setIsAltDown(false);
    }
    function handleBlur() {
      // Prevents a modifier from getting "stuck" true if the window loses
      // focus (e.g. an OS shortcut) while the key is physically held.
      setIsSpaceDown(false);
      setIsShiftDown(false);
      setIsAltDown(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  // Zoom keyboard shortcuts (Ctrl/Cmd +/-/0). preventDefault stops the
  // browser's own page-zoom from firing on the same combo.
  useEffect(() => {
    function handleKeyDown(event) {
      if (isTypingTarget(document.activeElement)) return;
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key === "=" || event.key === "+") {
        event.preventDefault();
        workspaceRef.current?.zoomIn();
      } else if (event.key === "-") {
        event.preventDefault();
        workspaceRef.current?.zoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        setHasManualZoomOrPan(false);
        workspaceRef.current?.fitToScreen({ force: true });
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    syncTransformerNodes();
  }, [selectedIds, items, editingTextId, croppingItemId, fadeEditItemId, grabItEditItemId, editingTableId, syncTransformerNodes]);

  function handleTransformStart() {
    // Phone: a finger landing on a handle while another finger is already
    // down is the start of a pinch, not a resize. Konva starts the
    // transform from inside its own touchstart handling, so stop it right
    // after that handler returns.
    if (isPhone && phoneTouchCountRef.current >= 2) {
      queueMicrotask(() => {
        if (transformerRef.current?.isTransforming?.()) transformerRef.current.stopTransform();
      });
    }
    const anchor = transformerRef.current?.getActiveAnchor();
    setInteractionMode(anchor === "rotater" ? "rotating" : "resizing");
    // Capture each currently-selected GROUP's bounds before the gesture —
    // handleTransformEnd uses this to compute an old-box -> new-box delta
    // for any line/arrow descendants, which opt out of this Transformer
    // (see syncTransformerNodes) and so don't move on their own.
    const groupsInSelection = selectedIdsRef.current
      .map((id) => itemsRef.current.find((it) => it.id === id))
      .filter((it) => it?.type === "group");
    groupTransformStartRef.current = groupsInSelection.map((g) => ({
      groupId: g.id,
      box: { x: g.x, y: g.y, width: g.width, height: g.height },
      lineIds: expandToLeafIds(itemsRef.current, [g.id]).filter(
        (id) => itemsRef.current.find((it) => it.id === id)?.type === "line"
      ),
    }));
  }

  function handleTransform() {
    if (transformerRef.current?.getActiveAnchor() !== "rotater") return;
    const nodes = transformerRef.current.nodes();
    if (nodes.length > 0) setRotationAngle(nodes[0].rotation());
  }

  function handleTransformEnd() {
    const transformer = transformerRef.current;
    const nodes = transformer.nodes();
    const now = Date.now();
    const updates = new Map();
    nodes.forEach((node) => {
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      const update = {
        x: node.x(),
        y: node.y(),
        rotation: node.rotation(),
        width: Math.max(20, node.width() * scaleX),
        height: Math.max(20, node.height() * scaleY),
        updatedAt: now,
      };
      const sourceItem = items.find((it) => it.id === node.id());
      if (sourceItem?.type === "text") {
        // Resizing a text box's own handles NEVER changes font size —
        // dragging it bigger/smaller only ever changes the box; the
        // font-size toolbar control is the only thing that changes letter
        // size (explicit spec). Width/height follow the drag exactly in
        // any direction; a flexible box additionally re-fits its height to
        // the rewrapped content at that new width (same measureAutoHeight
        // a live-typing edit already uses) so it never clips or leaves
        // dead space — a "fixed" box just keeps the manually dragged
        // width/height as-is.
        // Exception: Heading/Subheading boxes (stretchText) stretch the
        // glyphs instead — the drag's own scaleX/scaleY fold into the
        // item's textScaleX/textScaleY (font size, wrapping and the
        // unstretched layout box stay as they were), so side handles make
        // letters wider/skinnier or taller/shorter and corners do both
        // independently (Shift = Transformer keepRatio, proportional).
        if (sourceItem.stretchText && !sourceItem.curve) {
          const { sx, sy } = textStretch(sourceItem);
          const naturalWidth = Math.max(1, sourceItem.width / sx);
          const naturalHeight = Math.max(1, sourceItem.height / sy);
          update.textScaleX = clampTextScale(update.width / naturalWidth);
          update.textScaleY = clampTextScale(update.height / naturalHeight);
          update.width = naturalWidth * update.textScaleX;
          if (textIsFlexibleBox(sourceItem)) {
            update.height = measureAutoHeight({ ...sourceItem, ...update }, ensureRichText(sourceItem));
          } else {
            update.height = naturalHeight * update.textScaleY;
          }
        } else if (textIsFlexibleBox(sourceItem)) {
          update.height = measureAutoHeight({ ...sourceItem, width: update.width }, ensureRichText(sourceItem));
        }
      } else if (sourceItem?.type === "table") {
        // Redistributes column widths/row heights proportionally instead of
        // leaving a Konva scale baked in — keeps text crisp (never a
        // raster/CSS stretch) while still landing on the new box size
        // (spec §10A: "preserve its layout intelligently").
        const resized = resizeTableToFit(sourceItem, update.width, update.height);
        update.columnWidths = resized.columnWidths;
        update.rowHeights = resized.rowHeights;
      }
      updates.set(node.id(), update);
    });

    let next = items.map((item) => (updates.has(item.id) ? { ...item, ...updates.get(item.id) } : item));

    // Carry line/arrow descendants of any transformed group along via a
    // computed old-box -> new-box delta (translate + uniform scale) —
    // see objectRegistry.js's `line.applyMatrix` and the documented
    // large-angle-rotation limitation in the Phase 5 plan.
    const affectedParentIds = new Set();
    groupTransformStartRef.current.forEach(({ groupId, box: oldBox, lineIds }) => {
      const nonLineLeafIds = expandToLeafIds(next, [groupId]).filter((id) => !lineIds.includes(id));
      const nonLineBounds = nonLineLeafIds
        .map((id) => next.find((it) => it.id === id))
        .filter(Boolean)
        .map(getItemBounds);
      const unioned = nonLineBounds.length ? unionBounds(nonLineBounds) : null;
      const newBox = unioned ? { x: unioned.left, y: unioned.top, width: unioned.width, height: unioned.height } : oldBox;
      next = applyGroupDeltaToLines(next, lineIds, oldBox, newBox);
      affectedParentIds.add(groupId);
    });
    groupTransformStartRef.current = [];

    next = recomputeAffectedGroupBounds(next, [...affectedParentIds]);

    // Lock Spacing: a resize (not a rotate — re-flowing positions mid-spin
    // would fight the rotation) of a group with lockSpacing set re-snaps
    // its direct children to the locked gap, on top of whatever position
    // the generic proportional resize above already gave them. Children
    // keep their own resized dimensions; only their position is corrected.
    if (interactionMode !== "rotating") {
      affectedParentIds.forEach((groupId) => {
        const group = next.find((it) => it.id === groupId);
        if (group?.type !== "group" || !group.lockSpacing) return;
        const children = next.filter((it) => it.parentId === groupId);
        if (children.length < 2) return;
        const distributed = distributeItemsWithGap(children, group.lockSpacing.axis, group.lockSpacing.gap);
        const positioned = new Map(distributed.map((d) => [d.id, d]));
        next = next.map((it) =>
          positioned.has(it.id) ? { ...it, x: positioned.get(it.id).x, y: positioned.get(it.id).y } : it
        );
      });
      next = recomputeAffectedGroupBounds(next, [...affectedParentIds]);
    }

    const transformedIds = [...updates.keys()];
    const isRotate = interactionMode === "rotating";
    commit(next, {
      type: isRotate ? "rotate" : "resize",
      label: isRotate
        ? transformedIds.length > 1
          ? `Rotate ${transformedIds.length} objects`
          : "Rotate object"
        : transformedIds.length > 1
          ? `Resize ${transformedIds.length} objects`
          : "Resize object",
      itemIds: transformedIds,
    });
    setInteractionMode("idle");
  }

  // --- Page management ---

  // Changing pages clears the old page's selection, exits inline text
  // editing safely (flushing any pending typing transaction first), backs
  // out of any entered group, and closes incompatible menus — per Phase 5
  // section 28. Zoom/pan (`scale`/scroll position) is left untouched here:
  // this app uses one project-wide viewport, not a per-page one (Phase 1
  // behavior, unchanged).
  function activatePage(id) {
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    // A running page preview is scoped to the page it started on — switch
    // pages out from under it and it'd not only look wrong, it would keep
    // the NEW page's canvas locked/uneditable until the old timer runs out
    // (see the Timeline/AnimationPanel onClose fix above for the same
    // failure mode).
    if (isPreviewPlaying) stopPagePreview();
    setActivePageId(id);
    setSelectedIds([]);
    setEnteredGroupId(null);
    setContextMenu(null);
    setHasManualZoomOrPan(false);
  }

  // Client Personalization: each element's customer-field settings live on
  // the element (item.personalizationFields), so they save/undo like any
  // other property.
  function updatePersonalizationFields(itemId, fields) {
    updateItem(itemId, { personalizationFields: fields.length ? fields : undefined }, true, {
      type: "edit-property",
      label: "Edit customer field",
      itemIds: [itemId],
    });
  }

  function selectPersonalizationItem(itemId) {
    const item = itemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    if (item.pageId !== activePageId) activatePage(item.pageId);
    setSelectedIds([itemId]);
  }

  function addPage(pageId = activePageId, direction = "after") {
    const source = pages.find((page) => page.id === pageId) || activePage;
    const newPage = {
      id: crypto.randomUUID(),
      name: `Page ${pages.length + 1}`,
      width: source.width,
      height: source.height,
      background: "#ffffff",
      ...defaultPagePrecision(),
    };
    const index = pages.findIndex((page) => page.id === pageId);
    const insertAt = direction === "before" ? index : index + 1;
    // Standard Document: a new page is a fresh page to write on — its own
    // body text box (same margins/font/spacing as the page it was added
    // from) plus the document's header/footer, if those are on.
    const sourceBody = items.find((it) => it.pageId === source.id && isDocumentBodyText(it)) || items.find(isDocumentBodyText);
    if (sourceBody) {
      const now = Date.now();
      const newBody = { ...sourceBody, id: crypto.randomUUID(), pageId: newPage.id, parentId: null, text: "", richText: undefined, createdAt: now, updatedAt: now };
      const bands = ["header", "footer"]
        .map((kind) => items.find((it) => it.documentBand === kind && it.pageId === source.id) || items.find((it) => it.documentBand === kind))
        .filter(Boolean)
        .map((band) => makeDocumentBand(band.documentBand, newPage, sourceBody, band));
      const nextPages = renumberAutoPageNames([...pages.slice(0, insertAt), newPage, ...pages.slice(insertAt)]);
      const added = [newBody, ...bands];
      commitBoth([...items, ...added], nextPages, {
        type: "add-page",
        label: "Add page",
        pageIds: [newPage.id],
        itemIds: added.map((it) => it.id),
      });
      activatePage(newPage.id);
      enterTextEdit(newBody.id);
      return;
    }
    commitPages((prev) => renumberAutoPageNames([...prev.slice(0, insertAt), newPage, ...prev.slice(insertAt)]), {
      type: "add-page",
      label: "Add page",
      pageIds: [newPage.id],
    });
    activatePage(newPage.id);
  }

  // Duplicates the page's full item hierarchy with every id remapped —
  // groups/children get fresh ids and their parent/child references are
  // remapped together, never reusing an id from the original page.
  function duplicatePage(id) {
    const source = pages.find((page) => page.id === id);
    if (!source) return;
    const newPageId = crypto.randomUUID();
    // A copy of a card panel is an ordinary page — the card keeps exactly
    // one page per panel.
    const newPage = { ...source, id: newPageId, name: `${source.name || "Page"} copy`, printLayout: undefined };
    const index = pages.findIndex((page) => page.id === id);
    const nextPages = renumberAutoPageNames([...pages.slice(0, index + 1), newPage, ...pages.slice(index + 1)]);

    const sourceItems = items.filter((it) => it.pageId === id);
    const idMap = new Map();
    sourceItems.forEach((it) => idMap.set(it.id, crypto.randomUUID()));
    const now = Date.now();
    const clonedItems = sourceItems.map((it) => ({
      ...it,
      id: idMap.get(it.id),
      pageId: newPageId,
      parentId: idMap.has(it.parentId) ? idMap.get(it.parentId) : null,
      createdAt: now,
      updatedAt: now,
    }));

    commitBoth([...items, ...clonedItems], nextPages, {
      type: "duplicate-page",
      label: "Duplicate page",
      pageIds: [newPageId],
      itemIds: clonedItems.map((it) => it.id),
    });
    activatePage(newPageId);
  }

  function deletePage(id) {
    if (pages.length <= 1) return;
    const index = pages.findIndex((page) => page.id === id);
    const nextPages = renumberAutoPageNames(pages.filter((page) => page.id !== id));
    // Deleting a page also removes its own objects (including any of its
    // groups) — one combined undo step, no orphaned hierarchy references
    // left behind since every item on that page is gone together.
    const nextItems = items.filter((item) => item.pageId !== id);
    commitBoth(nextItems, nextPages, {
      type: "delete-page",
      label: "Delete page",
      pageIds: [id],
      itemIds: items.filter((item) => item.pageId === id).map((item) => item.id),
    });
    if (activePageId === id) {
      activatePage((nextPages[Math.max(0, index - 1)] || nextPages[0]).id);
    }
  }

  function renamePage(id, name) {
    commitPages((prev) => prev.map((page) => (page.id === id ? { ...page, name } : page)), {
      type: "rename-page",
      label: "Rename page",
      pageIds: [id],
    });
  }

  const reorderPageMeta = (id) => ({ type: "reorder-page", label: "Reorder page", pageIds: [id] });

  function movePageUp(id) {
    commitPages((prev) => {
      const index = prev.findIndex((page) => page.id === id);
      if (index <= 0) return prev;
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return renumberAutoPageNames(next);
    }, reorderPageMeta(id));
  }

  function movePageDown(id) {
    commitPages((prev) => {
      const index = prev.findIndex((page) => page.id === id);
      if (index === -1 || index >= prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return renumberAutoPageNames(next);
    }, reorderPageMeta(id));
  }

  function movePageToStart(id) {
    commitPages((prev) => {
      const page = prev.find((p) => p.id === id);
      if (!page) return prev;
      return renumberAutoPageNames([page, ...prev.filter((p) => p.id !== id)]);
    }, reorderPageMeta(id));
  }

  function movePageToEnd(id) {
    commitPages((prev) => {
      const page = prev.find((p) => p.id === id);
      if (!page) return prev;
      return renumberAutoPageNames([...prev.filter((p) => p.id !== id), page]);
    }, reorderPageMeta(id));
  }

  function goToPrevPage() {
    const index = pages.findIndex((page) => page.id === activePageId);
    if (index > 0) activatePage(pages[index - 1].id);
  }

  function goToNextPage() {
    const index = pages.findIndex((page) => page.id === activePageId);
    if (index < pages.length - 1) activatePage(pages[index + 1].id);
  }

  // Print Settings changes are ordinary undoable page edits. A paper-size
  // change also re-fits every panel's content, so pages+items commit
  // together as one step.
  function updateCardSettings(patch) {
    const card = getCardProject(pagesRef.current);
    if (!card) return;
    const { paperSize, ...rest } = patch;
    if (paperSize && paperSize !== card.paperSize) {
      const adapted = adaptCardToPaper(pagesRef.current, itemsRef.current, paperSize);
      commitBoth(adapted.items, withCardSettings(adapted.pages, rest), {
        type: "card-paper-size",
        label: "Change paper size",
        pageIds: Object.values(card.panels).map((p) => p.id),
      });
      return;
    }
    commitPages((prev) => withCardSettings(prev, rest), { type: "card-print-settings", label: "Change print settings" });
  }

  // Label-sheet actions. Each is one undoable step over pages + items (see
  // print/labelProject.js); the ones that throw away designs ask first,
  // the same way other destructive actions here do.
  function flashStatus(message) {
    setStatus(message);
    window.setTimeout(() => setStatus(""), 2500);
  }

  function labelHasDesign(page) {
    return itemsRef.current.some((it) => it.pageId === page.id) || (page.background && page.background.toLowerCase() !== "#ffffff");
  }

  function setLabelMode(mode) {
    const sheet = getLabelSheetProject(pagesRef.current);
    if (!sheet || sheet.mode === mode) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    const t = LABEL_STRINGS[language];
    if (mode === "individual") {
      const next = makeLabelsIndividual(pagesRef.current, itemsRef.current);
      commitBoth(next.items, next.pages, { type: "label-mode", label: "Edit labels individually" });
      activatePage(sheet.designPage.id);
      flashStatus(t.status.individual);
      return;
    }
    const sourceId = sheet.pageIds.has(activePageId) ? activePageId : sheet.labelPages.get(0)?.id;
    const source = pagesRef.current.find((p) => p.id === sourceId);
    const others = pagesRef.current.filter((p) => sheet.pageIds.has(p.id) && p.id !== sourceId);
    if (others.some(labelHasDesign) && !window.confirm(t.confirm.makeSame((source?.printLayout.labelIndex ?? 0) + 1))) return;
    const next = makeLabelsSame(pagesRef.current, itemsRef.current, sourceId);
    commitBoth(next.items, next.pages, { type: "label-mode", label: "Same design on all labels" });
    activatePage(sourceId);
    flashStatus(t.status.same);
  }

  function fillAllLabelsFromActive() {
    const sheet = getLabelSheetProject(pagesRef.current);
    if (!sheet || sheet.mode !== "individual" || !sheet.pageIds.has(activePageId)) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    const t = LABEL_STRINGS[language];
    const source = pagesRef.current.find((p) => p.id === activePageId);
    const others = pagesRef.current.filter((p) => sheet.pageIds.has(p.id) && p.id !== activePageId);
    if (others.some(labelHasDesign) && !window.confirm(t.confirm.fillAll(source.printLayout.labelIndex + 1))) return;
    const next = fillAllLabels(pagesRef.current, itemsRef.current, activePageId);
    commitBoth(next.items, next.pages, { type: "label-fill-all", label: "Fill all labels" });
    flashStatus(t.status.filled(sheet.count));
  }

  function clearAllLabelsAction() {
    const sheet = getLabelSheetProject(pagesRef.current);
    if (!sheet) return;
    if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
    const t = LABEL_STRINGS[language];
    const labelPagesNow = pagesRef.current.filter((p) => sheet.pageIds.has(p.id));
    if (labelPagesNow.some(labelHasDesign) && !window.confirm(t.confirm.clearAll)) return;
    const next = clearAllLabels(pagesRef.current, itemsRef.current);
    setSelectedIds([]);
    commitBoth(next.items, next.pages, { type: "label-clear-all", label: "Clear all labels" });
    flashStatus(t.status.cleared);
  }

  function selectLabel(index) {
    const page = labelSheet?.pageForSlot(index);
    if (page && page.id !== activePageId) activatePage(page.id);
  }

  function addLabel(index) {
    const { pages: nextPages, page } = addLabelPage(pagesRef.current, index, { extraPageFields: defaultPagePrecision() });
    if (!page) return;
    commitPages(nextPages, { type: "add-page", label: "Add label", pageIds: [page.id] });
    activatePage(page.id);
  }

  function updateLabelSettings(patch) {
    commitPages((prev) => withLabelSettings(prev, patch), { type: "label-print-settings", label: "Change label settings" });
  }

  function resizeActivePage(width, height) {
    commitPages((prev) => prev.map((page) => (page.id === activePageId ? { ...page, width, height } : page)), {
      type: "resize-page",
      label: "Resize page",
      pageIds: [activePageId],
    });
    setHasManualZoomOrPan(false);
  }

  function updatePageBackground(pageId, color) {
    commitPages((prev) => prev.map((page) => (page.id === pageId ? { ...page, background: color } : page)), {
      type: "change-background",
      label: "Change background",
      pageIds: [pageId],
    });
  }

  // Page border — additive field like background/precision before it (see
  // migratePageBackgrounds/migratePagePrecision above): old saved pages
  // simply have no `border` key, which every reader below treats as
  // disabled (`page.border?.enabled` is falsy), so no migration step is
  // needed to keep them loading correctly.
  function updatePageBorder(pageId, patch) {
    commitPages(
      (prev) => prev.map((page) => (page.id === pageId ? { ...page, border: { ...page.border, ...patch } } : page)),
      { type: "change-page-border", label: "Change page border", pageIds: [pageId] }
    );
  }

  // Phase 10 — one generic updater for every per-page precision field
  // (grid/margins/safeArea/bleed/layoutGrid/baselineGrid — spec §29/§68).
  // Routed through the EXISTING commitPages (already undoable, already
  // autosaved/recovered/versioned via the pages array) rather than any new
  // persistence plumbing.
  function updateActivePagePrecision(field, changes, label) {
    commitPages(
      (prev) => prev.map((page) => (page.id === activePageId ? { ...page, [field]: { ...page[field], ...changes } } : page)),
      { type: `precision-${field}`, label: label || "Update layout settings", pageIds: [activePageId] }
    );
  }

  function toggleActivePagePrecisionVisible(field) {
    updateActivePagePrecision(field, { visible: !activePage[field].visible }, "Toggle layout overlay");
  }

  function resetPrecisionView() {
    setPrecisionPrefs((prev) => ({ ...prev, showRulers: true, showGuides: true, showSmartGuides: true }));
    commitPages(
      (prev) =>
        prev.map((page) =>
          page.id === activePageId
            ? {
                ...page,
                grid: { ...page.grid, visible: false },
                margins: { ...page.margins, visible: false },
                safeArea: { ...page.safeArea, visible: false },
                bleed: { ...page.bleed, visible: false },
                layoutGrid: { ...page.layoutGrid, visible: false },
                baselineGrid: { ...page.baselineGrid, visible: false },
              }
            : page
        ),
      { type: "precision-reset", label: "Reset precision view", pageIds: [activePageId] }
    );
  }

  // Moves an object (or a whole group's subtree) to another page —
  // preserves relative position, clamping the moved root into the
  // destination page's bounds when it would otherwise fall outside them.
  // A child moved out from its group is detached from that group first
  // (can't leave a group split across two pages); moving a group moves
  // its entire subtree together, hierarchy intact.
  function moveItemToPage(itemId, targetPageId) {
    const item = items.find((it) => it.id === itemId);
    const targetPage = pages.find((p) => p.id === targetPageId);
    if (!item || !targetPage || item.pageId === targetPageId) return;
    const idsToMove = new Set(item.type === "group" ? [itemId, ...getDescendantIds(items, itemId)] : [itemId]);
    const now = Date.now();
    const affectedParentIds = item.parentId ? [item.parentId] : [];

    const clampedX = Math.min(Math.max(item.x, 0), Math.max(0, targetPage.width - item.width));
    const clampedY = Math.min(Math.max(item.y, 0), Math.max(0, targetPage.height - item.height));
    const dx = clampedX - item.x;
    const dy = clampedY - item.y;

    let next = items.map((it) => {
      if (!idsToMove.has(it.id)) return it;
      return {
        ...it,
        pageId: targetPageId,
        parentId: it.id === itemId ? null : it.parentId,
        x: it.x + dx,
        y: it.y + dy,
        updatedAt: now,
      };
    });
    next = recomputeAffectedGroupBounds(next, affectedParentIds);
    commit(next, {
      type: "move-to-page",
      label: "Move object to page",
      itemIds: [...idsToMove],
      pageIds: [item.pageId, targetPageId],
    });
    setSelectedIds((prev) => prev.filter((id) => !idsToMove.has(id)));
  }

  // iOS Safari draws nothing into canvases over ~16.7M px, and Konva's
  // default backing-store ratio (devicePixelRatio, 3 on iPhone) puts this
  // Stage far over that — see canvasPixelBudget.js. A no-op everywhere the
  // default ratio already fits (all desktop browsers), and it never touches
  // Stage scale/x/y or any item's stored coordinates.
  const pasteboardPxW = (activePage?.width ?? 0) * RENDER_SCALE_CAP + PASTEBOARD_MARGIN_PX * RENDER_SCALE_CAP * 2;
  const pasteboardPxH = (activePage?.height ?? 0) * RENDER_SCALE_CAP + PASTEBOARD_MARGIN_PX * RENDER_SCALE_CAP * 2;
  const [appliedPixelRatio, setAppliedPixelRatio] = useState(null);
  //
  // Runs after every render rather than on [page, size] changes: the Stage
  // isn't mounted at all while the home screen is showing (see the
  // `showHomePage` gate), so a deps-keyed effect ran once with no Stage and
  // — when "Continue" resumed the same page id/size — never ran again,
  // leaving the canvas at the unbudgeted ~55M px (blank on iPhone until a
  // second page changed activePageId). Applying is idempotent and only
  // touches a layer whose ratio differs, and setState bails on equal values.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    setAppliedPixelRatio(applyCanvasPixelBudget(stage, { dragging: interactionMode === "dragging" }));
  });

  // Phone/tablet touch: the workspace scroller allows native one-finger
  // panning (touch-pan-x/y), and the browser commits to a scroll the moment a
  // finger starts moving — it then fires pointercancel at Konva, so dragging
  // an element (or a selection handle) just scrolled the page sideways and
  // the element never moved. touch-action can't be set per Konva node, so
  // instead cancel the native gesture at touchstart (non-passive listener)
  // when — and only when — the finger lands on something draggable, or (phone
  // only) inside the current selection's box (so a drag that starts on a transparent part
  // of a selected element still moves it), or while the brush/eraser is
  // drawing. On phone, once a touch is claimed its touchmoves are cancelled
  // too, as is any touchmove while an element drag is in progress — so the
  // workspace can never scroll underneath a move. Tablet/desktop keep the
  // original touchstart-only behavior. A finger on empty canvas is
  // left alone, so scrolling and the two-finger pinch/pan keep working.
  // Listeners live on `document` (capture) and resolve the Stage at event
  // time, so they can't go stale if the Stage remounts (layout switch,
  // recovery gate, page change) without these deps changing.
  const isBrushSectionActive = activeSidebarSection === "brush";
  const isBrushSectionActiveRef = useRef(isBrushSectionActive);
  isBrushSectionActiveRef.current = isBrushSectionActive;
  const isPhoneRef = useRef(isPhone);
  isPhoneRef.current = isPhone;
  // Phone preview drag (see the effect below) reads these through a ref so
  // its document listeners never go stale.
  const phoneDragFnsRef = useRef({});
  phoneDragFnsRef.current = { commitItemMove, handleSelect, setPhoneDragging };
  useEffect(() => {
    let claimedTouch = false;
    // Phone "preview drag": items aren't Konva-draggable on phone (see the
    // DesignNode isSpaceDown prop). Instead, once a finger on an item moves
    // past a small threshold, the moving nodes are snapshotted at screen
    // resolution into a fixed DOM layer that follows the finger via a GPU
    // transform, the real nodes are hidden, and nothing on the canvas
    // redraws until release — then the move commits as one undo step. This
    // keeps a drag to two canvas redraws total (start + drop) instead of
    // one per frame, which is what exhausted iOS Safari's canvas memory.
    let phoneDrag = null;
    const PHONE_DRAG_THRESHOLD = 6;

    // The design item a Konva hit belongs to, if it can be moved by touch.
    function movableItemIdForNode(node, stage) {
      const items = itemsRef.current;
      while (node && node !== stage) {
        if (node.getClassName?.() === "Transformer") return null;
        const id = node.id?.();
        if (id && nodesMapRef.current.get(id) === node) {
          const itemsById = new Map(items.map((it) => [it.id, it]));
          const item = itemsById.get(id);
          if (!item || item.documentBody || isEffectivelyLocked(item, itemsById)) return null;
          return id;
        }
        node = node.getParent();
      }
      return null;
    }
    function phoneDragBlocked() {
      return (
        isBrushSectionActiveRef.current ||
        !!editingTextIdRef.current ||
        !!croppingItemIdRef.current ||
        !!fadeEditItemIdRef.current ||
        !!grabItEditItemIdRef.current ||
        !!imageFillEditItemIdRef.current
      );
    }
    function beginPhoneDrag() {
      const stage = stageRef.current;
      const drag = phoneDrag;
      if (!stage || !drag) return false;
      const items = itemsRef.current;
      const ids = getDragMoveIds(items, drag.id, selectedIdsRef.current);
      const startPositions = new Map();
      const nodes = [];
      ids.forEach((itemId) => {
        const item = items.find((candidate) => candidate.id === itemId);
        const node = nodesMapRef.current.get(itemId);
        if (!item || !node) return;
        startPositions.set(itemId, { x: item.x, y: item.y });
        nodes.push(node);
      });
      if (nodes.length === 0) return false;
      const containerRect = stage.container().getBoundingClientRect();
      const k = containerRect.width / stage.width(); // stage px -> CSS px
      const preview = document.createElement("div");
      preview.setAttribute("data-phone-drag-preview", "");
      preview.style.cssText = `position:fixed;left:${containerRect.left}px;top:${containerRect.top}px;width:0;height:0;z-index:30;pointer-events:none;will-change:transform;`;
      const pixelRatio = Math.min(3, k * (window.devicePixelRatio || 1));
      nodes.forEach((node) => {
        const rect = node.getClientRect();
        let piece = null;
        try {
          piece = node.toCanvas({ pixelRatio });
        } catch {
          piece = null; // canvas memory exhausted — fall back to an outline
        }
        if (!piece) {
          piece = document.createElement("div");
          piece.style.border = "2px dashed #d97706";
          piece.style.borderRadius = "4px";
        }
        piece.style.position = "absolute";
        piece.style.left = `${rect.x * k}px`;
        piece.style.top = `${rect.y * k}px`;
        piece.style.width = `${rect.width * k}px`;
        piece.style.height = `${rect.height * k}px`;
        piece.style.filter = "drop-shadow(0 6px 10px rgba(0,0,0,0.18))";
        preview.appendChild(piece);
      });
      document.body.appendChild(preview);
      nodes.forEach((node) => node.visible(false));
      transformerRef.current?.visible(false);
      nodes[0].getLayer()?.batchDraw();
      Object.assign(drag, { started: true, startPositions, nodes, preview, frame: 0 });
      phoneDragFnsRef.current.setPhoneDragging(true);
      return true;
    }
    function movePhoneDragPreview() {
      const drag = phoneDrag;
      if (!drag?.preview || drag.frame) return;
      drag.frame = requestAnimationFrame(() => {
        drag.frame = 0;
        drag.preview.style.transform = `translate3d(${drag.dx}px, ${drag.dy}px, 0)`;
      });
    }
    function endPhoneDrag(commitMove) {
      const drag = phoneDrag;
      phoneDrag = null;
      if (!drag?.started) return;
      if (drag.frame) cancelAnimationFrame(drag.frame);
      const scaleNow = scaleRef.current || 1;
      const deltaX = drag.dx / scaleNow; // CSS px -> content units
      const deltaY = drag.dy / scaleNow;
      const moved = commitMove && (Math.abs(drag.dx) > 0.5 || Math.abs(drag.dy) > 0.5);
      drag.nodes.forEach((node) => {
        const start = drag.startPositions.get(node.id());
        // Place the real node where the preview was dropped before showing
        // it, so there's no frame of it at the old spot while React catches
        // up with the committed position.
        if (moved && start) node.position({ x: start.x + deltaX, y: start.y + deltaY });
        node.visible(true);
      });
      const transformer = transformerRef.current;
      transformer?.visible(true);
      if (moved) {
        phoneDragFnsRef.current.commitItemMove(drag.startPositions, deltaX, deltaY);
        const expandedSelected = expandToLeafIds(itemsRef.current, selectedIdsRef.current);
        if (!expandedSelected.includes(drag.id)) phoneDragFnsRef.current.handleSelect(drag.id, { additive: false });
        lastPhoneDragEndRef.current = Date.now();
      }
      transformer?.forceUpdate?.();
      drag.nodes[0]?.getLayer()?.batchDraw();
      const preview = drag.preview;
      requestAnimationFrame(() => preview.remove());
      phoneDragFnsRef.current.setPhoneDragging(false);
    }

    function touchIsOnStage(event) {
      const container = stageRef.current?.container();
      return Boolean(container && event.target instanceof Node && container.contains(event.target));
    }
    function shouldClaim(stage, event) {
      if (isBrushSectionActiveRef.current) return true;
      stage.setPointersPositions(event);
      const pos = stage.getPointerPosition();
      if (!pos) return false;
      const hit = stage.getIntersection(pos);
      let node = hit;
      while (node && node !== stage) {
        if (node.draggable()) return true;
        node = node.getParent();
      }
      if (isPhoneRef.current && !phoneDragBlocked()) {
        // Phone items aren't Konva-draggable — claim them for preview drag.
        const itemId = hit ? movableItemIdForNode(hit, stage) : null;
        if (itemId) {
          phoneDrag = { id: itemId, pending: true };
          return true;
        }
      }
      const transformer = transformerRef.current;
      if (isPhoneRef.current && transformer) {
        if (isInsidePhoneSelectionBox(pos)) {
          // A finger on a transparent part of the selection box (between a
          // text's glyphs, say) drags the selection, like Canva.
          const selectedNodeId = transformer.nodes()[0]?.id?.();
          if (!phoneDragBlocked() && selectedNodeId && movableItemIdForNode(transformer.nodes()[0], stage)) {
            phoneDrag = { id: selectedNodeId, pending: true };
          }
          return true;
        }
      }
      return false;
    }
    function handleTouchStart(event) {
      phoneTouchCountRef.current = event.touches.length;
      if (event.touches.length !== 1) {
        claimedTouch = false; // second finger = pinch/pan
        if (phoneDrag) endPhoneDrag(false); // a pinch cancels a preview drag
        // ...and a resize/rotate the first finger started on a handle —
        // otherwise that finger keeps transforming the element (re-rendering
        // and redrawing every frame) for the whole pinch.
        const transformer = transformerRef.current;
        if (isPhoneRef.current && transformer?.isTransforming?.()) transformer.stopTransform();
        return;
      }
      claimedTouch = false;
      if (phoneDrag) endPhoneDrag(false);
      if (!event.cancelable || !touchIsOnStage(event)) return;
      const stage = stageRef.current;
      if (stage && shouldClaim(stage, event)) {
        claimedTouch = true;
        event.preventDefault();
        if (phoneDrag) {
          const touch = event.touches[0];
          Object.assign(phoneDrag, { touchId: touch.identifier, startX: touch.clientX, startY: touch.clientY, dx: 0, dy: 0, started: false });
        }
      }
    }
    function handleTouchMove(event) {
      // Phone two-finger gestures on the canvas are fully owned by
      // Workspace's pinch handler (it shows zoom + pan as a CSS transform).
      // Letting the browser natively pan the scroller underneath as well
      // fought that transform and fired a scroll event every frame.
      if (isPhoneRef.current && event.cancelable && event.touches.length >= 2 && event.target instanceof Element && event.target.closest(".canvas-area")) {
        event.preventDefault();
        return;
      }
      if (phoneDrag && event.touches.length === 1) {
        const touch = Array.from(event.touches).find((t) => t.identifier === phoneDrag.touchId);
        if (touch) {
          phoneDrag.dx = touch.clientX - phoneDrag.startX;
          phoneDrag.dy = touch.clientY - phoneDrag.startY;
          if (!phoneDrag.started && Math.hypot(phoneDrag.dx, phoneDrag.dy) >= PHONE_DRAG_THRESHOLD) {
            if (!beginPhoneDrag()) phoneDrag = null;
          }
          if (phoneDrag?.started) movePhoneDragPreview();
        }
      }
      if (!isPhoneRef.current || !event.cancelable || event.touches.length !== 1) return;
      if (claimedTouch || interactionModeRef.current === "dragging") event.preventDefault();
    }
    function handleTouchEnd(event) {
      phoneTouchCountRef.current = event.touches.length;
      if (phoneDrag && !Array.from(event.touches).some((t) => t.identifier === phoneDrag.touchId)) {
        endPhoneDrag(event.type === "touchend");
      }
      if (event.touches.length === 0) claimedTouch = false;
    }
    document.addEventListener("touchstart", handleTouchStart, { passive: false, capture: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: false, capture: true });
    document.addEventListener("touchend", handleTouchEnd, { capture: true });
    document.addEventListener("touchcancel", handleTouchEnd, { capture: true });
    return () => {
      document.removeEventListener("touchstart", handleTouchStart, { capture: true });
      document.removeEventListener("touchmove", handleTouchMove, { capture: true });
      document.removeEventListener("touchend", handleTouchEnd, { capture: true });
      document.removeEventListener("touchcancel", handleTouchEnd, { capture: true });
      if (phoneDrag) endPhoneDrag(false);
    };
  }, []);

  // Phone: behave like an installed app rather than a web page — no
  // whole-page pinch zoom (the canvas has its own pinch), no auto-zoom when
  // an input gets focus, and the .phone-editor CSS hooks in index.css (no
  // tap flash, no long-press text selection on chrome, no rubber-band
  // bounce). Tablet/desktop are left untouched.
  useEffect(() => {
    if (!isPhone) return undefined;
    const root = document.documentElement;
    root.classList.add("phone-editor");
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    const previousViewport = viewportMeta?.getAttribute("content");
    if (viewportMeta && previousViewport && !/maximum-scale/.test(previousViewport)) {
      viewportMeta.setAttribute("content", `${previousViewport}, maximum-scale=1`);
    }
    const blockPageZoom = (event) => event.preventDefault();
    document.addEventListener("gesturestart", blockPageZoom, { passive: false });
    document.addEventListener("gesturechange", blockPageZoom, { passive: false });
    return () => {
      root.classList.remove("phone-editor");
      if (viewportMeta && previousViewport) viewportMeta.setAttribute("content", previousViewport);
      document.removeEventListener("gesturestart", blockPageZoom);
      document.removeEventListener("gesturechange", blockPageZoom);
    };
  }, [isPhone]);

  // TEMPORARY (?canvasDebug=1): dump viewport/stage/element numbers so the
  // phone can be compared against desktop with the same saved project.
  useEffect(() => {
    if (!isCanvasDebugEnabled()) return undefined;
    let frame = 0;
    function dump(reason) {
      cancelAnimationFrame(frame);
      // After layout, so container sizes are the settled ones.
      frame = requestAnimationFrame(() => {
        const stage = stageRef.current;
        const frameEl = canvasFrameRef.current;
        logCanvasDebug({
          reason,
          page: activePage,
          container: frameEl?.closest(".canvas-area"),
          displayScale: scale / RENDER_SCALE_CAP,
          stage,
          frame: frameEl,
          pixelRatio: appliedPixelRatio ?? stage?.getLayers()[0]?.getCanvas().getPixelRatio(),
          elements: pageItems,
          nodes: nodesMapRef.current,
          assetIndex: listAssetIndex(),
        });
      });
    }
    dump("state-change");
    const onResize = () => dump("resize");
    const onOrientation = () => dump("orientationchange");
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onOrientation);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrientation);
    };
  }, [activePage, scale, pageItems, appliedPixelRatio, isPhone]);

  function handleFitToScreen() {
    setHasManualZoomOrPan(false);
    workspaceRef.current?.fitToScreen({ force: true });
  }

  // A card's paper size change (or its undo) resizes every panel at once —
  // re-fit and re-center on the active panel once the new sizes are laid out.
  const cardPaperSize = cardProject?.paperSize ?? null;
  const previousCardPaperSizeRef = useRef(cardPaperSize);
  useEffect(() => {
    const previous = previousCardPaperSizeRef.current;
    previousCardPaperSizeRef.current = cardPaperSize;
    if (!previous || !cardPaperSize || previous === cardPaperSize) return;
    requestAnimationFrame(() => handleFitToScreen());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardPaperSize]);

  // A label is far smaller than the screen, and auto-fit only ever shrinks
  // a page — zoom the label up to fill the workspace when a label sheet
  // opens (new, loaded, or restored by undo).
  const labelTemplateId = labelSheet?.templateId ?? null;
  useEffect(() => {
    if (!labelTemplateId) return;
    requestAnimationFrame(() => handleFitToScreen());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelTemplateId]);

  function renderActivePage(page) {
    const konvaWidth = page.width * RENDER_SCALE_CAP;
    const konvaHeight = page.height * RENDER_SCALE_CAP;
    const displayScale = scale / RENDER_SCALE_CAP;
    // Phone-only: converts on-screen CSS px into Stage px. The Stage is
    // CSS-scaled by displayScale (often ~0.15 on a phone), so anything that
    // must stay finger-sized — handles, their hit pads — is sized through
    // this instead of the desktop `n / scale` formulas.
    const phoneHandlePx = (px) => px / displayScale;
    const pageGuides = guides.filter((g) => precisionPrefs.showGuides && (g.pageId === page.id || g.pageId === null));

    // Pasteboard: the Stage's own canvas is rendered PASTEBOARD_MARGIN_PX
    // larger than the page on every edge, so an object placed exactly
    // where the user drops it — including partly or fully off the page —
    // stays visible instead of vanishing the instant it crosses the page
    // edge (the render surface used to be sized exactly to the page, so
    // there was nothing drawn beyond it). Achieved via the Stage's own
    // x/y offset rather than an inner Layer offset so every existing
    // content-space calculation elsewhere in this file (dragBoundFunc's
    // getRelativePointerPosition deltas, marquee/cursor pos, KONVA_VIEWPORT/
    // contentToScreen for the DOM overlays below, snapping, rulers) keeps
    // treating content (0,0) as the page's top-left with zero changes —
    // only this wrapper + the Stage's own size/position need to know the
    // margin exists. `canvasFrameRef` itself stays exactly page-sized, so
    // ruler alignment and the page-boundary ring in PageSlot are untouched.
    // Exports/thumbnails are unaffected: real export uses a completely
    // separate page-sized offscreen Stage (export/offscreenRenderer.jsx),
    // and captureStagePng() explicitly crops this stage back to the page
    // rect for template thumbnails.
    const pasteboardMarginPx = PASTEBOARD_MARGIN_PX * RENDER_SCALE_CAP;
    // A label page clips to the label's own die-cut shape (rounded corners,
    // circle, oval) rather than the page rectangle, so the canvas shows
    // what will actually be on the sticker.
    const labelShape = labelSheet && labelSheet.pageIds.has(page.id) ? labelSheet.template.label : null;
    const pageClipProps =
      labelShape && labelShape.shape !== "rectangle"
        ? { clipFunc: (ctx) => traceLabelShape(ctx, labelShape, page.width, page.height, page.width / labelShape.widthIn) }
        : { clipX: 0, clipY: 0, clipWidth: page.width, clipHeight: page.height };
    const pasteboardWidth = konvaWidth + pasteboardMarginPx * 2;
    const pasteboardHeight = konvaHeight + pasteboardMarginPx * 2;

    return (
      <div
        className="canvas-frame"
        style={{ width: page.width * scale, height: page.height * scale }}
        onDrop={handleCanvasDrop}
        onDragOver={handleCanvasDragOver}
      >
        <div
            ref={canvasFrameRef}
            style={{
              position: "relative",
              width: konvaWidth,
              height: konvaHeight,
              transform: `scale(${displayScale})`,
              transformOrigin: "top left",
              cursor:
                activeSidebarSection === "brush"
                  ? brushMode === "erase"
                    ? "cell"
                    : "crosshair"
                  : isEyedropperActive
                    ? "crosshair"
                    : undefined,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: -pasteboardMarginPx,
                top: -pasteboardMarginPx,
                width: pasteboardWidth,
                height: pasteboardHeight,
              }}
            >
              <Stage
                ref={stageRef}
                width={pasteboardWidth}
                height={pasteboardHeight}
                scaleX={RENDER_SCALE_CAP}
                scaleY={RENDER_SCALE_CAP}
                x={pasteboardMarginPx}
                y={pasteboardMarginPx}
                onPointerDown={handleStageMouseDown}
                onPointerMove={handleStageMouseMove}
                onPointerUp={handleStageMouseUp}
                onPointerCancel={handleStageMouseUp}
                onPointerLeave={handleStageMouseLeave}
                onContextMenu={handleCanvasContextMenu}
              >
                <Layer>
                <Rect name="canvas-background" x={0} y={0} width={page.width} height={page.height} fill={background} />
                {/* Canvas/page clipping: the page behaves like a real
                    artboard — anything an unselected object hangs off the
                    edge is hidden, without ever touching its stored x/y (the
                    item keeps whatever coordinates it has; only this Group's
                    drawing/hit region is bounded to the page rect). Selected
                    items are rendered a layer up (see `unclippedRenderIds`
                    below), fully outside this clip, so the whole object —
                    including the overhanging part — stays visible and
                    draggable while it's selected. Each item lives in
                    exactly one of the two groups at a time (never both), so
                    there's no double-registration of its Konva node against
                    registerNode/nodesMapRef. */}
                <Group name="page-clip-group" {...pageClipProps}>
                  {displayPageItems
                    .filter((item) => item.type !== "group" && !isEffectivelyHidden(item, displayItemsById) && !unclippedRenderIds.has(item.id) && !erasePreviewIds.has(item.id))
                    .map((item) => (
                      <DesignNode
                        key={item.id}
                        item={item}
                        isSpaceDown={isSpaceDown || isPreviewPlaying || isPhone}
                        isEditingText={editingTextId === item.id}
                        isLocked={isPreviewPlaying || isEffectivelyLocked(item, displayItemsById) || activeSidebarSection === "brush"}
                        onSelect={handleObjectSelect}
                        onContextMenu={handleItemContextMenu}
                        onDragStart={onItemDragStart}
                        onDragMove={onItemDragMove}
                        onDragEnd={onItemDragEnd}
                        onItemDblClick={handleItemDblClick}
                        dragBoundFunc={dragBoundFunc}
                        registerNode={registerNode}
                      />
                    ))}
                </Group>
                {displayPageItems
                  .filter((item) => item.type !== "group" && !isEffectivelyHidden(item, displayItemsById) && unclippedRenderIds.has(item.id) && !erasePreviewIds.has(item.id))
                  .map((item) => (
                    <DesignNode
                      key={item.id}
                      item={item}
                      isSpaceDown={isSpaceDown || isPreviewPlaying || isPhone}
                      isEditingText={editingTextId === item.id}
                      isLocked={isPreviewPlaying || isEffectivelyLocked(item, displayItemsById) || activeSidebarSection === "brush"}
                      onSelect={handleObjectSelect}
                      onContextMenu={handleItemContextMenu}
                      onDragStart={onItemDragStart}
                      onDragMove={onItemDragMove}
                      onDragEnd={onItemDragEnd}
                      onItemDblClick={handleItemDblClick}
                      dragBoundFunc={dragBoundFunc}
                      registerNode={registerNode}
                    />
                  ))}
                {liveStroke && (
                  <Line
                    points={liveStroke.points}
                    stroke={brushColor}
                    strokeWidth={brushSize}
                    lineCap="round"
                    lineJoin="round"
                    tension={0.3}
                    listening={false}
                  />
                )}
                {activePage?.border?.enabled && (
                  <Rect
                    name="canvas-border"
                    x={0}
                    y={0}
                    width={page.width}
                    height={page.height}
                    stroke={activePage.border.color || "#111827"}
                    strokeWidth={activePage.border.width ?? 4}
                    {...borderDashProps(activePage.border.style, activePage.border.width)}
                    listening={false}
                  />
                )}
                {pageNumbers.enabled && (
                  <PageNumberLabel
                    page={page}
                    pageNumber={pages.findIndex((p) => p.id === page.id) + 1}
                    position={pageNumbers.position}
                  />
                )}
                {/* Phase 12 spec §46: preview/playback excludes selection
                    outlines and resize handles entirely. */}
                {!isPreviewPlaying && <Transformer
                  ref={transformerRef}
                  rotateEnabled
                  flipEnabled={false}
                  // Free (unlocked) resize by default for every object
                  // type, including images — Shift is the modifier that
                  // constrains to the original aspect ratio, same as every
                  // other type. Images previously defaulted the other way
                  // (locked unless Shift), which read as rigid/inflexible
                  // once actually resizing an upload on the page.
                  // Library design elements are the exception: their
                  // artwork has an intended proportion, so corner drags
                  // keep it by default and Shift frees it (side handles
                  // still stretch one axis on purpose).
                  keepRatio={selectionIsAllElements ? !isShiftDown : isShiftDown}
                  centeredScaling={isAltDown}
                  rotationSnaps={
                    !precisionPrefs.snapRotation
                      ? []
                      : isShiftDown
                        ? buildRotationSnaps(FINE_ROTATION_STEP)
                        : buildRotationSnaps(precisionPrefs.rotationSnapIncrement)
                  }
                  rotationSnapTolerance={isShiftDown ? 2.5 : 3}
                  // Raw offset was only 16, which put the rotate handle
                  // just a couple CSS px from the top-center resize handle
                  // — at typical zoom the two visually fused into what
                  // looked like one plain square, so there was no
                  // discoverable "rotate" affordance at all. Deliberately
                  // NOT compensated by `/scale` (unlike anchorSize below):
                  // SelectionToolbar's GAP (see SelectionToolbar.jsx) sits
                  // in this same raw-unit space and scales down at low zoom
                  // right along with it, so this needs to shrink/grow in
                  // step with GAP to keep clearing it at every zoom level
                  // rather than drifting into it the way a zoom-invariant
                  // offset would.
                  rotateAnchorOffset={isPhone ? phoneHandlePx(30) : hasCoarsePointer ? 40 : 32}
                  anchorSize={isPhone ? phoneHandlePx(PHONE_ANCHOR_SIZE) : 8 / scale}
                  // Give the rotate handle its own look (round + amber)
                  // instead of the plain white squares every resize handle
                  // uses, so it actually reads as a distinct control. On
                  // touch devices we ALSO give every anchor (rotate +
                  // resize) a bigger invisible hit region via a custom
                  // hitFunc, independent of its drawn size — so fingers get
                  // an easier target without the handles looking visually
                  // oversized, and mouse users (hasCoarsePointer false,
                  // regardless of window width) see byte-identical visuals
                  // and hit-testing to before.
                  anchorStyleFunc={(anchor) => {
                    const isRotater = anchor.hasName("rotater");
                    if (isPhone) {
                      // Phone: Canva-style handles — white round corners,
                      // pill-shaped side handles, a bigger amber rotate
                      // knob, all with a soft shadow so they read on any
                      // background. Sized in on-screen px (phoneHandlePx)
                      // because the whole canvas is CSS-scaled far below
                      // 1:1 on a phone.
                      const size = phoneHandlePx(PHONE_ANCHOR_SIZE);
                      const name = anchor.name();
                      // Selection box size, read off the corner anchors
                      // (already positioned when this runs) — a thin text
                      // line gets shorter side pills, and no top/bottom
                      // pills at all, so the handles don't bury it.
                      const transformer = anchor.getParent();
                      const topLeft = transformer?.findOne(".top-left");
                      const bottomRight = transformer?.findOne(".bottom-right");
                      const boxWidth = topLeft && bottomRight ? Math.abs(bottomRight.x() - topLeft.x()) : Infinity;
                      const boxHeight = topLeft && bottomRight ? Math.abs(bottomRight.y() - topLeft.y()) : Infinity;
                      const minPillRoom = phoneHandlePx(44);
                      let width = size;
                      let height = size;
                      if (isRotater) {
                        width = height = phoneHandlePx(20);
                      } else if (name.includes("middle-left") || name.includes("middle-right")) {
                        width = size * 0.6;
                        height = Math.max(width, Math.min(size * 1.7, boxHeight * 0.6));
                        if (boxWidth < minPillRoom) anchor.visible(false);
                      } else if (name.includes("top-center") || name.includes("bottom-center")) {
                        height = size * 0.6;
                        width = Math.max(height, Math.min(size * 1.7, boxWidth * 0.6));
                        if (boxHeight < minPillRoom) anchor.visible(false);
                      }
                      anchor.width(width);
                      anchor.height(height);
                      anchor.offsetX(width / 2);
                      anchor.offsetY(height / 2);
                      anchor.cornerRadius(Math.min(width, height) / 2);
                      anchor.fill(isRotater ? "#d97706" : "#ffffff");
                      anchor.stroke(isRotater ? "#ffffff" : "#d4d4d8");
                      anchor.strokeWidth(phoneHandlePx(1));
                      anchor.shadowColor("rgba(0,0,0,0.35)");
                      anchor.shadowBlur(phoneHandlePx(4));
                      anchor.shadowOffsetY(phoneHandlePx(1));
                      anchor.shadowForStrokeEnabled(false);
                    } else if (isRotater) {
                      const size = (8 / scale) * 1.3;
                      anchor.width(size);
                      anchor.height(size);
                      anchor.offsetX(size / 2);
                      anchor.offsetY(size / 2);
                      anchor.cornerRadius(size / 2);
                      anchor.fill("#d97706");
                      anchor.stroke("#ffffff");
                      anchor.strokeWidth(1.5 / scale);
                    }
                    if (hasCoarsePointer) {
                      const visualWidth = anchor.width();
                      const visualHeight = anchor.height();
                      const touchPad = isPhone ? phoneHandlePx(PHONE_ANCHOR_HIT_PAD) : TOUCH_ANCHOR_HIT_PAD / scale;
                      // The padded hit box sits centered on the anchor, so
                      // half of it reaches INTO the object. On a phone the
                      // page is zoomed out, so a selected text line is only
                      // ~15-20 screen px tall and the padded boxes of its
                      // top/bottom (and left/right) anchors meet in the
                      // middle — a finger on the object then grabs a resize
                      // handle instead and the object can't be dragged at
                      // all. Cap how far each hit box reaches inward to a
                      // quarter of the object's size (never below the visible
                      // handle itself), so the centre always stays the
                      // object's own drag surface. Anchors and the
                      // transformer box share one coordinate space. Sized
                      // inside hitFunc (run when the hit canvas is drawn)
                      // because the transformer's box isn't updated yet at
                      // the moment anchorStyleFunc runs.
                      anchor.hitFunc((context) => {
                        const box = anchor.getParent();
                        const halfW = visualWidth / 2;
                        const halfH = visualHeight / 2;
                        const anchorName = anchor.name();
                        const reach = (size, half) => (size > 0 ? Math.max(half, Math.min(touchPad + half, size / 4)) : touchPad + half);
                        let left = -touchPad;
                        let top = -touchPad;
                        let right = visualWidth + touchPad;
                        let bottom = visualHeight + touchPad;
                        if (anchorName.includes("top")) bottom = Math.min(bottom, halfH + reach(box?.height?.() || 0, halfH));
                        if (anchorName.includes("bottom")) top = Math.max(top, halfH - reach(box?.height?.() || 0, halfH));
                        if (anchorName.includes("left")) right = Math.min(right, halfW + reach(box?.width?.() || 0, halfW));
                        if (anchorName.includes("right")) left = Math.max(left, halfW - reach(box?.width?.() || 0, halfW));
                        context.beginPath();
                        context.rect(left, top, right - left, bottom - top);
                        context.closePath();
                        context.fillStrokeShape(anchor);
                      });
                    }
                  }}
                  borderStrokeWidth={isPhone ? phoneHandlePx(1.5) : 1.5 / scale}
                  boundBoxFunc={(oldBox, newBox) => {
                    if (newBox.width < 20 || newBox.height < 20) return oldBox;
                    return newBox;
                  }}
                  onTransformStart={handleTransformStart}
                  onTransform={handleTransform}
                  onTransformEnd={handleTransformEnd}
                />}
                </Layer>
              </Stage>
            </div>

            {!isPreviewPlaying && <CanvasOverlays
              pageWidth={page.width}
              pageHeight={page.height}
              viewport={KONVA_VIEWPORT}
              guides={pageGuides}
              selectedGuideId={selectedGuideId}
              onGuideDragStart={(orientation, id) => beginGuideDrag(orientation, id)}
              onGuideDelete={deleteGuide}
              onGuideSelect={selectGuide}
              marquee={marquee}
              grid={page.grid}
              margins={page.margins}
              safeArea={page.safeArea}
              bleed={page.bleed}
              layoutGrid={page.layoutGrid}
              baselineGrid={page.baselineGrid}
              alignmentLines={precisionPrefs.showSmartGuides ? alignmentLines : { vertical: [], horizontal: [] }}
              equalSpacing={precisionPrefs.showSmartGuides ? equalSpacing : { horizontal: null, vertical: null }}
              distanceLabels={distanceLabels}
              unit={activeUnit}
              printGuides={
                cardProject && isPanelPage(page)
                  ? {
                      edges: panelEdges(cardProject.product, page.printLayout.panel),
                      safeInsetPx: inchesToPx(SAFE_MARGIN_IN),
                      bleedPx: inchesToPx(BLEED_IN),
                      show: cardProject.settings.guides,
                    }
                  : null
              }
              labelGuides={
                labelShape
                  ? {
                      label: labelShape,
                      pxPerInch: page.width / labelShape.widthIn,
                      safeInsetPx: (labelSheet.template.safeInsetIn || 0) * (page.width / labelShape.widthIn),
                      show: labelSheet.settings.guides,
                    }
                  : null
              }
              areaLabels={bookWrapRegions(page).map((area) => ({ ...area, label: BOOK_STRINGS[language].pages[area.key] }))}
              areaLabelScale={displayScale}
            />}

            {!isPreviewPlaying && !editingTextId && !croppingItemId && !imageFillEditItemId && !fadeEditItemId && !grabItEditItemId && !(isPhone && (phoneDragging || ["dragging", "resizing", "rotating"].includes(interactionMode))) && (!hasCoarsePointer || touchToolbarOpen) && (
              <SelectionToolbar
                selectionBoundsContent={selectedBoundsContent}
                viewport={KONVA_VIEWPORT}
                frameSize={{ width: konvaWidth, height: konvaHeight }}
                isLocked={isSelectionLocked}
                displayScale={displayScale}
                onCopy={copySelection}
                onPaste={clipboardRef.current.length > 0 ? pasteFromSystemClipboard : undefined}
                onDuplicate={duplicateSelection}
                onDelete={removeSelection}
                onToggleLock={toggleLockSelection}
                onOpenShapeFill={
                  selectedItems.length === 1 && selectedItems[0].type === "shape"
                    ? () => {
                        // Phone: the fill panel lives in the Edit row, which
                        // isn't mounted until opened — open it too, or the
                        // request has nothing to land in.
                        if (isPhone) {
                          setActiveSidebarSection(null);
                          setMobileViewOpen(false);
                          setMobileEditOpen(true);
                        }
                        setShapeFillOpenRequest((n) => n + 1);
                      }
                    : undefined
                }
                onCrop={canCropSelection ? () => enterCropMode(selectedItems[0].id) : undefined}
                onOpenContextMenu={
                  hasCoarsePointer && selectedIds.length > 0
                    ? () => handleItemContextMenu(selectedIds[0], { metaKey: false, ctrlKey: false, clientX: 0, clientY: 0 })
                    : undefined
                }
              />
            )}

            <RotationIndicator
              visible={interactionMode === "rotating" && !editingTextId && !croppingItemId && !imageFillEditItemId && !fadeEditItemId && !grabItEditItemId}
              angle={rotationAngle}
              selectionBoundsContent={selectedBoundsContent}
              viewport={KONVA_VIEWPORT}
            />

            {!editingTextId && !croppingItemId && !imageFillEditItemId && !fadeEditItemId && !grabItEditItemId && selectedItems.length === 1 && selectedItems[0].type === "line" && !isEffectivelyLocked(selectedItems[0], itemsById) && (
              <LineEndpointHandles
                item={selectedItems[0]}
                viewport={KONVA_VIEWPORT}
                onDragStart={(endpoint) => beginLineEndpointDrag(selectedItems[0], endpoint)}
              />
            )}

            {editingTableId &&
              (() => {
                const tableItem = items.find((it) => it.id === editingTableId);
                if (!tableItem) return null;
                return (
                  <TableEditChrome
                    key={editingTableId}
                    item={tableItem}
                    viewport={KONVA_VIEWPORT}
                    cellSelection={tableCellSelection}
                    onCellSelect={selectTableCell}
                    onCellDblClick={beginEditingTableCell}
                    onColumnResizeLive={(index, width) => liveTableColumnWidth(tableItem.id, index, width)}
                    onColumnResizeCommit={commitTableColumnWidth}
                    onRowResizeLive={(index, height) => liveTableRowHeight(tableItem.id, index, height)}
                    onRowResizeCommit={commitTableRowHeight}
                    onAddRow={(index) => updateTable(tableItem.id, (table) => insertTableRow(table, index), { type: "table-insert-row", label: "Insert row" })}
                    onAddColumn={(index) => updateTable(tableItem.id, (table) => insertTableColumn(table, index), { type: "table-insert-col", label: "Insert column" })}
                  />
                );
              })()}

            {editingTableId &&
              activeTableCell &&
              (() => {
                const tableItem = items.find((it) => it.id === editingTableId);
                if (!tableItem) return null;
                return (
                  <TableCellEditOverlay
                    key={`${editingTableId}-${activeTableCell.row}-${activeTableCell.col}`}
                    item={tableItem}
                    row={activeTableCell.row}
                    col={activeTableCell.col}
                    viewport={KONVA_VIEWPORT}
                    onCommit={(text) => commitTableCellText(activeTableCell.row, activeTableCell.col, text)}
                    onRequestExit={exitCellTextEdit}
                    onTabNext={(direction) => {
                      const nextCol = activeTableCell.col + direction;
                      if (nextCol >= 0 && nextCol < tableItem.columns) {
                        beginEditingTableCell(activeTableCell.row, nextCol);
                      } else {
                        const nextRow = activeTableCell.row + (direction > 0 ? 1 : -1);
                        if (nextRow >= 0 && nextRow < tableItem.rows) {
                          beginEditingTableCell(nextRow, direction > 0 ? 0 : tableItem.columns - 1);
                        } else {
                          exitCellTextEdit();
                        }
                      }
                    }}
                    onEnterNext={() => {
                      const nextRow = activeTableCell.row + 1;
                      if (nextRow < tableItem.rows) beginEditingTableCell(nextRow, activeTableCell.col);
                      else exitCellTextEdit();
                    }}
                  />
                );
              })()}

            {editingTextId &&
              (() => {
                const editingItem = items.find((it) => it.id === editingTextId);
                if (!editingItem) return null;
                return (
                  <TextEditOverlay
                    key={editingTextId}
                    ref={overlayRef}
                    item={editingItem}
                    flexibleMaxWidth={textIsFlexibleBox(editingItem) ? availableTextWidth(editingItem) : null}
                    viewport={KONVA_VIEWPORT}
                    liveScale={scale}
                    initialClientPoint={pendingCaretPointRef.current}
                    onLiveUpdate={updateEditingTextLive}
                    onCommit={commitEditingText}
                    onRequestExit={exitTextEdit}
                    onMoveLiveChange={moveEditingTextLive}
                    onMoveCommit={commitEditingTextMove}
                    onSelectionListStateChange={setActiveListType}
                  />
                );
              })()}

            {croppingItemId &&
              (() => {
                const croppingItem = items.find((it) => it.id === croppingItemId);
                if (!croppingItem) return null;
                return (
                  <CropOverlay
                    key={croppingItemId}
                    item={croppingItem}
                    viewport={KONVA_VIEWPORT}
                    scale={scale}
                    displayScale={displayScale}
                    imageDisplayRect={cropEntrySnapshotRef.current?.itemId === croppingItemId ? cropEntrySnapshotRef.current.imageDisplayRect : null}
                    onLiveChange={(crop) => liveCropChange(croppingItemId, crop)}
                    onBoxLiveChange={(patch) => liveCropBoxChange(croppingItemId, patch)}
                    onRequestExit={applyCropModeAndCommit}
                  />
                );
              })()}

            {imageFillEditItemId &&
              (() => {
                const imageFillItem = items.find((it) => it.id === imageFillEditItemId);
                if (!imageFillItem) return null;
                return (
                  <ImageFillOverlay
                    key={imageFillEditItemId}
                    item={imageFillItem}
                    viewport={KONVA_VIEWPORT}
                    scale={scale}
                    onLiveChange={(fillImage) => liveImageFillChange(imageFillEditItemId, fillImage)}
                    onRequestExit={applyImageFillEditModeAndCommit}
                  />
                );
              })()}

            {fadeEditItemId &&
              (() => {
                const fadeItem = items.find((it) => it.id === fadeEditItemId);
                if (!fadeItem) return null;
                return (
                  <FadeOverlay
                    key={fadeEditItemId}
                    item={fadeItem}
                    viewport={KONVA_VIEWPORT}
                    scale={scale}
                    onLiveChange={(opacityMask) => liveFadeChange(fadeEditItemId, opacityMask)}
                    onRequestExit={applyFadeModeAndCommit}
                  />
                );
              })()}

            {grabItEditItemId &&
              (() => {
                const grabItTargetItem = items.find((it) => it.id === grabItEditItemId);
                if (!grabItTargetItem) return null;
                return (
                  <GrabItOverlay
                    key={grabItEditItemId}
                    item={grabItTargetItem}
                    viewport={KONVA_VIEWPORT}
                    scale={scale}
                    regions={grabIt.regions}
                    detectionMeta={grabIt.detectionMeta}
                    hoveredRegionId={grabIt.hoveredRegionId}
                    onHoverChange={grabIt.setHoveredRegionId}
                    showAllRegions={grabIt.showAllRegions}
                    isDetecting={grabIt.isDetecting}
                    onPick={(region) => extractGrabItRegion(grabItEditItemId, region, grabIt.detectionMeta)}
                  />
                );
              })()}

            {contextMenu && (
              <ContextMenu
                position={contextMenu}
                onClose={() => setContextMenu(null)}
                onAction={handleContextMenuAction}
                hasSelection={selectedIds.length > 0}
                hasClipboard={clipboardRef.current.length > 0 || !!navigator.clipboard?.read || !!navigator.clipboard?.readText}
                isLocked={isSelectionLocked}
                canRemoveBackground={
                  selectedItems.length === 1 && selectedItems[0].type === "image" && !!selectedItems[0].assetId
                }
                isRemovingBackground={selectedItems.length === 1 && removingBackgroundId === selectedItems[0].id}
                canCrop={canCropSelection}
              />
            )}
          </div>
        </div>
      );
  }

  // Derived only when a recovery offer exists — cheap synchronous read of
  // the asset index (see assetStore.js) to count missing references
  // without waiting on IndexedDB (spec §16).
  const recoverySummaryForDialog = recoveryOffer
    ? (() => {
        const assetIndex = listAssetIndex();
        const assetIds = recoveryOffer.snapshot.assetIds || [];
        return {
          createdAt: recoveryOffer.snapshot.createdAt,
          pageCount: recoveryOffer.snapshot.pageCount,
          objectCount: recoveryOffer.snapshot.objectCount,
          assetCount: assetIds.length,
          missingAssetCount: assetIds.filter((id) => !assetIndex[id]).length,
          baseRevision: recoveryOffer.snapshot.baseRevision,
          reason: recoveryOffer.snapshot.reason,
        };
      })()
    : null;
  const savedSummaryForDialog = {
    updatedAt: initialWorkspace.sourceUpdatedAt || null,
    pageCount: pages.length,
    objectCount: items.length,
  };
  const currentMissingAssetCount = (() => {
    const assetIndex = listAssetIndex();
    return [...usedAssetIds].filter((id) => !assetIndex[id]).length;
  })();
  const currentProjectSummary = {
    pageCount: pages.length,
    objectCount: items.length,
    groupCount: items.filter((it) => it.type === "group").length,
    assetCount: usedAssetIds.size,
    revision: saveStatus.revision,
    updatedAt: saveStatus.lastSavedAt,
  };

  // The canvas/editor UI (below) never mounts until a design is chosen —
  // this is a real gate, not an overlay dismissable by clicking past it.
  if (showHomePage) {
    return (
      <>
        <HomePage
          templates={templateSummaries}
          onSelectTemplate={handleSelectTemplate}
          onCreateBlank={createBlankDesign}
          onCreateStandardDocument={createStandardDocument}
          onCreateGreetingCard={createGreetingCard}
          onCreateLabelSheet={() => setIsLabelPickerOpen(true)}
          onCreateBook={() => setIsBookPickerOpen(true)}
          onContinue={() => setShowHomePage(false)}
          hasExistingDesign={items.length > 0 || pages.length > 1 || !!saveStatus.lastSavedAt}
          projectName={projectName}
          lastSavedAt={saveStatus.lastSavedAt}
        />
        <TemplatePreviewDialog
          isOpen={!!previewTemplate}
          template={previewTemplate}
          onClose={() => setPreviewTemplate(null)}
          onUse={() => previewTemplate?.id && useTemplate(previewTemplate.id)}
          onToggleFavorite={() => previewTemplate?.id && handleToggleTemplateFavorite(previewTemplate.id)}
          onExport={() => previewTemplate?.id && handleExportTemplate(previewTemplate.id)}
        />
        <LabelTemplatePicker isOpen={isLabelPickerOpen} onClose={() => setIsLabelPickerOpen(false)} onCreate={createLabelSheet} />
        <BookTypePicker isOpen={isBookPickerOpen} onClose={() => setIsBookPickerOpen(false)} onCreate={createBookCover} />
      </>
    );
  }

  // Insertion panels (Elements/Text/Chart/Table/Icons/Uploads/Illustrations)
  // stay open after adding something on desktop — a normal flex sidebar
  // that never covers the canvas, so adding several items in a row doesn't
  // need reopening it each time. On tablet/mobile the same panel is a full
  // overlay (see LeftSidebar's tier-driven behavior) that can completely
  // hide the very item just placed at page-center and auto-selected, with
  // no visual cue anything happened. Auto-close it there only, so the new
  // item is immediately visible — desktop's behavior is untouched.
  function addAndCloseIfCompact(addFn) {
    return (...args) => {
      addFn(...args);
      if (isCompact) setActiveSidebarSection(null);
    };
  }

  const documentBodies = items.filter(isDocumentBodyText);
  const documentControls = documentBodies.length
    ? {
        hasHeader: items.some((it) => it.documentBand === "header"),
        hasFooter: items.some((it) => it.documentBand === "footer"),
        onToggleHeader: () => toggleDocumentBand("header"),
        onToggleFooter: () => toggleDocumentBand("footer"),
        lineSpacing: documentBodies[0].lineHeight || 1.2,
        onLineSpacingChange: setDocumentLineSpacing,
        wordCount: documentBodies.reduce((sum, it) => sum + (String(it.text || "").match(/\S+/g)?.length || 0), 0),
      }
    : undefined;

  const propertiesToolbarElement = (
      <PropertiesToolbar
        selectedItems={selectedItems}
        background={background}
        onBackgroundChange={(color) => updatePageBackground(activePageId, color)}
        pageBorder={activePage?.border}
        onPageBorderChange={(patch) => updatePageBorder(activePageId, patch)}
        documentControls={documentControls}
        onUpdateItem={updateItem}
        onUpdateItems={updateItems}
        onReplaceImage={replaceImageSrc}
        hasGroupedSelection={hasGroupedSelection}
        onAlign={alignSelection}
        onDistribute={distributeSelection}
        onAlignToPage={alignSelectionToPage}
        onForward={() => reorderSelection("forward")}
        onBackward={() => reorderSelection("backward")}
        onGroup={groupSelection}
        onUngroup={ungroupSelection}
        onDelete={removeSelection}
        onDuplicate={duplicateSelection}
        onToggleLock={toggleLockSelection}
        onToggleHidden={toggleHiddenSelection}
        onMoveGroupBy={moveGroupBy}
        onSetGroupOpacity={setGroupOpacity}
        groupChildren={
          selectedItems.length === 1 && selectedItems[0].type === "group"
            ? items.filter((it) => it.parentId === selectedItems[0].id)
            : []
        }
        onDistributeGroupChildren={distributeGroupChildren}
        onToggleLockSpacing={toggleLockSpacing}
        onFillGroupWithImage={fillGroupWithImage}
        editingTextId={editingTextId}
        onEditText={enterTextEdit}
        onExitTextEdit={exitTextEdit}
        onEditChartData={setEditingChartId}
        chartStyleOpenRequest={chartStyleOpenRequest}
        tableEdit={tableEdit}
        onApplyFormat={applyTextFormat}
        onApplyListFormat={applyTextListFormat}
        activeListType={activeListType}
        onCopyTextStyle={copyTextStyle}
        onPasteTextStyle={pasteTextStyle}
        hasCopiedTextStyle={!!copiedTextStyle}
        onClearTextFormatting={clearTextFormatting}
        onApplyProjectTextStyle={applyProjectTextStyle}
        onRemoveFrameContent={removeFrameContent}
        croppingItemId={croppingItemId}
        croppingNaturalSize={(() => {
          const cropItem = items.find((it) => it.id === croppingItemId);
          return cropItem ? { width: cropItem.naturalWidth, height: cropItem.naturalHeight } : null;
        })()}
        onEnterCropMode={enterCropMode}
        onCropCommit={commitCropChange}
        onZoomLiveChange={(itemId, zoom) => {
          // Zoom only applies to a frame's focal-crop content window — the
          // rect crop model standalone images use has no zoom concept.
          const item = itemsRef.current.find((it) => it.id === itemId);
          if (item) liveCropChange(itemId, { ...normalizeFocalCrop(item.crop), zoom });
        }}
        onZoomCommit={commitCropGesture}
        onSetCropAspect={setCropModeAspect}
        onApplyCrop={applyCropModeAndCommit}
        onCancelCrop={cancelCropMode}
        onResetCrop={resetCropOnly}
        onEnterImageFillEditMode={enterImageFillEditMode}
        onExitImageFillEditMode={applyImageFillEditModeAndCommit}
        shapeFillOpenRequest={shapeFillOpenRequest}
        onShapeFillRequestHandled={() => setShapeFillOpenRequest(0)}
        onLiveAdjustments={liveAdjustmentsChange}
        onCommitAdjustments={commitAdjustmentsGesture}
        onRestoreOriginalRatio={restoreOriginalAspectRatio}
        onResetImageEdits={resetImageEdits}
        fadeEditItemId={fadeEditItemId}
        onLiveFade={liveFadeChange}
        onCommitFade={commitFadeGesture}
        onEnterFadeMode={enterFadeMode}
        grabItEditItemId={grabItEditItemId}
        onToggleGrabItMode={toggleGrabItMode}
        grabIt={grabIt}
        onDoneGrabIt={exitGrabItMode}
        onBulkFlip={bulkFlipSelection}
        onBulkFilterPreset={(ids, adjustments) => updateItems(ids, { adjustments })}
        unit={activeUnit}
        onTransformBounds={applyMultiSelectionTransform}
        onApplyBrandColorField={applyBrandColorField}
        onDetachBrandColorField={detachBrandColorField}
        onApplyObjectStyle={applyObjectStyleToSelection}
        onCreateObjectStyleFromSelection={createObjectStyleFromSelection}
        onDetachObjectStyle={detachObjectStyleFromSelection}
        onApplyImageStyle={applyImageStyleToSelection}
        onCreateImageStyleFromSelection={createImageStyleFromSelection}
        onDetachImageStyle={detachImageStyleFromSelection}
        onApplyTypographyStyle={applyTypographyStyleToSelection}
        onCreateTypographyFromSelection={createTypographyStyleFromSelection}
        onUpdateTypographyFromSelection={updateTypographyStyleFromSelection}
        onDetachTypographyStyle={detachTypographyStyleFromSelection}
        animationPanelOpen={animationPanelOpen}
        onToggleAnimationPanel={() => setAnimationPanelOpen((v) => !v)}
        hasAnimations={selectedItems.some((it) => it.animations?.length || it.motionPath)}
      />
  );

  return (
    <RecentColorsProvider>
    <DocumentColorsProvider items={items}>
    <div
      className="flex h-dvh flex-col overflow-hidden bg-gray-100 text-gray-900"
      style={{
        paddingTop: "var(--safe-top)",
        paddingBottom: "var(--safe-bottom)",
        paddingLeft: "var(--safe-left)",
        paddingRight: "var(--safe-right)",
      }}
    >
      {editorMode === "template" && templateSession ? (
        <AdminTemplateEditorToolbar
          templateName={templateSession.templateName}
          onNameChange={templateSession.onNameChange}
          saveStatus={saveStatus.status}
          canUndo={historyCanUndo(historyState)}
          onUndo={undo}
          undoLabel={undoLabel(historyState)}
          canRedo={historyCanRedo(historyState)}
          onRedo={redo}
          redoLabel={redoLabel(historyState)}
          onPreview={handleTemplatePreview}
          onSaveDraft={handleTemplateSaveDraft}
          onSaveAndPublish={handleTemplateSaveAndPublish}
          onCancel={handleTemplateCancel}
          onOpenSettings={templateSession.onOpenSettings}
          publishing={isPublishing}
        />
      ) : (
      <TopNavBar
        projectName={projectName}
        onProjectNameChange={setProjectName}
        canUndo={historyCanUndo(historyState)}
        onUndo={undo}
        undoLabel={undoLabel(historyState)}
        canRedo={historyCanRedo(historyState)}
        onRedo={redo}
        redoLabel={redoLabel(historyState)}
        onSave={saveNow}
        saveStatus={saveStatus.status}
        lastSavedAt={saveStatus.lastSavedAt}
        saveError={saveStatus.lastError}
        storageWarning={storageWarning}
        onRetrySave={retrySave}
        onOpenRecoveryCenter={openRecoveryCenter}
        onOpenVersionHistory={openVersionHistory}
        onOpenTemplateBrowser={openTemplateBrowser}
        onOpenSaveAsTemplate={openSaveAsTemplateDialog}
        onSaveProject={handleSaveProject}
        onSaveProjectAsNew={handleSaveProjectAsNew}
        hasSavedProject={Boolean(savedProjectId)}
        onOpenBrandManager={() => setIsBrandManagerOpen(true)}
        onSaveSelectionAsSection={saveSelectionAsReusableSection}
        onSaveActivePageAsReusable={() => savePageAsReusable(activePageId)}
        hasSelection={selectedIds.length > 0}
        onOpenProjectSafety={openProjectSafety}
        onExportProject={exportProject}
        onImportProject={openImportDialog}
        onOpenExport={() => openExportDialog(null)}
        showMockupPreview={hasAnyMockupPage(pages)}
        onOpenMockupPreview={() => setIsMockupPreviewOpen(true)}
        showPreview={isGarmentPreviewPage(activePage)}
        onOpenPreview={() => setIsPreviewOpen(true)}
        onShareDesign={shareDesign}
        onOpenHome={() => setShowHomePage(true)}
        onPrint={handlePrint}
        onExportPng={() => openExportDialog("png")}
        onExportJpeg={() => openExportDialog("jpeg")}
        onExportPdf={() => openExportDialog("pdf")}
        onExportSvg={() => openExportDialog("svg")}
        onOpenExportAnimation={() => !requireAccount() && setIsExportAnimationOpen(true)}
        onCopy={copySelection}
        onPaste={pasteFromSystemClipboard}
        onDuplicate={duplicateSelection}
        onDelete={removeSelection}
        onSelectAll={selectAll}
        showGrid={activePage.grid.visible}
        onToggleGrid={() => toggleActivePagePrecisionVisible("grid")}
        showMargins={activePage.margins.visible}
        onToggleMargins={() => toggleActivePagePrecisionVisible("margins")}
        showBleed={activePage.bleed.visible}
        onToggleBleed={() => toggleActivePagePrecisionVisible("bleed")}
        snapToGuides={snapToGuides}
        onToggleSnapToGuides={() => setSnapToGuides((v) => !v)}
        onClearGuides={clearGuides}
        showRulers={precisionPrefs.showRulers}
        onToggleRulers={() => setPrecisionPrefs((prev) => ({ ...prev, showRulers: !prev.showRulers }))}
        showGuides={precisionPrefs.showGuides}
        onToggleGuidesVisible={() => setPrecisionPrefs((prev) => ({ ...prev, showGuides: !prev.showGuides }))}
        guidesLocked={guides.length > 0 && guides.every((g) => g.locked)}
        onToggleLockAllGuides={toggleAllGuidesLockedOnPage}
        snapEnabled={precisionPrefs.snapToObjects || precisionPrefs.snapToGuides || precisionPrefs.snapToGrid || precisionPrefs.snapToPage}
        onToggleSnap={() =>
          setPrecisionPrefs((prev) => {
            const next = !(prev.snapToObjects || prev.snapToGuides || prev.snapToGrid || prev.snapToPage);
            return { ...prev, snapToObjects: next, snapToPage: next, snapToMargins: next, snapToLayoutGrid: next, snapToEqualSpacing: next };
          })
        }
        showSmartGuides={precisionPrefs.showSmartGuides}
        onToggleSmartGuides={() => setPrecisionPrefs((prev) => ({ ...prev, showSmartGuides: !prev.showSmartGuides }))}
        showSafeArea={activePage.safeArea.visible}
        onToggleSafeArea={() => toggleActivePagePrecisionVisible("safeArea")}
        showLayoutGrid={activePage.layoutGrid.visible}
        onToggleLayoutGrid={() => toggleActivePagePrecisionVisible("layoutGrid")}
        onOpenGuideManager={() => setIsGuideManagerOpen(true)}
        onOpenPrecisionSettings={() => setIsPrecisionSettingsOpen(true)}
        onResetPrecisionView={resetPrecisionView}
        pageNavigation={precisionPrefs.pageNavigation}
        onPageNavigationChange={(mode) => setPrecisionPrefs((prev) => ({ ...prev, pageNavigation: mode }))}
        onZoomIn={() => workspaceRef.current?.zoomIn()}
        onZoomOut={() => workspaceRef.current?.zoomOut()}
        onResetZoom={handleFitToScreen}
        onOpenResize={() => setIsResizeOpen(true)}
        onOpenPricing={openPricing}
        onOpenPersonalization={() => !requireAccount() && setIsPersonalizationOpen(true)}
        onOpenPersonalizationDashboard={() => !requireAccount() && setIsPersonalizationDashboardOpen(true)}
      />
      )}

      {!templateSession && (
        <PlanStatusBanner
          canEdit={canEdit}
          isTrialing={isTrialing}
          currentPeriodEnd={currentPeriodEnd}
          onOpenPricing={openPricing}
        />
      )}

      {!isPhone && propertiesToolbarElement}

      <main className="flex flex-1 overflow-hidden">
        <LeftSidebar
          activeSection={activeSidebarSection}
          onSectionChange={(key) => (key === "templates" ? openTemplateBrowser() : setActiveSidebarSection(key))}
          tier={breakpoint.tier}
        >
          {activeSidebarSection === "uploads" && (
            <UploadsPanel
              onUploadFile={uploadFileToLibrary}
              onAddFromAsset={addAndCloseIfCompact((assetId) => addImageItem(assetId))}
              onRemoveAsset={removeAssetFromLibrary}
              usedAssetIds={usedAssetIds}
            />
          )}
          {activeSidebarSection === "text" && <TextPanel onAddPreset={addAndCloseIfCompact((key) => addText(key))} />}
          {activeSidebarSection === "brush" && (
            <BrushPanel
              color={brushColor}
              onColorChange={setBrushColor}
              size={brushSize}
              onSizeChange={setBrushSize}
              mode={brushMode}
              onModeChange={setBrushMode}
              onPickColor={activateEyedropper}
              isPicking={isEyedropperActive}
            />
          )}
          {activeSidebarSection === "elements" && (
            <ElementsPanel
              onAddShape={addAndCloseIfCompact(addShape)}
              onAddLine={addAndCloseIfCompact(addLine)}
              onAddFrame={addAndCloseIfCompact(addFrame)}
              onAddChart={addAndCloseIfCompact(addChart)}
              onAddTable={addAndCloseIfCompact(addTable)}
              onAddElement={addAndCloseIfCompact((entry) => addElementItem(entry))}
            />
          )}
          {activeSidebarSection === "icons" && <IconsPanel onAddIcon={addAndCloseIfCompact(addIcon)} />}
          {activeSidebarSection === "illustrations" && (
            <IllustrationsPanel
              onRegisterAsset={(file, options) => uploadFileToLibrary(file, options)}
              onAddToCanvas={addAndCloseIfCompact((assetId) => addImageItem(assetId))}
              onStatus={(message) => {
                setStatus(message);
                window.setTimeout(() => setStatus(""), 3000);
              }}
            />
          )}
          {activeSidebarSection === "backgrounds" && (
            <BackgroundsPanel
              background={background}
              onBackgroundChange={(color) => updatePageBackground(activePageId, color)}
              backgroundStyleRef={activePage?.backgroundStyleRef}
              onApplyBrandBackgroundStyle={(styleId) => applyBrandBackgroundStyle(activePageId, styleId)}
            />
          )}
          {activeSidebarSection === "brand" && (
            <BrandPanel
              selectedItems={selectedItems}
              items={items}
              pages={pages}
              onOpenManager={() => setIsBrandManagerOpen(true)}
              onInsertLogo={addAndCloseIfCompact(insertBrandLogo)}
              onUploadLogo={uploadLogoToBrandKit}
              onApplyTypography={(styleId) => applyTypographyStyleToSelection(selectedItems[0]?.id, styleId)}
              onCreateTypographyFromSelection={() => createTypographyStyleFromSelection(selectedItems[0]?.id)}
              onApplyObjectStyle={(styleId) => applyObjectStyleToSelection(selectedItems[0]?.id, styleId)}
              onCreateObjectStyleFromSelection={() => createObjectStyleFromSelection(selectedItems[0]?.id)}
              onApplyImageStyle={(styleId) => applyImageStyleToSelection(selectedItems[0]?.id, styleId)}
              onCreateImageStyleFromSelection={() => createImageStyleFromSelection(selectedItems[0]?.id)}
              onApplyBackgroundStyle={(styleId) => applyBrandBackgroundStyle(activePageId, styleId)}
              onOpenThemeDialog={() => setIsThemeDialogOpen(true)}
              onOpenReplaceColors={() => setIsReplaceColorsOpen(true)}
              onOpenReplaceFonts={() => setIsReplaceFontsOpen(true)}
              onOpenBrandAudit={() => setIsBrandAuditOpen(true)}
            />
          )}
          {activeSidebarSection === "layers" && (
            <LayersPanel
              items={items}
              activePageId={activePageId}
              pages={pages}
              selectedIds={selectedIds}
              onSetSelectedIds={setSelectedIds}
              onRename={renameItem}
              onToggleHidden={toggleItemHidden}
              onToggleLocked={toggleItemLocked}
              onReorder={(draggedIds, targetId, position) =>
                commit((prev) => reorderLayerItems(prev, draggedIds, targetId, position), {
                  type: "reorder-layer",
                  label: "Reorder layer",
                  itemIds: draggedIds,
                })
              }
              onGroup={groupSelection}
              onUngroup={ungroupSelection}
              onDuplicate={duplicateSelection}
              onDelete={removeSelection}
              onCopy={copySelection}
              onCut={cutSelection}
              onReorderAction={reorderSelection}
              onMoveToPage={moveItemToPage}
            />
          )}
          {activeSidebarSection === "pages" && (
            <PagesPanel
              pages={pages}
              items={items}
              activePageId={activePageId}
              onActivate={activatePage}
              onAdd={() => addPage()}
              onDuplicate={duplicatePage}
              onDelete={deletePage}
              onRename={renamePage}
              onReorder={(draggedId, targetId) => {
                const fromIndex = pages.findIndex((p) => p.id === draggedId);
                const toIndex = pages.findIndex((p) => p.id === targetId);
                if (fromIndex === -1 || toIndex === -1) return;
                commitPages(
                  (prev) => {
                    const next = [...prev];
                    const [moved] = next.splice(fromIndex, 1);
                    next.splice(toIndex, 0, moved);
                    return next;
                  },
                  { type: "reorder-page", label: "Reorder page", pageIds: [draggedId] }
                );
              }}
              onMoveUp={movePageUp}
              onMoveDown={movePageDown}
              onMoveToStart={movePageToStart}
              onMoveToEnd={movePageToEnd}
              onBackgroundChange={updatePageBackground}
              onOpenResize={(pageId) => {
                if (pageId !== activePageId) activatePage(pageId);
                setIsResizeOpen(true);
              }}
              onSetDuration={setPageDuration}
              onSetTransition={setPageTransition}
              onApplyDurationToAll={applyDurationToAllPages}
              onApplyTransitionToAll={applyTransitionToAllPages}
              pageNumbers={pageNumbers}
              onChangePageNumbers={setPageNumbers}
            />
          )}
          {activeSidebarSection === "projects" && editorMode === "workspace" && (
            <ProjectsPanel
              projects={savedProjects}
              activeProjectId={savedProjectId}
              onSaveProject={handleSaveProject}
              onSaveProjectAsNew={handleSaveProjectAsNew}
              onOpen={handleOpenSavedProject}
              onRename={handleRenameSavedProjectAction}
              onDelete={handleDeleteSavedProjectAction}
            />
          )}
          {activeSidebarSection === "tools" && (
            <ToolsPanel
              onAddChart={addAndCloseIfCompact(addChart)}
              onAddTable={addAndCloseIfCompact(addTable)}
              onAddQrCode={addAndCloseIfCompact(addQrCode)}
              onAddBarcode={addAndCloseIfCompact(addBarcode)}
            />
          )}
          {activeSidebarSection &&
            !["uploads", "text", "brush", "elements", "icons", "illustrations", "backgrounds", "layers", "pages", "brand", "tools", MOBILE_ADD_KEY].includes(
              activeSidebarSection
            ) &&
            !(activeSidebarSection === "projects" && editorMode === "workspace") && (
              <ComingSoonPanel title={SECTIONS.find((section) => section.key === activeSidebarSection)?.label} />
            )}
        </LeftSidebar>

        <div className="relative flex flex-1 flex-col overflow-hidden">
          {cardProject && !templateSession && (
            <CardPanelBar
              card={cardProject}
              activePageId={activePageId}
              onActivatePanel={activatePage}
              onOpenPreview={() => setIsCardPreviewOpen(true)}
              onOpenPrint={() => setIsCardPrintOpen(true)}
              compact={isPhone}
            />
          )}
          {labelSheet && !templateSession && (
            <LabelSheetBar
              sheet={labelSheet}
              activeLabelIndex={activeLabelIndex}
              onSetMode={setLabelMode}
              onFillAll={fillAllLabelsFromActive}
              onClearAll={clearAllLabelsAction}
              onOpenPrint={() => setIsLabelPrintOpen(true)}
              mapOpen={isLabelMapOpen}
              onToggleMap={() => setIsLabelMapOpen((open) => !open)}
              compact={isPhone}
            />
          )}
          <div className="relative flex flex-1 overflow-hidden">
            {status && (
              <div className="absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-2 text-sm text-white shadow-lg">
                {status}
              </div>
            )}

            <Workspace
              ref={workspaceRef}
              pages={pages}
              items={items}
              activePageId={activePageId}
              onActivatePage={activatePage}
              scale={scale}
              onScaleChange={setScale}
              onManualInteraction={() => setHasManualZoomOrPan(true)}
              isSpaceDown={isSpaceDown}
              renderActivePage={renderActivePage}
              pageNumbers={pageNumbers}
              pageNavigation={precisionPrefs.pageNavigation}
              // Rulers are editor chrome, not part of the page/canvas-frame —
              // Workspace positions them around the workspace viewport itself.
              // Phase 12 spec §46: an actively-playing preview excludes
              // rulers too; on narrow viewports there isn't room for the
              // gutters, so they auto-hide there without touching the
              // underlying preference (it reapplies once space allows).
              showRulers={precisionPrefs.showRulers && !isPreviewPlaying && !isCompact}
              unit={activeUnit}
              cursorContentPos={cursorPos}
              onGuideDragStart={beginGuideDrag}
              selectionExtent={
                selectedBoundsContent
                  ? {
                      horizontal: { start: selectedBoundsContent.left, end: selectedBoundsContent.right },
                      vertical: { start: selectedBoundsContent.top, end: selectedBoundsContent.bottom },
                    }
                  : null
              }
            />

            <PageStrip
              pages={pages}
              items={items}
              activePageId={activePageId}
              onActivatePage={activatePage}
              open={pageStripOpen && !isEditingCanvas}
              onToggle={() => {
                if (pageStripOpen && !isEditingCanvas) {
                  setPageStripOpen(false);
                  return;
                }
                // Opening it ends a plain selection / Edit panel first, since
                // the strip only shows while the canvas isn't being edited.
                if (editingTextId || croppingItemId || imageFillEditItemId || fadeEditItemId || grabItEditItemId) return;
                setSelectedIds([]);
                setMobileEditOpen(false);
                setPageStripOpen(true);
              }}
            />

            {labelSheet && !templateSession && isLabelMapOpen && !isPhone && (
              <LabelSheetNavigator
                sheet={labelSheet}
                pages={pages}
                items={items}
                activePageId={activePageId}
                onSelectLabel={selectLabel}
                onAddLabel={addLabel}
                onUpdateSettings={updateLabelSettings}
                onClose={() => setIsLabelMapOpen(false)}
              />
            )}

            {animationPanelOpen && selectedItems.length >= 1 && (
              <AnimationPanel
                selectedItems={selectedItems}
                page={activePage}
                reducedMotion={reducedMotion}
                onClose={() => {
                  // Closing the panel must always return the canvas to its
                  // normal editable state — leaving playback running with
                  // no visible Stop control would strand the user unable
                  // to select/drag/edit until the animation finishes on
                  // its own.
                  stopPagePreview();
                  setAnimationPanelOpen(false);
                }}
                onApply={applyAnimation}
                onApplyToSelection={applyAnimationToSelection}
                onRemove={removeAnimation}
                onRemoveStage={removeAnimationStage}
                onRemoveAll={removeAllItemAnimations}
                onRemoveAllFromSelection={removeAllAnimationsFromSelection}
                onUpdateTiming={updateAnimationTiming}
                onSetMotionPath={setItemMotionPath}
                onRemoveMotionPath={removeItemMotionPath}
                previewTimeMs={previewTimeMs}
                isPreviewPlaying={isPreviewPlaying}
                onPreviewSeek={seekPagePreview}
                onPreviewPlay={playPagePreview}
                onPreviewPause={pausePagePreview}
                reducedMotionOverride={reducedMotionOverride}
                onSetReducedMotionOverride={setReducedMotionOverride}
              />
            )}
          </div>

          {timelineOpen && (
            <Timeline
              items={items}
              page={activePage}
              selectedIds={selectedIds}
              onSelectIds={setSelectedIds}
              timeMs={previewTimeMs}
              isPlaying={isPreviewPlaying}
              onPlay={playPagePreview}
              onPause={pausePagePreview}
              onStop={stopPagePreview}
              onSeek={seekPagePreview}
              onUpdateAnimation={updateAnimationTiming}
              onRemoveClip={removeAnimation}
              onDuplicateClip={(itemId, animationId) => {
                const item = itemsRef.current.find((it) => it.id === itemId);
                const anim = item?.animations?.find((a) => a.id === animationId);
                if (!item || !anim) return;
                applyAnimation(itemId, anim.stage, anim.presetId, { ...anim, startTime: anim.startTime + anim.duration + 100 });
              }}
              onClose={() => {
                stopPagePreview();
                setTimelineOpen(false);
              }}
              onFitDuration={() => fitPageDurationToContent(activePageId)}
              onClearPage={() => removeAllAnimationsFromPage(activePageId)}
            />
          )}
        </div>
      </main>

      {isPhone && (mobileEditOpen || editingTextId || croppingItemId || imageFillEditItemId || fadeEditItemId || grabItEditItemId) && (
        <div className="phone-panel-enter shrink-0">{propertiesToolbarElement}</div>
      )}

      {isPhone && (
        <>
          <MobileBottomBar
            activeSection={activeSidebarSection}
            onSectionChange={(key) => {
              setMobileViewOpen(false);
              if (key) setMobileEditOpen(false);
              setActiveSidebarSection(key);
            }}
            editOpen={mobileEditOpen}
            onToggleEdit={() => {
              setActiveSidebarSection(null);
              setMobileViewOpen(false);
              mobileEditForCanvasRef.current = !mobileEditOpen && !hasSelection;
              setMobileEditOpen((v) => !v);
            }}
            hasSelection={hasSelection}
            viewOpen={mobileViewOpen}
            onToggleView={() => {
              setActiveSidebarSection(null);
              setMobileEditOpen(false);
              setMobileViewOpen((v) => !v);
            }}
          />
          <MobileViewSheet
            isOpen={mobileViewOpen}
            onClose={() => setMobileViewOpen(false)}
            activePage={activePage}
            unit={activeUnit}
            onUnitChange={(nextUnit) => setPreferredUnit(nextUnit)}
            viewportScale={scale}
            onZoomTo={(value) => workspaceRef.current?.zoomTo(value)}
            onZoomIn={() => workspaceRef.current?.zoomIn()}
            onZoomOut={() => workspaceRef.current?.zoomOut()}
            onFitToScreen={handleFitToScreen}
            timelineOpen={timelineOpen}
            onToggleTimeline={() => setTimelineOpen((v) => !v)}
            onOpenPresentation={() => setIsPresenting(true)}
          />
        </>
      )}

      {!isPhone && (
        <StatusBar
          pages={pages}
          activePageId={activePageId}
          activePage={activePage}
          onActivatePage={activatePage}
          onPrevPage={goToPrevPage}
          onNextPage={goToNextPage}
          onAddPage={() => addPage()}
          onDuplicatePage={duplicatePage}
          onDeletePage={deletePage}
          onRenamePage={renamePage}
          onMovePageUp={movePageUp}
          onMovePageDown={movePageDown}
          cursorPos={cursorPos}
          selectedBounds={selectedBoundsContent}
          viewportScale={scale}
          onZoomTo={(value) => workspaceRef.current?.zoomTo(value)}
          onZoomIn={() => workspaceRef.current?.zoomIn()}
          onZoomOut={() => workspaceRef.current?.zoomOut()}
          onFitToScreen={handleFitToScreen}
          items={pageItems}
          selectedIds={selectedIds}
          onSelectLayer={handleSelect}
          onToggleHidden={toggleItemHidden}
          onToggleLocked={toggleItemLocked}
          onRenameLayer={renameItem}
          onReorderLayer={(draggedId, targetId, position) =>
            commit((prev) => reorderLayerItems(prev, [draggedId], targetId, position), {
              type: "reorder-layer",
              label: "Reorder layer",
              itemIds: [draggedId],
            })
          }
          unit={activeUnit}
          onUnitChange={(nextUnit) => setPreferredUnit(nextUnit)}
          timelineOpen={timelineOpen}
          onToggleTimeline={() => setTimelineOpen((v) => !v)}
          onOpenPresentation={() => setIsPresenting(true)}
        />
      )}

      {isPresenting && (
        <PresentationMode
          pages={pages}
          items={items}
          presentationSettings={presentationSettings}
          reducedMotion={reducedMotion}
          onUpdatePresentationSettings={updatePresentationSettings}
          initialPageId={activePageId}
          onExit={() => setIsPresenting(false)}
        />
      )}

      <ExportAnimationDialog
        isOpen={isExportAnimationOpen}
        onClose={() => setIsExportAnimationOpen(false)}
        pages={pages}
        items={items}
        activePageId={activePageId}
        projectName={projectName}
        reducedMotion={reducedMotion}
      />

      <ResizeModal
        isOpen={isResizeOpen}
        onClose={() => setIsResizeOpen(false)}
        currentWidth={activePage.width}
        currentHeight={activePage.height}
        onApply={resizeActivePage}
        unit={activeUnit}
        onUnitChange={setPreferredUnit}
      />

      <PricingModal
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        onLearnMoreBusiness={() => {
          setIsPricingOpen(false);
          setIsBusinessInfoOpen(true);
        }}
      />

      <BusinessInfoPage isOpen={isBusinessInfoOpen} onClose={() => setIsBusinessInfoOpen(false)} />

      {!templateSession && (
        <>
          <PersonalizationPanel
            isOpen={isPersonalizationOpen}
            onClose={() => setIsPersonalizationOpen(false)}
            uid={user?.uid}
            isBusiness={hasBusinessPersonalization}
            businessBlockedReason={personalizationBlockedReason}
            onOpenPricing={openPricing}
            items={items}
            pages={pages}
            selectedIds={selectedIds}
            projectKey={projectKey}
            projectName={projectName}
            onUpdateItemFields={updatePersonalizationFields}
            onSelectItem={selectPersonalizationItem}
            onOpenDashboard={() => setIsPersonalizationDashboardOpen(true)}
          />
          <PersonalizationDashboard
            isOpen={isPersonalizationDashboardOpen}
            onClose={() => setIsPersonalizationDashboardOpen(false)}
            uid={user?.uid}
            isBusiness={hasBusinessPersonalization}
            onOpenPricing={openPricing}
          />
        </>
      )}

      <AccountRequiredDialog
        isOpen={isAccountRequiredOpen}
        onClose={() => setIsAccountRequiredOpen(false)}
        onSignUp={handleGuestSignUp}
        onLogIn={handleGuestLogIn}
      />

      <ChartDataEditor
        isOpen={!!editingChartId}
        item={items.find((it) => it.id === editingChartId) || null}
        onClose={() => setEditingChartId(null)}
        onChange={(changes) => updateItem(editingChartId, changes)}
      />

      <GuideManagerDialog
        isOpen={isGuideManagerOpen}
        onClose={() => setIsGuideManagerOpen(false)}
        guides={guides}
        pages={pages}
        activePageId={activePageId}
        unit={activeUnit}
        onAdd={addGuideNumeric}
        onUpdate={updateGuide}
        onDelete={deleteGuide}
        onClearPage={clearPageGuides}
        onClearAll={clearGuides}
      />

      <PrecisionSettingsDialog
        isOpen={isPrecisionSettingsOpen}
        onClose={() => setIsPrecisionSettingsOpen(false)}
        prefs={precisionPrefs}
        onUpdatePrefs={(partial) => setPrecisionPrefs((prev) => normalizePrecisionPrefs({ ...prev, ...partial }))}
        page={activePage}
        pageWidth={activePage.width}
        pageHeight={activePage.height}
        onUpdateGrid={(changes) => updateActivePagePrecision("grid", changes, "Change grid settings")}
        onUpdateMargins={(changes) => updateActivePagePrecision("margins", changes, "Change margins")}
        onUpdateSafeArea={(changes) => updateActivePagePrecision("safeArea", changes, "Change safe area")}
        onUpdateBleed={(changes) => updateActivePagePrecision("bleed", changes, "Change bleed")}
        onUpdateLayoutGrid={(changes) => updateActivePagePrecision("layoutGrid", changes, "Change layout grid")}
        onUpdateBaselineGrid={(changes) => updateActivePagePrecision("baselineGrid", changes, "Change baseline grid")}
        onResetView={resetPrecisionView}
      />

      <RecoveryDialog
        isOpen={!!recoveryOffer}
        recoverySummary={recoverySummaryForDialog}
        savedSummary={savedSummaryForDialog}
        reason={recoveryOffer?.reason}
        crashDiagnostic={crashDiagnostic}
        onRecover={() => recoveryOffer && handleRecoverLatest(recoveryOffer.snapshot)}
        onOpenSaved={handleOpenSavedVersion}
        onDelete={handleDeleteRecoveryOffer}
      />

      <RecoveryCenter
        isOpen={isRecoveryCenterOpen}
        onClose={() => setIsRecoveryCenterOpen(false)}
        saveStatus={saveStatus.status}
        lastSavedAt={saveStatus.lastSavedAt}
        snapshots={recoverySnapshots}
        onRestore={handleRestoreFromCenter}
        onDelete={handleDeleteFromCenter}
        onDeleteAllUnprotected={handleDeleteAllUnprotectedFromCenter}
        onCreateManualSnapshot={handleCreateManualSnapshotFromCenter}
      />

      <ExportProjectDialog
        isOpen={exportDialogStage !== null}
        stage={exportDialogStage}
        error={exportError}
        onClose={() => setExportDialogStage(null)}
      />

      <ExportDialog
        isOpen={isExportDialogOpen}
        onClose={() => setIsExportDialogOpen(false)}
        pages={pages}
        activePageId={activePageId}
        items={items}
        projectName={projectName}
        initialFormat={exportDialogFormat}
        resolveWatermark={resolveWatermark}
        freeProjectStatus={freeProjectStatus}
        onUpgrade={openPricing}
        onFlushBeforeExport={() => {
          if (editingTextIdRef.current) exitTextEdit();
    if (editingTableIdRef.current) exitTableEditMode();
          autosaveRef.current.flush();
        }}
        onCreateVersionBeforeExport={() => createAutoMilestone("before-export")}
        buildProjectPackage={buildEditablePdfPackage}
      />

      <MockupPreviewDialog
        isOpen={isMockupPreviewOpen}
        onClose={() => setIsMockupPreviewOpen(false)}
        pages={pages}
        items={items}
      />

      <PrintSettingsDialog
        isOpen={isCardPrintOpen && !!cardProject}
        onClose={() => setIsCardPrintOpen(false)}
        card={cardProject}
        pages={pages}
        items={cardDialogItems || items}
        projectName={projectName}
        resolveWatermark={resolveWatermark}
        freeProjectStatus={freeProjectStatus}
        onUpgrade={openPricing}
        onUpdateSettings={updateCardSettings}
        onBeforeExport={() => {
          if (editingTextIdRef.current) exitTextEdit();
          if (editingTableIdRef.current) exitTableEditMode();
          autosaveRef.current.flush();
        }}
      />

      <LabelPrintDialog
        isOpen={isLabelPrintOpen && !!labelSheet}
        onClose={() => setIsLabelPrintOpen(false)}
        sheet={labelSheet}
        pages={pages}
        items={labelDialogItems || items}
        projectName={projectName}
        resolveWatermark={resolveWatermark}
        freeProjectStatus={freeProjectStatus}
        onUpgrade={openPricing}
        onUpdateSettings={updateLabelSettings}
        onBeforeExport={() => {
          if (editingTextIdRef.current) exitTextEdit();
          if (editingTableIdRef.current) exitTableEditMode();
          autosaveRef.current.flush();
        }}
      />

      <LabelTemplatePicker isOpen={isLabelPickerOpen} onClose={() => setIsLabelPickerOpen(false)} onCreate={createLabelSheet} />

      <CardPreviewDialog
        isOpen={isCardPreviewOpen && !!cardProject}
        onClose={() => setIsCardPreviewOpen(false)}
        card={cardProject}
        items={cardDialogItems || items}
      />

      <PreviewDialog
        isOpen={isPreviewOpen && isGarmentPreviewPage(activePage)}
        onClose={() => setIsPreviewOpen(false)}
        pages={pages}
        items={items}
        activePageId={activePageId}
        onSaveToUploads={uploadFileToLibrary}
      />

      <ImportProjectDialog
        isOpen={isImportDialogOpen}
        onClose={closeImportDialog}
        onFileSelected={handleImportFileSelected}
        onOpenAsNew={() => finalizeImport(false)}
        onReplaceCurrent={() => finalizeImport(true)}
        preview={importPreview}
        stage={importStage}
        error={importError}
        importProgress={importProgress}
      />

      <VersionHistoryPanel
        isOpen={isVersionHistoryOpen}
        onClose={() => setIsVersionHistoryOpen(false)}
        versions={versions}
        currentSummary={currentProjectSummary}
        onCreateVersion={handleCreateManualVersion}
        onRestore={handleRestoreVersionAction}
        onRename={handleRenameVersionAction}
        onDelete={handleDeleteVersionAction}
      />

      <ProjectSafetyPanel
        isOpen={isProjectSafetyOpen}
        onClose={() => setIsProjectSafetyOpen(false)}
        saveStatus={saveStatus.status}
        lastSavedAt={saveStatus.lastSavedAt}
        saveRevision={saveStatus.revision}
        schemaVersion={PROJECT_SCHEMA_VERSION}
        recoverySnapshotCount={recoverySnapshots.length}
        versionCount={versions.length}
        latestManualVersionAt={versions.find((v) => v.type === "manual")?.createdAt || null}
        missingAssetCount={currentMissingAssetCount}
        unusedAssetInfo={unusedAssetInfo}
        storageEstimate={storageEstimate}
        validationReport={validationReport}
        isValidating={isValidating}
        isCleaning={isCleaning}
        onRetrySave={retrySave}
        onValidateProject={handleValidateProject}
        onApplyRepairs={handleApplyRepairs}
        onCheckUnusedAssets={handleCheckUnusedAssets}
        onDeleteUnusedAssets={handleDeleteUnusedAssets}
        onRebuildThumbnails={handleRebuildThumbnails}
      />

      <TemplateBrowser
        isOpen={isTemplateBrowserOpen}
        onClose={() => setIsTemplateBrowserOpen(false)}
        templates={templateSummaries}
        reusablePages={reusablePages}
        reusableSections={reusableSections}
        onSelectTemplate={handleSelectTemplate}
        onToggleFavorite={handleToggleTemplateFavorite}
        onDeleteTemplate={handleDeleteTemplateAction}
        onDuplicateTemplate={handleDuplicateTemplateAction}
        onCreateBlank={createBlankDesign}
        onCreateGreetingCard={createGreetingCard}
        onCreateLabelSheet={() => setIsLabelPickerOpen(true)}
        onInsertPage={insertReusablePage}
        onDeletePage={handleDeleteReusablePage}
        onInsertSection={insertReusableSection}
        onDeleteSection={handleDeleteReusableSection}
        userTier={subscriptionTier}
        onRequireUpgrade={openPricing}
        unit={activeUnit}
        onUnitChange={setPreferredUnit}
      />

      <TemplatePreviewDialog
        isOpen={!!previewTemplate}
        template={previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        // A template-mode Preview (see handleTemplatePreview above) builds a
        // synthetic record with no `id` — it isn't a saved template, so
        // Use/Favorite/Export don't apply; only Close is meaningful there.
        onUse={() => previewTemplate?.id && useTemplate(previewTemplate.id)}
        onToggleFavorite={() => previewTemplate?.id && handleToggleTemplateFavorite(previewTemplate.id)}
        onExport={() => previewTemplate?.id && handleExportTemplate(previewTemplate.id)}
      />

      <SaveAsTemplateDialog
        isOpen={isSaveAsTemplateOpen}
        onClose={() => setIsSaveAsTemplateOpen(false)}
        onSave={handleSaveAsTemplate}
        previewPage={activePage}
        previewItems={pageItems}
        pageCount={pages.length}
        error={saveTemplateError}
      />

      <ConfirmDeleteTemplateDialog
        isOpen={!!deleteTemplateTarget}
        templateName={deleteTemplateTarget?.name}
        onConfirm={confirmDeleteTemplate}
        onCancel={() => setDeleteTemplateTarget(null)}
      />

      <BrandKitManagerDialog isOpen={isBrandManagerOpen} onClose={() => setIsBrandManagerOpen(false)} items={items} pages={pages} />

      <ThemeApplyDialog
        isOpen={isThemeDialogOpen}
        onClose={() => setIsThemeDialogOpen(false)}
        items={items}
        pages={pages}
        activePageId={activePageId}
        selectedPageIds={[activePageId]}
        selectedItemIds={selectedIds}
        onApplyTheme={applyBrandTheme}
      />

      <ReplaceColorsDialog
        isOpen={isReplaceColorsOpen}
        onClose={() => setIsReplaceColorsOpen(false)}
        items={items}
        pages={pages}
        activePageId={activePageId}
        selectedPageIds={[activePageId]}
        onReplace={applyBrandColorReplacement}
      />

      <ReplaceFontsDialog
        isOpen={isReplaceFontsOpen}
        onClose={() => setIsReplaceFontsOpen(false)}
        items={items}
        activePageId={activePageId}
        selectedPageIds={[activePageId]}
        onReplace={applyBrandFontReplacement}
      />

      <BrandAuditDialog
        isOpen={isBrandAuditOpen}
        onClose={() => setIsBrandAuditOpen(false)}
        items={items}
        pages={pages}
        onSelectUsages={selectBrandAuditUsage}
      />
    </div>
    </DocumentColorsProvider>
    </RecentColorsProvider>
  );
}
