import { render, screen } from '@tests/utils/test-utils';
import { buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
import MosaicRenderPreview from '@src/containers/MosaicRenderPreview';

describe('MosaicRenderPreview', () => {
  it('renders the manifest title for the selected mosaic window', () => {
    const preloadedState = buildMiradorState({
      windows: [
        { id: 'first-window', manifest: buildManifestV3() },
        {
          id: 'second-window',
          manifest: buildManifestV3({
            id: 'https://example.com/second-manifest',
            label: { en: ['Second Manifest'] },
          }),
        },
      ],
    });
    render(<MosaicRenderPreview windowId="second-window" />, { preloadedState });

    expect(screen.getByRole('heading', { name: 'Second Manifest' })).toBeInTheDocument();
  });
});
