import { expect, it } from 'vitest';
import { screen, fireEvent, waitFor, within } from '@testing-library/react';
import { setupIntegrationTestViewer } from '@tests/utils/test-utils';
import config, { annotatedManifests, manifestTitle, mockAnnotatedManifest } from '../mirador-configs/annotated-manifest';

describe.each(annotatedManifests)('Window actions (%s)', (_version, manifest, annotations) => {
  beforeEach(() => mockAnnotatedManifest(manifest, annotations));
  setupIntegrationTestViewer(config);

  it('closes a Mirador window', async () => {
    const window = await screen.findByRole('region', { name: `Window: ${manifestTitle}` });
    fireEvent.click(within(window).getByRole('button', { name: /Close window/i }));

    await waitFor(() => expect(screen.queryByRole('region')).not.toBeInTheDocument());
  });
});
