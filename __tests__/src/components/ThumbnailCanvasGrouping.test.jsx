import { render, screen } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import MiradorManifest from '@src/lib/MiradorManifest';

import ThumbnailCanvasGrouping from '@src/containers/ThumbnailCanvasGrouping';
import CanvasGroupings from '@src/lib/CanvasGroupings';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

describe.each([
  ['Presentation 2', buildManifestV2],
  ['Presentation 3', buildManifestV3],
])('ThumbnailCanvasGrouping (%s)', (_label, buildManifest) => {
  const renderGrouping = (props = {}, { canvasId = 'canvas-1' } = {}) => {
    const manifest = buildManifest({ canvasCount: 3 });
    const canvases = new MiradorManifest(manifest).getSequences()[0].getCanvases();
    const canvasGroupings = new CanvasGroupings(canvases).groupings();

    const preloadedState = buildMiradorState({
      windows: [{ canvasId, manifest }],
    });

    const [windowId] = preloadedState.workspace.windowIds;

    return render(
      <ThumbnailCanvasGrouping
        canvasGroupings={canvasGroupings}
        height={131}
        index={1}
        position="far-bottom"
        style={{
          height: 90,
          top: 0,
          width: 100,
        }}
        windowId={windowId}
        {...props}
      />,
      { preloadedState },
    );
  };

  it('renders', () => {
    renderGrouping();
    expect(screen.getByRole('gridcell')).toBeInTheDocument();
  });

  it('renders a CaptionedIIIFThumbnail', () => {
    renderGrouping();
    expect(screen.getByText('Canvas 2')).toBeInTheDocument();
  });

  it('when clicked, updates the current canvas', async () => {
    const user = userEvent.setup();
    renderGrouping({ index: 0 }, { canvasId: 'canvas-2' });

    const gridcell = screen.getByRole('gridcell');
    expect(gridcell).toHaveAttribute('aria-selected', 'false');

    await user.click(screen.getByRole('button', { name: 'Canvas 1' }));

    expect(gridcell).toHaveAttribute('aria-selected', 'true');
  });

  describe('attributes based off far-bottom position', () => {
    it('in button div', () => {
      renderGrouping({ position: 'far-bottom' });
      expect(screen.getByRole('button', { name: 'Canvas 2' })).toHaveStyle({
        height: '90px',
        width: 'auto',
      });
    });
  });

  describe('attributes based off far-right position', () => {
    it('in button div', () => {
      renderGrouping({ position: 'far-right' });
      expect(screen.getByRole('button', { name: 'Canvas 2' })).toHaveStyle({
        height: 'auto',
        width: '100px',
      });
    });
  });
});
