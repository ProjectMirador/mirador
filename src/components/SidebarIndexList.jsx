import { useMemo } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import { styled } from '@mui/material/styles';
import { ScrollTo } from './ScrollTo';
import MiradorCanvas from '../lib/MiradorCanvas';
import SidebarIndexItem from '../containers/SidebarIndexItem';
import SidebarIndexThumbnail from '../containers/SidebarIndexThumbnail';
import { setCanvas as setCanvasAction } from '../state/actions';
import { getCanvases, getCompanionWindow, getVisibleCanvasIds } from '../state/selectors';

const StyledItem = styled(MenuItem, { name: 'SidebarIndexList', slot: 'item' })(({ theme }) => ({
  alignItems: 'flex-start',
  gap: theme.spacing(1),
  paddingLeft: theme.spacing(2),
  paddingRight: theme.spacing(1),
  position: 'initial',
  whiteSpace: 'normal',
}));

/** */
function getIdAndLabelOfCanvases(canvases) {
  return canvases.map((canvas) => ({
    id: canvas.id,
    label: new MiradorCanvas(canvas).getLabel(),
  }));
}

/** */
export function SidebarIndexList({
  canvases: canvasesProp = undefined,
  containerRef,
  id,
  selectedCanvasIds: selectedCanvasIdsProp = undefined,
  setCanvas: setCanvasProp = undefined,
  variant: variantProp = undefined,
  windowId,
}) {
  const dispatch = useDispatch();
  const storeCanvases = useSelector((state) => getCanvases(state, { windowId }));
  const storeSelectedCanvasIds = useSelector((state) => getVisibleCanvasIds(state, { windowId }));
  const storeVariant = useSelector((state) => getCompanionWindow(state, { companionWindowId: id, windowId })?.variant);

  const canvases = canvasesProp ?? storeCanvases;
  const selectedCanvasIds = selectedCanvasIdsProp ?? storeSelectedCanvasIds;
  const variant = variantProp ?? storeVariant ?? 'item';
  const setCanvas = setCanvasProp ?? ((...args) => dispatch(setCanvasAction(...args)));

  const canvasesIdAndLabel = useMemo(() => getIdAndLabelOfCanvases(canvases), [canvases]);
  let Item;

  switch (variant) {
    case 'thumbnail':
      Item = SidebarIndexThumbnail;
      break;
    default:
      Item = SidebarIndexItem;
  }

  return (
    <MenuList variant="selectedMenu">
      {canvasesIdAndLabel.map((canvas, canvasIndex) => {
        const onClick = () => {
          setCanvas(windowId, canvas.id);
        };

        return (
          <ScrollTo
            containerRef={containerRef}
            key={`${canvas.id}-${variant}`}
            offsetTop={96} // offset for the height of the form above
            selected={selectedCanvasIds.includes(canvas.id)}
            scrollTo={selectedCanvasIds.includes(canvas.id)}
          >
            <StyledItem key={canvas.id} divider onClick={onClick} component="li">
              <Item label={canvas.label} canvas={canvases[canvasIndex]} />
            </StyledItem>
          </ScrollTo>
        );
      })}
    </MenuList>
  );
}

SidebarIndexList.propTypes = {
  canvases: PropTypes.array,
  containerRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.instanceOf(Element) })]).isRequired,
  id: PropTypes.string.isRequired,
  selectedCanvasIds: PropTypes.arrayOf(PropTypes.string),
  setCanvas: PropTypes.func,
  variant: PropTypes.oneOf(['item', 'thumbnail']),
  windowId: PropTypes.string.isRequired,
};
