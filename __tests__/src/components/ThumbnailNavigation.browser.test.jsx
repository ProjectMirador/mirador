import { render, screen, waitFor, act } from '@tests/utils/test-utils';
import { userEvent } from 'vitest/browser';
import ThumbnailNavigation from '@src/containers/ThumbnailNavigation';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
import { setWindowViewType } from '@src/state/actions';

const buildSizedManifest = ({
  buildManifest = buildManifestV3,
  width = 1000,
  height = 1500,
  viewingDirection = 'left-to-right',
  count = 3,
} = {}) =>
  buildManifest({
    count,
    canvasOverrides: {
      1: { width, height },
      2: { width, height },
      3: { width, height },
    },
    viewingDirection,
  });

/**
 * Create a fixed-width container attached to the document so `screen` queries
 * can find it
 */
const createSizedContainer = (width) => {
  const container = document.createElement('div');
  container.style.width = width;
  document.body.appendChild(container);
  return container;
};

/**
 * create a simple wrapper for rendering our component
 */
function renderThumbnailNavigation(
  {
    manifest = buildSizedManifest(),
    canvasId = 'canvas-2',
    position = 'far-bottom',
    view = 'single',
    windowId = 'foobar',
    ...props
  } = {},
  renderOptions = {},
) {
  const preloadedState = buildMiradorState({
    config: { thumbnailNavigation: { height: 150, width: 100 } },
    windows: [
      {
        id: windowId,
        manifest,
        canvasId,
        thumbnailNavigationId: 'cw-1',
        view,
        companionWindows: [{ id: 'cw-1', content: 'thumbnailNavigation', position }],
      },
    ],
  });

  return render(<ThumbnailNavigation windowId={windowId} {...props} />, { preloadedState, ...renderOptions });
}

describe('ThumbnailNavigation', () => {
  it('renders the component', () => {
    renderThumbnailNavigation();

    expect(screen.getByRole('grid')).toBeInTheDocument();
  });

  it('restores focus without scrolling the page into view', () => {
    const focusSpy = vi.spyOn(HTMLElement.prototype, 'focus');

    renderThumbnailNavigation();

    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });

    focusSpy.mockRestore();
  });

  it('renders containers based off of number of canvases', () => {
    renderThumbnailNavigation({
      manifest: buildSizedManifest({ buildManifest: buildManifestV2 }),
    });

    expect(screen.getAllByRole('gridcell').length).toEqual(3);
  });

  it('uses Grid component for horizontal (far-bottom) layout', () => {
    renderThumbnailNavigation({ position: 'far-bottom' });
    // Grid component renders with role="grid" inside the Thumbnails wrapper
    const thumbnailWrapper = screen.getByLabelText('Thumbnails');
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(thumbnailWrapper).toContainElement(screen.getByRole('grid'));
    // Grid should have 3 gridcells (all in one row)
    expect(screen.getAllByRole('gridcell')).toHaveLength(3);
  });

  it('uses List component for vertical (far-right) layout', () => {
    renderThumbnailNavigation({ position: 'far-right' });
    // List component renders with role="list" inside the Thumbnails wrapper
    const thumbnailWrapper = screen.getByLabelText('Thumbnails');
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(thumbnailWrapper).toContainElement(screen.getByRole('list'));
    // List should have 3 gridcells (each as a separate item)
    expect(screen.getAllByRole('gridcell')).toHaveLength(3);
  });
  it('scrolls the selected canvas thumbnail into view when canvasIndex changes', async () => {
    const container = createSizedContainer('150px');
    renderThumbnailNavigation({ canvasId: 'canvas-1' }, { container });

    const grid = screen.getByRole('grid');
    const thirdCell = screen.getAllByRole('gridcell')[2];

    // 1. Verify the 3rd thumbnail starts out of view to the right of the 150px grid
    expect(thirdCell.getBoundingClientRect().left).toBeGreaterThanOrEqual(grid.getBoundingClientRect().right);

    // 2. Advance to canvas-3 and verify the 3rd thumbnail scrolls into the visible grid bounds
    screen.getByLabelText('Thumbnails').focus();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowRight}');

    await waitFor(() => {
      const gridRect = grid.getBoundingClientRect();
      const cellRect = thirdCell.getBoundingClientRect();
      expect(cellRect.left).toBeGreaterThanOrEqual(gridRect.left);
      expect(cellRect.right).toBeLessThanOrEqual(gridRect.right);
    });
  });
  it('recalculates cell dimensions when the view changes', async () => {
    const manifest = buildManifestV3({
      count: 3,
      canvasOverrides: {
        1: { width: 1000, height: 1500 },
        2: { width: 1000, height: 1500 },
        3: { width: 3000, height: 1500 },
      },
    });

    const { store } = renderThumbnailNavigation({ manifest, position: 'far-right', view: 'single' });

    expect(screen.getAllByRole('gridcell')[1]).toHaveStyle({ height: '123px' });

    act(() => {
      store.dispatch(setWindowViewType('foobar', 'book'));
    });

    await waitFor(() => {
      expect(screen.getAllByRole('gridcell')[1]).toHaveStyle({ height: '62px' });
    });
  });
  it('gives the grid a size', () => {
    const container = createSizedContainer('400px');
    const { unmount } = renderThumbnailNavigation({}, { container });
    expect(screen.getByLabelText('Thumbnails')).toHaveStyle({ width: '400px' });

    unmount();
    renderThumbnailNavigation({ position: 'far-right' });
    expect(screen.getByLabelText('Thumbnails')).toHaveStyle({
      width: '100px',
    });
  });
  it('roughly doubles the width of the grid in book view', () => {
    const { unmount } = renderThumbnailNavigation({ position: 'far-right' });
    expect(screen.getByLabelText('Thumbnails')).toHaveStyle({ width: '100px' });

    unmount();
    renderThumbnailNavigation({ position: 'far-right', view: 'book' });
    expect(screen.getByLabelText('Thumbnails')).toHaveStyle({ width: '200px' });
  });

  it('calculates the scaled width of each cell', () => {
    renderThumbnailNavigation();

    expect(screen.getAllByRole('gridcell')[0]).toHaveStyle({ width: '88px' });
  });

  it('calculates the scaled height of each cell when on the right', () => {
    renderThumbnailNavigation({ position: 'far-right' });
    expect(screen.getAllByRole('gridcell')[0]).toHaveStyle({ height: '123px' });
  });

  it('keeps a minimum size for each cell', () => {
    renderThumbnailNavigation({ manifest: buildSizedManifest({ width: 0, height: 0 }) });

    expect(screen.getAllByRole('gridcell')[0]).toHaveStyle({ width: '100px' });
  });

  it('keeps a minimum size for each cell when on the right', () => {
    renderThumbnailNavigation({ manifest: buildSizedManifest({ width: 0, height: 0 }), position: 'far-right' });

    expect(screen.getAllByRole('gridcell')[0]).toHaveStyle({ height: '150px' });
  });

  describe('keyboard navigation', () => {
    describe('handleKeyUp', () => {
      it('handles right arrow by advancing the current canvas', async () => {
        renderThumbnailNavigation({ canvasId: 'canvas-2' });

        screen.getByRole('grid').focus();
        await userEvent.keyboard('{ArrowRight}');
        expect(screen.getAllByRole('gridcell')[2]).toHaveAttribute('aria-selected', 'true');
      });

      it('handles down arrow by advancing the current canvas when the canvas is on the right', async () => {
        renderThumbnailNavigation({ canvasId: 'canvas-2', position: 'far-right' });

        screen.getByLabelText('Thumbnails').focus();
        await userEvent.keyboard('{ArrowDown}');
        expect(screen.getAllByRole('gridcell')[2]).toHaveAttribute('aria-selected', 'true');
      });

      it('handles left arrow by selecting the previous canvas', async () => {
        renderThumbnailNavigation({ canvasId: 'canvas-3' });

        screen.getByLabelText('Thumbnails').focus();
        await userEvent.keyboard('{ArrowLeft}');
        expect(screen.getAllByRole('gridcell')[1]).toHaveAttribute('aria-selected', 'true');
      });

      it('handles up arrow by selecting the previous canvas when the canvas is on the right', async () => {
        renderThumbnailNavigation({ canvasId: 'canvas-3', position: 'far-right' });

        screen.getByLabelText('Thumbnails').focus();
        await userEvent.keyboard('{ArrowUp}');
        expect(screen.getAllByRole('gridcell')[1]).toHaveAttribute('aria-selected', 'true');
      });
    });
  });

  describe('when viewingDirection="right-to-left"', () => {
    it('sets up react-window to be rtl', () => {
      renderThumbnailNavigation({ manifest: buildSizedManifest({ viewingDirection: 'right-to-left' }) });

      expect(screen.getByRole('row').children[0]).toHaveStyle({ direction: 'rtl' });
    });
  });
});
