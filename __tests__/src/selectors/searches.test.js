import { iiifContentSearchApiSlice } from '@src/state/api/iiifContentSearchApiSlice';
import {
  getCanvasForAnnotation,
  getSearchAnnotationsForWindow,
  getSearchQuery,
  getSelectedContentSearchAnnotationIds,
  sortSearchAnnotationsByCanvasOrder,
} from '@src/state/selectors';

const searchUrl = 'http://example.com/search';
const searchContext = 'http://iiif.io/api/search/1/context.json';
const searchProfile = 'http://iiif.io/api/search/1/search';

const buildSearchState = (pages, { query = 'searchQuery', selectedContentSearchAnnotationIds = [] } = {}) => ({
  [iiifContentSearchApiSlice.reducerPath]: {
    queries: {
      [`getIiifContentSearch({"endpoint":"${searchUrl}","query":"${query}"})`]: {
        data: { pageParams: pages.map(() => undefined), pages },
        status: 'fulfilled',
      },
    },
  },
  manifests: {
    manifest1: {
      json: {
        '@context': 'http://iiif.io',
        '@id': 'manifest1',
        '@type': 'sc:Manifest',
        sequences: [
          {
            canvases: [{ '@id': 'canvasId1' }, { '@id': 'canvasId2' }, { '@id': 'canvasId3' }],
          },
        ],
        service: [{ '@context': searchContext, '@id': searchUrl, profile: searchProfile }],
      },
    },
  },
  searches: {
    windowId: {
      companionWindowId: {
        query,
        selectedContentSearchAnnotationIds,
      },
    },
  },
  windows: {
    windowId: { manifestId: 'manifest1' },
  },
});

describe('search selectors', () => {
  describe('getSearchQuery', () => {
    it('returns the query for a companion window', () => {
      const state = buildSearchState([]);
      expect(getSearchQuery(state, { companionWindowId: 'companionWindowId', windowId: 'windowId' })).toEqual('searchQuery');
    });
  });

  describe('getSelectedContentSearchAnnotationIds', () => {
    it('returns selected annotation ids for a companion window', () => {
      const state = buildSearchState([], { selectedContentSearchAnnotationIds: ['anno1'] });
      expect(
        getSelectedContentSearchAnnotationIds(state, { companionWindowId: 'companionWindowId', windowId: 'windowId' }),
      ).toEqual(['anno1']);
    });
  });

  describe('sortSearchAnnotationsByCanvasOrder', () => {
    it('sorts search annotations based on canvas order', () => {
      const canvases = [{ id: 'canvasId1' }, { id: 'canvasId2' }, { id: 'canvasId3' }];
      const searchAnnotations = {
        resources: [
          { id: 'anno1', targetId: 'canvasId3' },
          { id: 'anno2', targetId: 'canvasId2' },
          { id: 'anno3', targetId: 'canvasId1' },
        ],
      };

      expect(sortSearchAnnotationsByCanvasOrder(searchAnnotations, canvases)).toEqual([
        { id: 'anno3', targetId: 'canvasId1' },
        { id: 'anno2', targetId: 'canvasId2' },
        { id: 'anno1', targetId: 'canvasId3' },
      ]);
    });
  });

  describe('getSearchAnnotationsForWindow', () => {
    it('returns results across pages for a window', () => {
      const state = buildSearchState([
        { '@id': 'yolo', resources: [{ '@id': 'annoId2', on: 'canvasId2' }] },
        { '@id': 'yolo2', resources: [{ '@id': 'annoId3', on: 'canvasId1' }] },
      ]);

      const expected = [
        {
          id: 'yolo',
          resources: [{ resource: { '@id': 'annoId2', on: 'canvasId2' } }, { resource: { '@id': 'annoId3', on: 'canvasId1' } }],
        },
      ];

      expect(getSearchAnnotationsForWindow(state, { windowId: 'windowId' })).toEqual(expected);
    });
  });

  describe('getCanvasForAnnotation', () => {
    it('returns the canvas targeted by an annotation', () => {
      const state = buildSearchState([{ '@id': 'yolo', resources: [{ '@id': 'annoId2', on: 'canvasId2' }] }]);

      // This is matching on the entire Manifesto.js Canvas instance
      expect(getCanvasForAnnotation(state, { annotationId: 'annoId2', windowId: 'windowId' })).toMatchObject({
        id: 'canvasId2',
      });
    });
  });
});
