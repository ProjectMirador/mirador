import { act, render, screen } from '@tests/utils/test-utils';
import OpenSeadragon from 'openseadragon';
import deepmerge from 'deepmerge';
import AnnotationsOverlay from '@src/containers/AnnotationsOverlay';
import OpenSeadragonCanvasOverlay from '@src/lib/OpenSeadragonCanvasOverlay';
import settings from '@src/config/settings';
import { buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

vi.mock('@src/lib/OpenSeadragonCanvasOverlay');

const manifest = buildManifestV3({
  items: [{ id: 'http://example.org/canvas/1', type: 'Canvas', height: 1800, width: 1200 }],
});
const canvasId = manifest.items[0].id;

const annotationPage = (items) => ({
  id: 'foo',
  type: 'AnnotationPage',
  items,
});

const lineAnnotation = {
  id: 'http://example.org/identifier/annotation/anno-line',
  type: 'Annotation',
  motivation: 'painting',
  target: `${canvasId}#xywh=100,100,250,20`,
};

/** */
function renderOverlay({
  annotations = [],
  companionWindows = [{ content: 'annotations' }],
  config = {},
  viewer = undefined,
  windowState = {},
} = {}) {
  render(<div data-testid="osd" />);
  const osdViewer = viewer === undefined ? new OpenSeadragon({ element: screen.getByTestId('osd') }) : viewer;
  const annotationsByCanvas = annotations.length
    ? {
        [canvasId]: Object.fromEntries(annotations.map((page) => [page.id, { id: page.id, json: page }])),
      }
    : {};
  const preloadedState = buildMiradorState({
    annotations: annotationsByCanvas,
    config: deepmerge(settings, config),
    windows: [
      {
        companionWindows,
        manifest,
        visibleCanvases: [canvasId],
        ...windowState,
      },
    ],
  });
  const [windowId] = preloadedState.workspace.windowIds;
  const rendered = render(<AnnotationsOverlay viewer={osdViewer} windowId={windowId} />, { preloadedState });

  return { ...rendered, preloadedState, viewer: osdViewer, windowId };
}

const raiseCanvasClick = (viewer, event = {}) => {
  act(() => {
    viewer.raiseEvent('canvas-click', {
      eventSource: { viewport: viewer.viewport },
      position: new OpenSeadragon.Point(101, 101),
      ...event,
    });
  });
};

const raiseUpdateViewport = (viewer) => {
  act(() => viewer.raiseEvent('update-viewport'));
};

/** */
function mockCanvasOverlay() {
  const renderedShapes = [];
  const context2d = {
    fill: (path) => renderedShapes.push({ path, type: 'fill' }),
    // SvgSelector hit-testing uses context2d.isPointInPath (unlike #xywh fragment bounding-box math).
    isPointInPath: () => true,
    restore: vi.fn(),
    save: vi.fn(),
    scale: vi.fn(),
    setLineDash: vi.fn(),
    setTransform: vi.fn(),
    stroke: (path) => renderedShapes.push({ path, strokeStyle: context2d.strokeStyle, type: 'path' }),
    strokeRect: (...rect) => renderedShapes.push({ rect, strokeStyle: context2d.strokeStyle, type: 'rect' }),
    translate: vi.fn(),
  };

  OpenSeadragonCanvasOverlay.mockImplementation(function () {
    return {
      canvasUpdate: (draw) => draw(),
      clear: vi.fn(),
      context2d,
      resize: vi.fn(),
      scale: 0.05,
    };
  });

  return { context2d, renderedShapes };
}

describe('AnnotationsOverlay', () => {
  beforeEach(() => {
    OpenSeadragonCanvasOverlay.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('OpenSeadragon overlay lifecycle', () => {
    it('sets up an OpenSeadragonCanvasOverlay', () => {
      const { preloadedState, rerender, viewer, windowId } = renderOverlay();

      rerender(<AnnotationsOverlay viewer={viewer} windowId={windowId} />, { preloadedState });
      expect(OpenSeadragonCanvasOverlay).toHaveBeenCalledTimes(1);
    });

    it('sets up a listener on update-viewport', () => {
      const { preloadedState, rerender, windowId } = renderOverlay({ viewer: null });
      const viewer = new OpenSeadragon({ element: screen.getByTestId('osd') });
      const mockAddHandler = vi.spyOn(viewer, 'addHandler');

      rerender(<AnnotationsOverlay viewer={viewer} windowId={windowId} />, { preloadedState });
      expect(mockAddHandler).toHaveBeenCalledWith('update-viewport', expect.anything());
    });

    it('sets up canvasUpdate to add annotations to the canvas and forces a redraw', () => {
      const clear = vi.fn();
      const resize = vi.fn();
      const canvasUpdate = vi.fn();

      OpenSeadragonCanvasOverlay.mockImplementation(function () {
        return {
          canvasUpdate,
          clear,
          resize,
        };
      });

      const { preloadedState, rerender, windowId } = renderOverlay({
        annotations: [annotationPage([lineAnnotation])],
        viewer: null,
      });
      const viewer = new OpenSeadragon({ element: screen.getByTestId('osd') });
      const forceRedraw = vi.spyOn(viewer, 'forceRedraw');

      rerender(<AnnotationsOverlay viewer={viewer} windowId={windowId} />, { preloadedState });

      raiseUpdateViewport(viewer);

      expect(clear).toHaveBeenCalled();
      expect(resize).toHaveBeenCalled();
      expect(canvasUpdate).toHaveBeenCalled();
      expect(forceRedraw).toHaveBeenCalled();
    });

    // Regression test for https://github.com
    it('stops responding to update-viewport once unmounted', () => {
      const clear = vi.fn();
      const resize = vi.fn();
      const canvasUpdate = vi.fn();

      OpenSeadragonCanvasOverlay.mockImplementation(function () {
        return {
          canvasUpdate,
          clear,
          resize,
        };
      });

      const { preloadedState, rerender, unmount, windowId } = renderOverlay({ viewer: null });
      const viewer = new OpenSeadragon({ element: screen.getByTestId('osd') });

      rerender(<AnnotationsOverlay viewer={viewer} windowId={windowId} />, { preloadedState });
      unmount();

      // OSD doesn't know the component unmounted -- simulate its animation
      // loop still firing after the fact.
      raiseUpdateViewport(viewer);

      expect(clear).not.toHaveBeenCalled();
      expect(resize).not.toHaveBeenCalled();
      expect(canvasUpdate).not.toHaveBeenCalled();
    });
  });

  describe('annotationsToContext', () => {
    it('converts the annotations to canvas and checks that the canvas is displayed', () => {
      const { context2d, renderedShapes } = mockCanvasOverlay();
      const { viewer } = renderOverlay({
        annotations: [
          annotationPage([
            {
              id: 'http://example.org/identifier/annotation/context-anno',
              type: 'Annotation',
              motivation: 'painting',
              target: `${canvasId}#xywh=10,10,100,200`,
            },
          ]),
        ],
        config: {
          theme: {
            palette: {
              annotations: {
                default: { strokeStyle: 'yellow' },
              },
            },
          },
        },
        windowState: { highlightAllAnnotations: true },
      });

      raiseUpdateViewport(viewer);

      expect(context2d.strokeStyle).toEqual('yellow');
      expect(context2d.lineWidth).toEqual(20);
      expect(renderedShapes).toContainEqual({
        rect: Array.of(10, 10, 100, 200),
        strokeStyle: 'yellow',
        type: 'rect',
      });
    });
  });

  describe('onCanvasClick', () => {
    it('selects the annotation clicked in the canvas', () => {
      const { renderedShapes } = mockCanvasOverlay();
      const { viewer } = renderOverlay({
        annotations: [annotationPage([lineAnnotation])],
      });

      raiseCanvasClick(viewer);
      raiseUpdateViewport(viewer);

      expect(renderedShapes).toContainEqual({
        rect: [100, 100, 250, 20],
        strokeStyle: settings.theme.palette.annotations.selected.strokeStyle,
        type: 'rect',
      });
    });

    it('selects a clicked SVG-selector annotation', () => {
      const { renderedShapes } = mockCanvasOverlay();
      const annotationId = 'http://example.org/identifier/annotation/anno-svg';
      const { viewer } = renderOverlay({
        annotations: [
          annotationPage([
            {
              id: annotationId,
              type: 'Annotation',
              motivation: 'painting',
              target: {
                source: canvasId,
                selector: {
                  type: 'SvgSelector',
                  value: '<svg xmlns="http://w3.org"><rect x="90" y="90" width="300" height="40" /></svg>',
                },
              },
            },
          ]),
        ],
      });

      raiseCanvasClick(viewer);
      raiseUpdateViewport(viewer);

      expect(renderedShapes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            strokeStyle: settings.theme.palette.annotations.selected.strokeStyle,
            type: 'path',
          }),
        ]),
      );
    });

    it('deselects an already-selected annotation when clicked', () => {
      const { renderedShapes } = mockCanvasOverlay();
      const { viewer } = renderOverlay({
        annotations: [annotationPage([lineAnnotation])],
        windowState: { selectedAnnotationId: lineAnnotation.id },
      });

      raiseUpdateViewport(viewer);
      expect(renderedShapes).toContainEqual({
        rect: [100, 100, 250, 20],
        strokeStyle: settings.theme.palette.annotations.selected.strokeStyle,
        type: 'rect',
      });
      renderedShapes.length = 0;

      raiseCanvasClick(viewer);
      raiseUpdateViewport(viewer);

      expect(renderedShapes).toHaveLength(0);
    });

    it('selects the closest annotation when annotations overlap', () => {
      const { renderedShapes } = mockCanvasOverlay();
      const { viewer } = renderOverlay({
        annotations: [
          annotationPage([
            lineAnnotation,
            {
              id: 'http://example.org/identifier/annotation/larger-box',
              type: 'Annotation',
              motivation: 'painting',
              target: `${canvasId}#xywh=0,0,250,250`,
            },
            {
              id: 'http://example.org/identifier/annotation/on-another-canvas',
              type: 'Annotation',
              motivation: 'painting',
              target: `${'http://iiif.io/some-other-canvas#xywh=101,101,3,3'}`,
            },
          ]),
        ],
        windowState: { highlightAllAnnotations: true },
      });

      raiseCanvasClick(viewer);
      raiseUpdateViewport(viewer);

      expect(renderedShapes).toContainEqual({
        rect: [100, 100, 250, 20],
        strokeStyle: settings.theme.palette.annotations.selected.strokeStyle,
        type: 'rect',
      });
      expect(renderedShapes).toContainEqual({
        rect: [0, 0, 250, 250],
        strokeStyle: settings.theme.palette.annotations.default.strokeStyle,
        type: 'rect',
      });
      expect(renderedShapes).toHaveLength(2);
    });

    const clickAnnotationWithGesture = (pointerType, quick) => {
      const { renderedShapes } = mockCanvasOverlay();
      const { viewer } = renderOverlay({
        annotations: [annotationPage([lineAnnotation])],
      });

      raiseCanvasClick(viewer, {
        originalEvent: { pointerType },
        quick,
      });

      raiseUpdateViewport(viewer);
      return renderedShapes;
    };

    it('ignores a non-quick touch gesture (pinch/pan) over an annotation', () => {
      expect(clickAnnotationWithGesture('touch', false)).toHaveLength(0);
    });

    it('ignores a non-quick pen gesture over an annotation', () => {
      expect(clickAnnotationWithGesture('pen', false)).toHaveLength(0);
    });

    it('selects an annotation on a quick touch tap over an annotation', () => {
      expect(clickAnnotationWithGesture('touch', true)).toContainEqual({
        rect: [100, 100, 250, 20],
        strokeStyle: settings.theme.palette.annotations.selected.strokeStyle,
        type: 'rect',
      });
    });
  });

  describe('onCanvasMouseMove', () => {
    it('updates hovered annotation IDs for every annotation under the pointer', () => {
      vi.useFakeTimers();
      const { renderedShapes } = mockCanvasOverlay();
      const { viewer } = renderOverlay({
        annotations: [
          annotationPage([
            { ...lineAnnotation, id: 'foo' },
            {
              id: 'bar',
              type: 'Annotation',
              motivation: 'painting',
              target: `${canvasId}#xywh=0,0,250,250`,
            },
            {
              id: 'irrelevant-box',
              type: 'Annotation',
              motivation: 'painting',
              target: `${canvasId}#xywh=0,0,50,50`,
            },
          ]),
        ],
      });

      act(() => {
        viewer.raiseEvent('mouse-move', {
          position: new OpenSeadragon.Point(101, 101),
        });
        vi.advanceTimersByTime(20);
      });

      raiseUpdateViewport(viewer);

      expect(renderedShapes).toContainEqual({
        rect: [100, 100, 250, 20],
        strokeStyle: settings.theme.palette.annotations.hovered.strokeStyle,
        type: 'rect',
      });
      expect(renderedShapes).toContainEqual({
        rect: [0, 0, 250, 250],
        strokeStyle: settings.theme.palette.annotations.hovered.strokeStyle,
        type: 'rect',
      });
      expect(renderedShapes).toHaveLength(2);
    });

    it('clears hovered annotation IDs when the pointer leaves the annotations', () => {
      vi.useFakeTimers();
      mockCanvasOverlay();
      const { store, viewer, windowId } = renderOverlay({
        annotations: [annotationPage([{ ...lineAnnotation, id: 'foo' }])],
      });

      act(() => {
        viewer.raiseEvent('mouse-move', { position: new OpenSeadragon.Point(101, 101) });
        vi.advanceTimersByTime(20);
      });
      expect(store.getState().windows[windowId].hoveredAnnotationIds).toEqual(['foo']);

      act(() => {
        viewer.raiseEvent('mouse-move', { position: new OpenSeadragon.Point(1000, 1000) });
        vi.advanceTimersByTime(20);
      });
      expect(store.getState().windows[windowId].hoveredAnnotationIds).toEqual([]);
    });
  });
});
