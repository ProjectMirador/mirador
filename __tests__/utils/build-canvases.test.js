import { buildCanvasesV2, buildCanvasesV3, canvasItemsV2, canvasItemsV3 } from './build-canvases';

describe('buildCanvases', () => {
  it('builds a minimal Presentation 2 canvas', () => {
    expect(buildCanvasesV2()).toEqual([
      {
        '@id': 'canvas-1',
        '@type': 'sc:Canvas',
        label: 'Canvas 1',
        images: [
          {
            id: 'canvas-1/image',
            '@type': 'oa:Annotation',
            motivation: 'sc:painting',
            on: 'canvas-1',
            resource: {
              '@id': 'canvas-1/iiif-service',
              '@type': 'dctypes:Image',
              format: 'image/jpeg',
              service: {
                '@context': 'http://iiif.io/api/image/2/context.json',
                '@id': 'canvas-1/image/service',
              },
            },
          },
        ],
      },
    ]);
  });

  it('builds a minimal Presentation 3 canvas', () => {
    expect(buildCanvasesV3()).toEqual([
      {
        id: 'canvas-1',
        type: 'Canvas',
        label: {
          en: ['Canvas 1'],
        },
        items: [
          {
            id: 'canvas-1/page',
            type: 'AnnotationPage',
            items: [
              {
                id: 'canvas-1/anno',
                type: 'Annotation',
                motivation: 'painting',
                body: [{ id: 'canvas-1/image', type: 'Image', format: 'image/png' }],
                target: 'canvas-1/image',
              },
            ],
          },
        ],
      },
    ]);
  });

  it('supports custom IDs and labels for V2', () => {
    expect(
      buildCanvasesV2({
        count: 3,
        canvasOverrides: { 1: { label: 'override canvas 1' }, 2: { id: 'override-canvas-2' } },
      }),
    ).toEqual([
      {
        '@id': 'canvas-1',
        '@type': 'sc:Canvas',
        label: 'override canvas 1',
        ...canvasItemsV2({ canvasId: 'canvas-1' }),
      },
      {
        '@id': 'override-canvas-2',
        '@type': 'sc:Canvas',
        label: 'Canvas 2',
        ...canvasItemsV2({ canvasId: 'override-canvas-2' }),
      },
      {
        '@id': 'canvas-3',
        '@type': 'sc:Canvas',
        label: 'Canvas 3',
        ...canvasItemsV2({ canvasId: 'canvas-3' }),
      },
    ]);
  });

  it('supports custom IDs and labels for V3', () => {
    expect(
      buildCanvasesV3({
        count: 3,
        canvasOverrides: { 1: { label: 'override canvas 1' }, 2: { id: 'override-canvas-2' } },
      }),
    ).toEqual([
      {
        id: 'canvas-1',
        type: 'Canvas',
        label: {
          en: ['override canvas 1'],
        },
        items: canvasItemsV3({ canvasId: 'canvas-1' }),
      },
      {
        id: 'override-canvas-2',
        type: 'Canvas',
        label: {
          en: ['Canvas 2'],
        },
        items: canvasItemsV3({ canvasId: 'override-canvas-2' }),
      },
      {
        id: 'canvas-3',
        type: 'Canvas',
        label: {
          en: ['Canvas 3'],
        },
        items: canvasItemsV3({ canvasId: 'canvas-3' }),
      },
    ]);
  });

  it('builds a Presentation 3 audio canvas with captions', () => {
    const [canvas] = buildCanvasesV3({ canvasOverrides: { 1: { type: 'audio' } } });

    expect(canvas.items[0].items[0].body).toEqual([
      { id: 'canvas-1/audio-1', type: 'Sound', format: 'audio/mp3' },
      { id: 'canvas-1/audio-2', type: 'Sound', format: 'audio/mp3' },
    ]);
    expect(canvas.annotations[0].items[0]).toEqual({
      id: 'canvas-1/captions/anno',
      type: 'Annotation',
      motivation: 'supplementing',
      target: 'canvas-1',
      body: {
        type: 'Choice',
        items: [
          { id: 'canvas-1/captions/en.vtt', type: 'Text', format: 'text/vtt', label: { en: ['English'] }, language: 'en' },
          { id: 'canvas-1/captions/fr.vtt', type: 'Text', format: 'text/vtt', label: { fr: ['French'] }, language: 'fr' },
        ],
      },
    });
  });

  it('builds a Presentation 3 video canvas without captions', () => {
    const [canvas] = buildCanvasesV3({ canvasOverrides: { 1: { type: 'video' } } });

    expect(canvas.items[0].items[0].body).toEqual([{ id: 'canvas-1/video', type: 'Video', format: 'video/mp4' }]);
    expect(canvas).not.toHaveProperty('annotations');
  });
});
