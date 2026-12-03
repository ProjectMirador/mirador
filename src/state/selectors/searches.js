import { createSelector } from 'reselect';
import AnnotationList from '../../lib/AnnotationList';
import { iiifContentSearchApiSlice } from '../api/iiifContentSearchApiSlice';
import { getCanvases } from './canvases';
import { getWindow } from './getters';
import { getManifestSearchService } from './manifests';
import { miradorSlice, EMPTY_ARRAY, EMPTY_OBJECT } from './utils';

/**
 * Get searches from state.
 */
const getSearches = (state) => miradorSlice(state).searches;

/**
 * Returns the search state for a specific window.
 */
export const getSearchForWindow = createSelector([(state, { windowId }) => windowId, getSearches], (windowId, searches) => {
  if (!windowId || !searches) return EMPTY_OBJECT;

  return searches[windowId];
});

/**
 * Returns the search state for a specific companion window.
 */
const getSearchForCompanionWindow = createSelector(
  [getSearchForWindow, (state, { companionWindowId }) => companionWindowId],
  (results, companionWindowId) => {
    if (!results || !companionWindowId) return undefined;
    return results[companionWindowId];
  },
);

/**
 * Returns the search query for a specific companion window.
 */
export const getSearchQuery = createSelector([getSearchForCompanionWindow], (results) => results && results.query);

/**
 * Returns ids of selected content search annotations.
 */
export const getSelectedContentSearchAnnotationIds = createSelector(
  [getWindow, getSearchForCompanionWindow],
  (_window, search) => (search && search.selectedContentSearchAnnotationIds) || EMPTY_ARRAY,
);

const getSearchQueriesForWindow = createSelector([getSearchForWindow], (results) =>
  results
    ? Object.values(results)
        .map((r) => r.query)
        .filter(Boolean)
    : EMPTY_ARRAY,
);

/**
 * Returns search annotations across all active searches for a window
 * (consumed by AnnotationsOverlay and GalleryViewThumbnail).
 */
export const getSearchAnnotationsForWindow = createSelector(
  [getSearchQueriesForWindow, getManifestSearchService, (state) => state],
  (queries, searchService, state) => {
    if (!searchService?.id || queries.length === 0) return EMPTY_ARRAY;

    return queries
      .map((query) => {
        const data = iiifContentSearchApiSlice.endpoints.getIiifContentSearch.select({
          endpoint: searchService.id,
          query,
        })(state)?.data;

        const pages = data?.pages || [];
        const lists = pages.filter((page) => page?.resources).map((page) => new AnnotationList(page));

        return {
          id: lists[0]?.id,
          resources: lists.flatMap((list) => list.resources),
        };
      })
      .filter((a) => a.resources.length > 0);
  },
);

/**
 * Sorts search annotations based on canvas order.
 */
export function sortSearchAnnotationsByCanvasOrder(searchAnnotations, canvases) {
  if (!searchAnnotations || !searchAnnotations.resources || searchAnnotations.resources.length === 0) return EMPTY_ARRAY;
  if (!canvases || canvases.length === 0) return EMPTY_ARRAY;
  const canvasIds = canvases.map((canvas) => canvas.id);

  return []
    .concat(searchAnnotations.resources)
    .sort((annoA, annoB) => canvasIds.indexOf(annoA.targetId) - canvasIds.indexOf(annoB.targetId));
}

const getAnnotationById = createSelector(
  [getSearchAnnotationsForWindow, (state, { annotationId }) => annotationId],
  (annotations, annotationId) => {
    const resourceAnnotations = annotations.flatMap((a) => a.resources);
    return resourceAnnotations.find((r) => r.id === annotationId);
  },
);

/**
 * Returns the canvas targeted by a search annotation.
 */
export const getCanvasForAnnotation = createSelector([getAnnotationById, getCanvases], (annotation, canvases) => {
  if (!annotation || !canvases) return undefined;
  return canvases.find((canvas) => canvas.id === annotation.targetId);
});

/**
 * Returns search annotations for a specific companion window
 * (used when syncing selected search hits on canvas navigation).
 */
export const getSearchAnnotationsForCompanionWindow = createSelector(
  [getSearchQuery, getManifestSearchService, (state) => state],
  (query, searchService, state) => {
    if (!searchService?.id || !query) return { id: undefined, resources: EMPTY_ARRAY };

    const data = iiifContentSearchApiSlice.endpoints.getIiifContentSearch.select({
      endpoint: searchService.id,
      query,
    })(state)?.data;

    const pages = data?.pages || [];
    const lists = pages.filter((page) => page?.resources).map((page) => new AnnotationList(page));

    return {
      id: lists[0]?.id,
      resources: lists.flatMap((list) => list.resources),
    };
  },
);
