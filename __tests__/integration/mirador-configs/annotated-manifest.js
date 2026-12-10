import { http, HttpResponse } from 'msw';
import { buildManifestV3 } from '@tests/utils/build-manifest';
import { server } from '@tests/mocks/server';

const manifestId = 'https://example.test/iiif/manifest';
export const manifestTitle = 'Annotated test manifest';
export const canvasId = 'https://example.test/iiif/canvas/1';
export const annotationPageId = `${canvasId}/annotations`;
export const annotationTexts = ['First test annotation', 'Second test annotation'];

const manifest = buildManifestV3({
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
export function mockAnnotatedManifest() {
  server.use(
    http.get(manifestId, () => HttpResponse.json(manifest)),
    http.get(annotationPageId, () => HttpResponse.json(annotationPage)),
  );
}

export default {
  id: 'mirador',
  theme: { transitions: {} },
  windows: [{ canvasId, manifestId }],
};
