import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import Paper from '@mui/material/Paper';
import GalleryViewThumbnail from '../containers/GalleryViewThumbnail';
import ns from '../config/css-ns';

const Root = styled(Paper, { name: 'GalleryView', slot: 'root' })(({ theme }) => ({
  alignItems: 'flex-start',
  alignContent: 'flex-start',
  display: 'flex',
  flexDirection: 'row',
  flexWrap: 'wrap',
  overflowX: 'hidden',
  overflowY: 'scroll',
  padding: '50px 0 50px 20px',
  width: '100%',
}));

/**
 * Renders a GalleryView overview of the manifest.
 */
export function GalleryView({ canvases, viewingDirection = '', windowId }) {
  'use memo';

  const htmlDir = viewingDirection === 'right-to-left' ? 'rtl' : 'ltr';
  return (
    <Root
      component="section"
      aria-label="gallery section"
      dir={htmlDir}
      square
      elevation={0}
      id={`${windowId}-gallery`}
      className={ns('gallery-view')}
    >
      {canvases.map((canvas) => (
        <GalleryViewThumbnail key={canvas.id} windowId={windowId} canvas={canvas} />
      ))}
    </Root>
  );
}

GalleryView.propTypes = {
  canvases: PropTypes.array.isRequired,
  viewingDirection: PropTypes.string,
  windowId: PropTypes.string.isRequired,
};
