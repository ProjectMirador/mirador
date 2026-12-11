import { render, screen } from '@tests/utils/test-utils';
import LayersPanel from '@src/containers/LayersPanel';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

describe.each([
  ['Presentation 2', buildManifestV2],
  ['Presentation 3', buildManifestV3],
])('LayersPanel (%s)', (_label, buildManifest) => {
  it('renders layers for each canvas', () => {
    const preloadedState = buildMiradorState({
      windows: [
        {
          companionWindows: [{ content: 'layers', id: 'xyz' }],
          id: 'abc123',
          manifest: buildManifest({ canvasCount: 4 }),
          visibleCanvases: ['canvas-3', 'canvas-4'],
        },
      ],
    });

    render(<LayersPanel id="xyz" windowId="abc123" />, { preloadedState });

    expect(screen.getAllByRole('list').length).toBe(2);
    expect(screen.getByText(/Canvas 3/)).toBeInTheDocument();
    expect(screen.getByText(/Canvas 4/)).toBeInTheDocument();
  });
});
