export function buildCanvasesV2({ count = 1, canvasOverrides = {} } = {}) {
  return Array.from({ length: count }, (_, i) => {
    const canvasNumber = i + 1;
    const canvasOverride = canvasOverrides[canvasNumber] ?? {};
    const canvasId = canvasOverride.id ?? `canvas-${canvasNumber}`;
    return {
      '@id': canvasId,
      '@type': 'sc:Canvas',
      label: canvasOverride.label ?? `Canvas ${canvasNumber}`,
      ...canvasItemsV2({ type: canvasOverride.type, canvasId }),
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
      items: canvasItemsV3({ type: canvasOverride.type, canvasId }),
      ...annotationsV3({ type: canvasOverride.type, canvasId }),
    };
  });
}

export function buildCanvasesV4({ ...overrides } = {}) {
  return buildCanvasesV3(overrides);
}

export function canvasItemsV2({ type = 'image', canvasId }) {
  if (type === 'choice') {
    return {
      images: [
        {
          id: `${canvasId}/image`,
          '@type': 'oa:Annotation',
          motivation: 'sc:painting',
          resource: {
            '@type': 'oa:Choice',
            default: { '@id': `${canvasId}/layer-1`, '@type': 'dctypes:Image', format: 'image/jpeg', label: 'Layer 1' },
            item: [{ '@id': `${canvasId}/layer-2`, '@type': 'dctypes:Image', format: 'image/png', label: 'Layer 2' }],
          },
          on: canvasId,
        },
      ],
    };
  }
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
    choice: {
      type: 'Choice',
      items: [
        { id: `${canvasId}/layer-1`, type: 'Image', format: 'image/jpeg', label: { en: ['Layer 1'] } },
        { id: `${canvasId}/layer-2`, type: 'Image', format: 'image/png', label: { en: ['Layer 2'] } },
      ],
    },
  };
  const bodyItems = bodies[type].items || bodies[type];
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
          target: `${bodyItems[0].id}`,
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
