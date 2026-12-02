import { createSelector } from 'reselect';

import { getThumbnailsConfig } from './config';
import { getMiradorCanvasWrapper, getMiradorManifestWrapper } from './wrappers';

import { ThumbnailFactory } from '../../lib/ThumbnailFactory';

/** memoize thumbnail opts for selector */
const getIiifThumbnailOpts = createSelector(
  [getThumbnailsConfig, (_state, { maxHeight } = {}) => maxHeight, (_state, { maxWidth } = {}) => maxWidth],
  (thumbnails, maxHeight, maxWidth) => ({
    maxHeight,
    maxWidth,
    preferredFormats: thumbnails.preferredFormats,
  }),
);

/**
 *  Instantiate a thumbnail factory.
 * @param {object} state
 * @param {object} props
 * @param {integer} props.maxHeight
 * @param {integer} props.maxWidth
 * @return {object}
 */
export const getThumbnailFactory = createSelector(
  [getIiifThumbnailOpts, getMiradorCanvasWrapper, getMiradorManifestWrapper],
  (iiifOpts, getMiradorCanvas, getMiradorManifest) => new ThumbnailFactory(iiifOpts, { getMiradorCanvas, getMiradorManifest }),
);
