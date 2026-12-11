import { render, screen } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import SidebarIndexList from '@src/containers/SidebarIndexList';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

const v2Manifest = buildManifestV2({
  canvasCount: 3,
});

const v3Manifest = buildManifestV3({
  canvasCount: 3,
});

describe.each([
  ['Presentation 2', v2Manifest],
  ['Presentation 3', v3Manifest],
])('SidebarIndexList (%s)', (_label, manifest) => {
  const canvases = manifest.items || manifest.sequences[0].canvases;
  const secondCanvasId = canvases[1].id || canvases[1]['@id'];
  const thirdCanvasId = canvases[2].id || canvases[2]['@id'];

  const renderList = ({ variant = 'item', ...props } = {}) => {
    const preloadedState = buildMiradorState({
      windows: [
        {
          canvasId: secondCanvasId,
          companionWindows: [{ id: 'cw-1', variant }],
          manifest,
          visibleCanvases: [secondCanvasId],
        },
      ],
    });
    const [windowId] = preloadedState.workspace.windowIds;

    return render(<SidebarIndexList id="cw-1" containerRef={{ current: null }} windowId={windowId} {...props} />, {
      preloadedState,
    });
  };

  it('renders all needed elements for the thumbnail view', () => {
    renderList({ variant: 'thumbnail' });

    expect(screen.getByRole('menuitem', { name: 'Canvas 1' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Canvas 2' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Canvas 3' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Canvas 2' })).toHaveClass('Mui-selected');
  });

  it('renders all needed elements for the item view', () => {
    renderList({ variant: 'item' });

    expect(screen.getAllByRole('menuitem')).toHaveLength(3);
    expect(screen.getByRole('menuitem', { name: 'Canvas 2' })).toHaveClass('Mui-selected');
  });

  it('updates the selected canvas in the store when a list item is clicked', async () => {
    const user = userEvent.setup();
    const { store } = renderList();
    const [windowId] = store.getState().workspace.windowIds;

    await user.click(screen.getByRole('menuitem', { name: 'Canvas 3' }));

    expect(store.getState().windows[windowId].canvasId).toBe(thirdCanvasId);
    expect(screen.getByRole('menuitem', { name: 'Canvas 3' })).toHaveClass('Mui-selected');
  });
});
