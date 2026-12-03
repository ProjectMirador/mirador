import { expect, it } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { setupIntegrationTestViewer } from '@tests/utils/test-utils';
import config from '../mirador-configs/blank';

const manifestUrl = 'https://iiif.io/api/cookbook/recipe/0266-full-canvas-annotation/manifest.json';

describe('Basic end to end Mirador', () => {
  setupIntegrationTestViewer(config);

  it('Adds a manifest and displays it', async () => {
    // Start on empty viewer
    fireEvent.click(await screen.findByRole('button', { name: 'Start Here' }));

    // Now we are in the resource list view
    fireEvent.click(screen.getByRole('button', { name: 'Add resource' }));

    // Input a manifest URL
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: manifestUrl },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    // Wait for the added manifest item to appear and click it
    const manifestButton = await screen.findByRole('button', {
      name: /Picture of Göttingen taken during the 2019 IIIF Conference/i,
    });
    fireEvent.click(manifestButton);

    // The viewer is loaded with the manifest
    expect(
      await screen.findByRole('heading', {
        name: /Picture of Göttingen taken during the 2019 IIIF Conference/i,
      }),
    ).toBeInTheDocument();

    // Switching to elastic mode should keep the loaded manifest visible
    fireEvent.click(screen.getByRole('button', { name: 'Workspace settings' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Select workspace type/i }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /^Elastic/i }));

    expect(
      await screen.findByRole('heading', {
        name: /Picture of Göttingen taken during the 2019 IIIF Conference/i,
      }),
    ).toBeInTheDocument();
  });
});
