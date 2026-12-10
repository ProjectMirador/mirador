import { expect, it } from 'vitest';
import { screen, fireEvent, waitFor, within } from '@testing-library/react';
import { setupIntegrationTestViewer } from '@tests/utils/test-utils';
import config, { manifestTitle, mockAnnotatedManifest } from '../mirador-configs/annotated-manifest';

describe('Window actions', () => {
  beforeEach(mockAnnotatedManifest);
  setupIntegrationTestViewer(config);

  it('closes a Mirador window', async () => {
    const window = await screen.findByRole('region', { name: `Window: ${manifestTitle}` });
    fireEvent.click(within(window).getByRole('button', { name: /Close window/i }));

    await waitFor(() => expect(screen.queryByRole('region')).not.toBeInTheDocument());
  });
});
