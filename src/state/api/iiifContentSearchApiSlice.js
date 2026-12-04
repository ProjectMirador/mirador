import { useMemo } from 'react';
import { createApi } from '@reduxjs/toolkit/query/react';
import { useSelector } from 'react-redux';
import { PropertyValue } from 'manifesto.js';
import AnnotationList from '../../lib/AnnotationList';
import { getCanvases } from '../selectors/canvases';
import { getRequestsConfig } from '../selectors/config';
import { getManifestLocale, getManifestSearchService } from '../selectors/manifests';
import { EMPTY_ARRAY, miradorSlice } from '../selectors/utils';

/**
 * Custom RTK Query baseQuery that honors Mirador's config.requests
 * preprocessors and postprocessors.
 */
const iiifBaseQuery = async (arg, { getState, signal }) => {
  const url = typeof arg === 'string' ? arg : arg.url;
  const { preprocessors = [], postprocessors = [] } = getRequestsConfig(getState()) || {};

  try {
    const reqOptions = preprocessors.reduce((acc, fn) => fn(url, acc) || acc, { signal });
    const response = await fetch(url, reqOptions);
    const json = await response.json().catch(() => null);

    const result = response.ok
      ? { data: json }
      : { error: { data: json, status: response.status, statusText: response.statusText } };

    return postprocessors.reduce((acc, fn) => fn(url, acc) || acc, result);
  } catch (error) {
    return { error: { error: String(error), status: 'FETCH_ERROR' } };
  }
};

export const iiifContentSearchApiSlice = createApi({
  baseQuery: iiifBaseQuery,
  endpoints: (builder) => ({
    getIiifContentAutocomplete: builder.query({
      query: ({ endpoint, query }) => `${endpoint}?${new URLSearchParams({ q: query })}`,
    }),
    getIiifContentSearch: builder.infiniteQuery({
      infiniteQueryOptions: {
        getNextPageParam: (lastPage) => lastPage?.next,
        initialPageParam: undefined,
      },
      query: ({ pageParam, queryArg }) => pageParam || `${queryArg.endpoint}?${new URLSearchParams({ q: queryArg.query })}`,
    }),
  }),
  reducerPath: 'iiifContentSearchApi',
});

export const { useGetIiifContentAutocompleteQuery, useGetIiifContentSearchInfiniteQuery } = iiifContentSearchApiSlice;

/**
 * Shared hook that queries IIIF Content Search via RTK Query and normalizes
 * hits and annotations sorted by canvas order.
 */
export function useContentSearch(windowId, companionWindowId) {
  const query = useSelector((state) => miradorSlice(state).searches?.[windowId]?.[companionWindowId]?.query) || '';
  const searchService = useSelector((state) => getManifestSearchService(state, { windowId }));
  const canvases = useSelector((state) => getCanvases(state, { windowId })) || EMPTY_ARRAY;
  const locale = useSelector((state) => getManifestLocale(state, { windowId }));

  const result = useGetIiifContentSearchInfiniteQuery(
    { endpoint: searchService?.id, query },
    { skip: !searchService?.id || !query },
  );

  const normalized = useMemo(() => {
    const pages = result.data?.pages || EMPTY_ARRAY;
    const resources = pages.filter((page) => page?.resources).flatMap((page) => new AnnotationList(page).resources);
    const canvasIds = canvases.map((canvas) => canvas.id);
    const sortedAnnotations =
      canvases.length === 0 || resources.length === 0
        ? resources
        : [...resources].sort((a, b) => canvasIds.indexOf(a.targetId) - canvasIds.indexOf(b.targetId));

    const sortedHits = pages
      .flatMap((page) => page?.hits || EMPTY_ARRAY)
      .sort((a, b) => {
        const hitA = sortedAnnotations.find((r) => r.id === a.annotations[0]);
        const hitB = sortedAnnotations.find((r) => r.id === b.annotations[0]);
        return canvasIds.indexOf(hitA?.targetId) - canvasIds.indexOf(hitB?.targetId);
      });

    const annotationsById = Object.fromEntries(
      sortedAnnotations.map((anno) => [
        anno.id,
        {
          annotation: anno,
          annotationLabel: anno?.resource?.label ? PropertyValue.parse(anno.resource.label).getValues(locale)[0] : undefined,
        },
      ]),
    );

    return {
      annotationsById,
      numTotal: pages.find((page) => page?.within)?.within?.total,
      sortedAnnotations,
      sortedHits,
    };
  }, [canvases, locale, result.data]);

  return { ...result, ...normalized, query, searchService };
}

export default iiifContentSearchApiSlice;
