export function buildCanvasesV2({ count = 1, canvasOverrides = {} } = {}) {
  return Array.from({ length: count }, (_, i) => {
    const canvasNumber = i + 1;
    const canvasOverride = canvasOverrides[canvasNumber] ?? {};
    const canvasId = canvasOverride.id ?? `canvas-${canvasNumber}`;
    return {
      '@id': canvasId,
      '@type': 'sc:Canvas',
      label: canvasOverride.label ?? `Canvas ${canvasNumber}`,
      ...(canvasOverride.width !== undefined && { width: canvasOverride.width }),
      ...(canvasOverride.height !== undefined && { height: canvasOverride.height }),
      ...canvasItemsV2({ canvasId }),
    };
  });
}

export function buildCanvasesV3({ count = 1, canvasOverrides = {} } = {}) {
  return Array.from({ length: count }, (_, i) => {
    const canvasNumber = i + 1;
    const canvasOverride = canvasOverrides[canvasNumber] ?? {};
    const canvasId = canvasOverride.id ?? `canvas-${canvasNumber}`;
    return {
      id: canvasId,
      type: 'Canvas',
      label: {
        en: [canvasOverride.label ?? `Canvas ${canvasNumber}`],
      },
      ...(canvasOverride.width !== undefined && { width: canvasOverride.width }),
      ...(canvasOverride.height !== undefined && { height: canvasOverride.height }),
      items: canvasItemsV3({ type: canvasOverride.type, canvasId }),
      ...annotationsV3({ type: canvasOverride.type, canvasId }),
    };
  });
}

export function buildCanvasesV4({ ...overrides } = {}) {
  return buildCanvasesV3(overrides);
}

export function canvasItemsV2({ canvasId }) {
  return {
    images: [
      {
        id: `${canvasId}/image`,
        '@type': 'oa:Annotation',
        motivation: 'sc:painting',
        resource: {
          '@id': `${canvasId}/iiif-service`,
          '@type': 'dctypes:Image',
          format: 'image/jpeg',
          service: {
            '@context': 'http://iiif.io/api/image/2/context.json',
            '@id': `${canvasId}/image/service`,
          },
        },
        on: canvasId,
      },
    ],
  };
}

export function canvasItemsV3({ type = 'image', canvasId }) {
  const bodies = {
    audio: [
      { id: `${canvasId}/audio-1`, type: 'Sound', format: 'audio/mp3' },
      { id: `${canvasId}/audio-2`, type: 'Sound', format: 'audio/mp3' },
    ],
    video: [{ id: `${canvasId}/video`, type: 'Video', format: 'video/mp4' }],
    image: [{ id: `${canvasId}/image`, type: 'Image', format: 'image/png' }],
  };
  return [
    {
      id: `${canvasId}/page`,
      type: 'AnnotationPage',
      items: [
        {
          id: `${canvasId}/anno`,
          type: 'Annotation',
          motivation: 'painting',
          body: bodies[type],
          target: `${bodies[type][0].id}`,
        },
      ],
    },
  ];
}

function annotationsV3({ type, canvasId }) {
  if (type === 'audio') {
    return { annotations: captionsV3({ canvasId }) };
  }
  return {};
}

function captionsV3({ canvasId }) {
  return [
    {
      id: `${canvasId}/captions/page`,
      type: 'AnnotationPage',
      items: [
        {
          id: `${canvasId}/captions/anno`,
          type: 'Annotation',
          motivation: 'supplementing',
          body: {
            type: 'Choice',
            items: [
              { id: `${canvasId}/captions/en.vtt`, type: 'Text', format: 'text/vtt', label: { en: ['English'] }, language: 'en' },
              { id: `${canvasId}/captions/fr.vtt`, type: 'Text', format: 'text/vtt', label: { fr: ['French'] }, language: 'fr' },
            ],
          },
          target: canvasId,
        },
      ],
    },
  ];
}
