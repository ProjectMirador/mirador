import deepmerge from 'deepmerge';
import { buildCanvasesV2, buildCanvasesV3, buildCanvasesV4 } from './build-canvases';

const presentation2Context = ['http:', '', 'iiif.io', 'api', 'presentation', '2', 'context.json'].join('/');
const presentation3Context = ['http:', '', 'iiif.io', 'api', 'presentation', '3', 'context.json'].join('/');
const presentation4Context = ['http:', '', 'iiif.io', 'api', 'presentation', '4', 'context.json'].join('/');

const overwriteArrayMerge = (_destinationArray, sourceArray) => sourceArray;

const resolveCanvasCount = (canvasCount, canvasOverrides) => {
  const overrideIndices = Object.keys(canvasOverrides).map(Number).filter(Number.isFinite);
  return Math.max(canvasCount ?? 1, ...overrideIndices);
};

/**
 * Builds a minimal IIIF Presentation 2 manifest.
 */
export function buildManifestV2({
  canvasCount,
  canvasOverrides = {},
  manifestLogo = '',
  licenseUrl = '',
  canvases = buildCanvasesV2({
    canvasOverrides,
    count: resolveCanvasCount(canvasCount, canvasOverrides),
  }),
  id = ['http:', '', 'example.com', 'manifest'].join('/'),
  ...overrides
} = {}) {
  return deepmerge(
    {
      '@context': presentation2Context,
      '@id': id,
      '@type': 'sc:Manifest',
      label: 'Test Manifest',
      ...(licenseUrl && { license: licenseUrl }),
      attribution: 'must be shown',
      ...(manifestLogo && { logo: { '@id': manifestLogo } }),
      sequences: [{ '@type': 'sc:Sequence', canvases }],
    },
    overrides,
    { arrayMerge: overwriteArrayMerge },
  );
}

/**
 * Builds a minimal IIIF Presentation 3 manifest.
 */
export function buildManifestV3({
  canvasCount,
  canvasOverrides = {},
  manifestLogo = '',
  licenseUrl = '',
  id = ['http:', '', 'example.com', 'manifest'].join('/'),
  items = buildCanvasesV3({
    canvasOverrides,
    count: resolveCanvasCount(canvasCount, canvasOverrides),
  }),
  ...overrides
} = {}) {
  return deepmerge(
    {
      '@context': presentation3Context,
      id,
      ...(manifestLogo && { provider: [{ logo: { id: manifestLogo } }] }),
      items,
      label: { en: ['Test Manifest'] },
      ...(licenseUrl && { rights: licenseUrl }),
      requiredStatement: {
        label: {
          en: ['Attribution'],
        },
        value: {
          en: ['must be shown'],
        },
      },
      type: 'Manifest',
    },
    overrides,
    { arrayMerge: overwriteArrayMerge },
  );
}

/**
 * Builds a minimal IIIF Presentation 4 manifest.
 */
export function buildManifestV4({
  canvasCount,
  canvasOverrides = {},
  id = ['http:', '', 'example.com', 'manifest'].join('/'),
  items = buildCanvasesV4({
    canvasOverrides,
    count: resolveCanvasCount(canvasCount, canvasOverrides),
  }),
  ...overrides
} = {}) {
  return deepmerge(
    {
      '@context': presentation4Context,
      id,
      items,
      label: { en: ['Test Manifest'] },
      type: 'Manifest',
    },
    overrides,
    { arrayMerge: overwriteArrayMerge },
  );
}
