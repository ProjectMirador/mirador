import { render, screen } from '@tests/utils/test-utils';

import WindowSideBarInfoPanel from '@src/containers/WindowSideBarInfoPanel';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

describe.each([
  ['Presentation 2', buildManifestV2],
  ['Presentation 3', buildManifestV3],
])('WindowSideBarInfoPanel (%s)', (_label, buildManifest) => {
  describe('when metadata is present', () => {
    const preloadedState = buildMiradorState({
      windows: [
        {
          id: 'abc123',
          manifest: buildManifest({ canvasCount: 2 }),
          companionWindows: [{ id: 'cw-info', content: 'info' }],
          visibleCanvases: ['canvas-1', 'canvas-2'],
        },
      ],
    });
    it('renders headers', () => {
      render(<WindowSideBarInfoPanel id="cw-info" windowId="abc123" />, { preloadedState });
      expect(screen.getByRole('heading', { name: 'About this item' })).toBeInTheDocument();
    });

    it('renders the manifest elements', () => {
      render(<WindowSideBarInfoPanel id="cw-info" windowId="abc123" />, { preloadedState });
      expect(screen.getByRole('heading', { name: 'Resource' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Related' })).toBeInTheDocument();
    });

    it('renders the canvas elements', () => {
      render(<WindowSideBarInfoPanel id="cw-info" windowId="abc123" />, { preloadedState });
      expect(screen.getAllByRole('heading', { level: 5, name: /(Left|Right)/ }).length).toEqual(2);
    });
  });
});
