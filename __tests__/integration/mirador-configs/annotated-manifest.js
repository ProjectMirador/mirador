import { http, HttpResponse } from 'msw';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { server } from '@tests/mocks/server';

const manifestId = 'https://example.test/iiif/manifest';
export const manifestTitle = 'Annotated test manifest';
export const canvasId = 'https://example.test/iiif/canvas/1';
export const annotationPageId = `${canvasId}/annotations`;
export const annotationTexts = ['First test annotation', 'Second test annotation'];

const manifestV2 = buildManifestV2({
  id: manifestId,
  label: manifestTitle,
  sequences: [
    {
      '@type': 'sc:Sequence',
      canvases: [
        {
          '@id': canvasId,
          '@type': 'sc:Canvas',
          label: 'Annotated canvas',
          width: 1,
          height: 1,
          images: [],
          otherContent: [{ '@id': annotationPageId, '@type': 'sc:AnnotationList' }],
        },
      ],
    },
  ],
});

const annotationList = {
  '@context': 'http://iiif.io/api/presentation/2/context.json',
  '@id': annotationPageId,
  '@type': 'sc:AnnotationList',
  resources: annotationTexts.map((chars, index) => ({
    '@id': `${annotationPageId}/${index + 1}`,
    '@type': 'oa:Annotation',
    motivation: 'oa:commenting',
    resource: { '@type': 'cnt:ContentAsText', chars, format: 'text/plain' },
    on: canvasId,
  })),
};

const manifestV3 = buildManifestV3({
  id: manifestId,
  label: { en: [manifestTitle] },
  items: [
    {
      id: canvasId,
      type: 'Canvas',
      label: { en: ['Annotated canvas'] },
      width: 1,
      height: 1,
      items: [],
      annotations: [{ id: annotationPageId, type: 'AnnotationPage' }],
    },
  ],
});

const annotationPage = {
  '@context': 'http://iiif.io/api/presentation/3/context.json',
  id: annotationPageId,
  type: 'AnnotationPage',
  items: annotationTexts.map((value, index) => ({
    id: `${annotationPageId}/${index + 1}`,
    type: 'Annotation',
    motivation: 'commenting',
    body: { type: 'TextualBody', value },
    target: canvasId,
  })),
};

/** Serve the manifest and its separate annotation page without network access. */
export function mockAnnotatedManifest(manifest, annotations) {
  server.use(
    http.get(manifestId, () => HttpResponse.json(manifest)),
    http.get(annotationPageId, () => HttpResponse.json(annotations)),
  );
}

export const annotatedManifests = [
  ['Presentation 2', manifestV2, annotationList],
  ['Presentation 3', manifestV3, annotationPage],
];

export default {
  id: 'mirador',
  theme: { transitions: {} },
  windows: [{ canvasId, manifestId }],
};
