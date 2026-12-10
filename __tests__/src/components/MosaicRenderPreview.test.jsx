import { render, screen } from '@tests/utils/test-utils';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
import MosaicRenderPreview from '@src/containers/MosaicRenderPreview';

describe('MosaicRenderPreview', () => {
  describe.each([
    ['Presentation 2', buildManifestV2],
    ['Presentation 3', buildManifestV3],
  ])('MosiacRenderPreview (%s)', (_label, buildManifest) => {
    it('it renders the given title prop passed through the t prop function', () => {
      const preloadedState = buildMiradorState({
        windows: [
          {
            id: 'abc123',
            manifest: buildManifest(),
          },
        ],
      });
      render(<MosaicRenderPreview windowId="abc123" />, { preloadedState });

      expect(screen.getByRole('heading')).toHaveTextContent('Test Manifest');
    });
  });
});
