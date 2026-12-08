import Openseadragon from 'openseadragon';
import PropTypes from 'prop-types';
import { useContext, useEffect, useRef } from 'react';
import OpenSeadragonViewerContext from '../contexts/OpenSeadragonViewerContext';
import FailedImageContext from '../contexts/FailedImageContext';

/**
 * Re-orders currently loaded tiled images in OSD world according to their
 * target Mirador layer index without exceeding world.getItemCount().
 */
function syncWorldLayerOrder(world) {
  const count = world.getItemCount();
  if (count <= 1) return;

  const items = [];
  for (let i = 0; i < count; i += 1) {
    items.push(world.getItemAt(i));
  }

  items
    .filter((item) => item._miradorLayerIndex != null)
    .sort((a, b) => a._miradorLayerIndex - b._miradorLayerIndex)
    .forEach((item, sortedPosition) => {
      if (world.getIndexOfItem(item) !== sortedPosition) {
        world.setItemIndex(item, sortedPosition);
      }
    });
}

/** Sets target Mirador layer index on a TiledImage and re-syncs OSD world order */
function assignLayerIndex(item, targetIndex, world) {
  if (targetIndex == null) return;

  // eslint-disable-next-line no-param-reassign
  item._miradorLayerIndex = targetIndex;
  syncWorldLayerOrder(world);
}

/** OSD tile source shim that adds + updates its tile source data */
export default function OpenSeadragonTileSource({
  index = undefined,
  opacity = undefined,
  fitBounds = undefined,
  tileSource = {},
  url = undefined,
}) {
  const viewer = useContext(OpenSeadragonViewerContext);
  const { notifyFailure, fallbackImage } = useContext(FailedImageContext);
  const tiledImage = useRef(undefined);
  const latestIndex = useRef(index);
  latestIndex.current = index;

  useEffect(() => {
    if (opacity == null) return;

    tiledImage.current?.setOpacity(opacity);
  }, [opacity]);

  useEffect(() => {
    if (!fitBounds) return;

    tiledImage.current?.fitBounds(new Openseadragon.Rect(...fitBounds));
  }, [fitBounds]);

  useEffect(() => {
    if (!tiledImage.current || !viewer?.current) return;

    assignLayerIndex(tiledImage.current, index, viewer.current.world);
  }, [index, viewer]);

  useEffect(() => {
    if (!viewer?.current) return undefined;

    const loadFallback = () => {
      if (!fallbackImage) {
        return;
      }

      viewer.current.addTiledImage({
        tileSource: { type: 'image', url: fallbackImage },
        index: latestIndex.current,
        opacity,
        fitBounds: fitBounds ? new Openseadragon.Rect(...fitBounds) : undefined,
        success: (ev) => {
          tiledImage.current = ev.item;
          if (latestIndex.current != null) {
            tiledImage.current._miradorLayerIndex = latestIndex.current;
            assignLayerIndex(tiledImage.current, latestIndex.current, viewer.current.world);
          }
        },
      });
    };

    const promise = new Promise((resolve, reject) => {
      const localTileSource = (url && { type: 'image', url }) ||
        ((typeof tileSource === 'string' || tileSource instanceof String) && tileSource) ||
          // OSD mutates this object, so we give it a shallow copy
          { ...tileSource };

      viewer.current?.addTiledImage({
        tileSource: localTileSource,
        index: latestIndex.current,
        opacity,
        fitBounds: fitBounds ? new Openseadragon.Rect(...fitBounds) : undefined,

        success: (event) => resolve(event),

        error: (event) => {
          const imageUrl = url || (typeof tileSource === 'string' ? tileSource : tileSource?.['@id']);
          if (imageUrl) notifyFailure(imageUrl);
          loadFallback();

          reject(event);
        },
      });
    })
      .then((event) => {
        tiledImage.current = event.item;
        if (latestIndex.current != null) {
          tiledImage.current._miradorLayerIndex = latestIndex.current;
          assignLayerIndex(tiledImage.current, latestIndex.current, viewer.current.world);
        }
      })
      .catch((err) => {
        console.warn('[Mirador: OSD tile image load failed]', err);
      });

    const osd = viewer.current;
    return () =>
      promise.finally(() => {
        if (osd && tiledImage.current) {
          osd.world.removeItem(tiledImage.current);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer?.current, url]);

  return null;
}

OpenSeadragonTileSource.propTypes = {
  fitBounds: PropTypes.arrayOf(PropTypes.number),
  index: PropTypes.number,
  opacity: PropTypes.number,
  tileSource: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  url: PropTypes.string,
};
