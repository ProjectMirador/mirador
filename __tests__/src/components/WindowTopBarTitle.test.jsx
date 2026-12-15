import { render, screen } from '@tests/utils/test-utils';

import WindowTopBarTitle from '@src/containers/WindowTopBarTitle';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
/** create wrapper */
function createWrapper(props) {
  return render(<WindowTopBarTitle manifestTitle="awesome manifest" windowId="xyz" classes={{}} {...props} />);
}

function renderWindowTopBarTitle({ manifest = null, error = null, hideWindowTitle = false }) {
  const preloadedState = buildMiradorState({
    manifests: { 'http://example.com/manifest': { id: 'http://example.com/manifest', manifest, error } },
    windows: [
      {
        id: 'window-top-bar',
        manifest,
        manifestId: 'http://example.com/manifest',
        hideWindowTitle,
      },
    ],
  });
  return render(<WindowTopBarTitle windowId="window-top-bar" />, { preloadedState });
}

describe.each([
  ['Presentation 2', buildManifestV2],
  ['Presentation 3', buildManifestV3],
])('WindowTopBarTitle (%s)', (_label, buildManifest) => {
  it('renders all needed elements with correct props', () => {
    renderWindowTopBarTitle({ manifest: buildManifest() });
    expect(screen.getByRole('heading')).toHaveTextContent('Test Manifest');
  });
});

describe('test preloaded state settings', () => {
  it('renders a Skeleton when loading', () => {
    renderWindowTopBarTitle({});
    expect(screen.getByRole('heading')).not.toHaveTextContent('Test Manifest');
  });

  it('renders an error', () => {
    renderWindowTopBarTitle({ error: 'some error message' });
    expect(screen.getByRole('heading')).toHaveTextContent('some error message');
  });

  it('title is configurable', () => {
    renderWindowTopBarTitle({ hideWindowTitle: true });
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
