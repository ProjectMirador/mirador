/**
 * @jest-environment-options { "resources": "usable" }
 */
import { render, screen, waitFor } from '@tests/utils/test-utils';

import AttributionPanel from '@src/containers/AttributionPanel';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

/**
 * Helper function to create a shallow wrapper around AttributionPanel
 */
const renderAttributionPanel = (manifest, windowOverrides = {}) => {
  const preloadedState = buildMiradorState({
    windows: [{ companionWindows: [{ content: 'attribution' }], manifest, ...windowOverrides }],
  });
  const [windowId] = preloadedState.workspace.windowIds;
  const [id] = preloadedState.windows[windowId].companionWindowIds;

  return render(<AttributionPanel id={id} windowId={windowId} />, { preloadedState });
};

describe.each([
  ['Presentation 2', buildManifestV2],
  ['Presentation 3', buildManifestV3],
])('AttributionPanel (%s)', (_label, buildManifest) => {
  it('renders the required statement', () => {
    const manifest = buildManifest();
    renderAttributionPanel(manifest);

    expect(screen.getByText('Attribution')).toBeInTheDocument();
    expect(screen.getByText('must be shown')).toBeInTheDocument();
  });

  it('renders the rights statement', () => {
    const manifest = buildManifest({ rights: ['http://example.com', 'http://stanford.edu'] });
    renderAttributionPanel(manifest);

    expect(screen.getByText('License')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'http://example.com' })).toHaveAttribute('href', 'http://example.com');
    expect(screen.getByRole('link', { name: 'http://stanford.edu' })).toHaveAttribute('href', 'http://stanford.edu');
  });

  it('does not render the rights statement if it is empty', () => {
    const manifest = buildManifest();
    renderAttributionPanel(manifest);

    expect(screen.queryByText('License')).not.toBeInTheDocument();
  });

  // Requires canvas to handle img loading.
  it('renders the manifest logo', async () => {
    const manifestLogo =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mMMDQmtBwADgwF/Op8FmAAAAABJRU5ErkJggg==';

    const manifest = buildManifest({ manifestLogo });
    renderAttributionPanel(manifest);
    expect(await screen.findByRole('presentation')).toHaveAttribute('src', manifestLogo);
  });
});
